import 'server-only';
import {createHash} from 'node:crypto';
import type {Pool} from 'pg';
import {communityDb} from '@/lib/community/repository';
import {getLLMProvider} from '@/lib/ai/client';
import {geminiApiKey} from '@/lib/ai/gemini-config';
import {listEntries,getEntry} from './repository';
import {agentInputSchema,recommendationSchema,type CatalogEntry,type Recommendation} from './schema';
import type {CatalogAgentInput} from '@/lib/ai/types';
export type AgentResult={message:string;followUpQuestion:string|null;recommendations:Array<{product:CatalogEntry;reason:string}>;catalogOnly:true};
export function resolveRecommendation(raw:unknown,catalog:CatalogEntry[]):AgentResult{const r=recommendationSchema.parse(raw);const ids=new Set<string>();const recommendations=r.recommendations.map(rec=>{const product=catalog.find(p=>p.id===rec.id);if(!product||ids.has(rec.id))throw Error('invalid_recommendation');ids.add(rec.id);return {product,reason:rec.reason};});return {message:r.message,followUpQuestion:r.followUpQuestion,recommendations,catalogOnly:true};}
export async function catalogAgent(guestId:string,requestId:string,raw:unknown,options:{pool?:Pool;networkKey?:string;generate?:(input:CatalogAgentInput)=>Promise<Recommendation>}={}):Promise<AgentResult>{
 const input=agentInputSchema.parse(raw),pool=options.pool??communityDb(),catalog=await listEntries({budgetMax:input.budgetMax,brandId:input.brandId},pool);
 if(input.productId){const selected=await getEntry(input.productId,pool);if(selected&&!catalog.some(p=>p.id===selected.id)&&(!input.brandId||selected.brandId===input.brandId)&&(!input.budgetMax||selected.price===null||selected.price<=input.budgetMax))catalog.unshift(selected);}
 if(!catalog.length)return {message:'조건에 맞는 등록 상품이 아직 없습니다. 브랜드·예산 조건을 바꾸거나 상품이 등록된 뒤 다시 확인해 주세요.',recommendations:[],followUpQuestion:null,catalogOnly:true};
 if(!options.generate&&!geminiApiKey())throw Error('ai_unavailable');
 const fingerprint=createHash('sha256').update(JSON.stringify(input)).digest('hex');const c=await pool.connect();
 try{
  await c.query('BEGIN');
  // Serialize the small reservation transaction across app instances, not the model call.
  await c.query('SELECT pg_advisory_xact_lock(9147183)');
  await c.query(`DELETE FROM community_agent_requests WHERE expires_at<now()`);
  await c.query(`DELETE FROM community_agent_network_usage WHERE day<CURRENT_DATE-interval '7 days'`);
  const prior=(await c.query<{guest_id:string;fingerprint:string;state:string;result:AgentResult}>('SELECT * FROM community_agent_requests WHERE id=$1',[requestId])).rows[0];
  if(prior){if(prior.guest_id!==guestId||prior.fingerprint!==fingerprint)throw Error('request_conflict');if(prior.state==='done'){if(prior.result.recommendations.some(r=>!catalog.some(p=>p.id===r.product.id&&p.name===r.product.name&&p.description===r.product.description&&p.price===r.product.price&&p.priceCheckedAt===r.product.priceCheckedAt)))throw Error('request_failed');await c.query('COMMIT');return {...prior.result,recommendations:prior.result.recommendations.map(r=>({...r,product:catalog.find(p=>p.id===r.product.id)!}))};}throw Error(prior.state==='running'?'ai_busy':'request_failed');}
  const count=(await c.query<{n:string}>(`SELECT count(*) AS n FROM community_agent_requests WHERE guest_id=$1 AND created_at>=CURRENT_DATE`,[guestId])).rows[0];if(Number(count.n)>=5)throw Error('rate_limited');
  const active=(await c.query(`SELECT id FROM community_agent_requests WHERE guest_id=$1 AND state='running' AND created_at>now()-interval '90 seconds'`,[guestId])).rowCount;if(active)throw Error('ai_busy');
  if(options.networkKey){const network=await c.query(`INSERT INTO community_agent_network_usage(subject,day,attempts) VALUES($1,CURRENT_DATE,1) ON CONFLICT(subject,day) DO UPDATE SET attempts=community_agent_network_usage.attempts+1 WHERE community_agent_network_usage.attempts<10 RETURNING attempts`,[options.networkKey]);if(!network.rowCount)throw Error('rate_limited');}
  const usage=await c.query(`INSERT INTO community_ai_daily_usage(day,attempts) VALUES(CURRENT_DATE,1) ON CONFLICT(day) DO UPDATE SET attempts=community_ai_daily_usage.attempts+1 WHERE community_ai_daily_usage.attempts<40 RETURNING attempts`);if(!usage.rowCount)throw Error('rate_limited');
  await c.query(`INSERT INTO community_agent_requests(id,guest_id,fingerprint,state) VALUES($1,$2,$3,'running')`,[requestId,guestId,fingerprint]);await c.query('COMMIT');
 }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
 try{
  const generated=await(options.generate??(async data=>getLLMProvider('gemini').generateCatalogRecommendation(data,{maxOutputTokens:2048})))({request:input,catalog:catalog.map(p=>({id:p.id,name:p.name,description:p.description,price:p.price,priceCheckedAt:p.priceCheckedAt}))});
  // Re-check publication status after the model returns before exposing its chosen entries.
  const current=(await Promise.all(generated.recommendations.map(r=>getEntry(r.id,pool)))).filter((p):p is CatalogEntry=>!!p);
  const result=resolveRecommendation(generated,current.filter(p=>catalog.some(old=>old.id===p.id&&old.name===p.name&&old.description===p.description&&old.price===p.price&&old.priceCheckedAt===p.priceCheckedAt)));
  await pool.query(`UPDATE community_agent_requests SET state='done',result=$2::jsonb WHERE id=$1`,[requestId,JSON.stringify(result)]);return result;
 }catch{await pool.query(`UPDATE community_agent_requests SET state='failed' WHERE id=$1`,[requestId]);throw Error('ai_unavailable');}
}
