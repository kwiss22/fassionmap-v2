import 'server-only';
import {createHash,randomUUID} from 'node:crypto';
import type {Pool,PoolClient} from 'pg';
import {z} from 'zod';
import {communityDb} from './repository';
import {generateCommunityReply} from '@/lib/ai/community-reply';
import {communityReplySchema} from '@/lib/ai/community-reply-schema';
import type {CommunityReply,CommunityReplyInput} from '@/lib/ai/types';

type Job={id:string;post_id:string;requested_by:string;input_fingerprint:string;question:string;context:string;state:string;lease_token:string|null};
type Post={id:string;author_id:string;title:string;body:string;kind:string;visibility:string;moderation_status:string;deleted_at:unknown};
const visible=(p:Post|undefined)=>p&&p.visibility==='public'&&p.moderation_status==='published'&&!p.deleted_at;
function snapshot(p:Post){return {question:p.title.slice(0,700),context:p.body.slice(0,4000)};}
function fingerprint(p:Post){return createHash('sha256').update(JSON.stringify({version:1,title:p.title,body:p.body,kind:p.kind,author:p.author_id})).digest('hex');}
async function transaction<T>(pool:Pool,fn:(c:PoolClient)=>Promise<T>):Promise<T>{const c=await pool.connect();try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}

// Called only by trusted server code after author authorization; never accept actorId from a browser body.
export async function enqueueAiComment(postId:string,actorId:string,consent:boolean,pool:Pool=communityDb()){
 if(!z.uuid().safeParse(postId).success||!actorId||!consent)throw new Error('consent_or_identity_required');
 return transaction(pool,async c=>{
  const p=(await c.query<Post>('SELECT * FROM community_posts WHERE id=$1 FOR UPDATE',[postId])).rows[0];
  if(!visible(p)||p.author_id!==actorId||p.kind!=='question')throw new Error('question_not_available');
  const input=snapshot(p),hash=fingerprint(p);
  const row=await c.query<Job>(`INSERT INTO community_ai_jobs(id,post_id,requested_by,input_fingerprint,question,context,consented_at) VALUES($1,$2,$3,$4,$5,$6,now()) ON CONFLICT(post_id,input_fingerprint) DO UPDATE SET post_id=EXCLUDED.post_id RETURNING *`,[randomUUID(),postId,actorId,hash,input.question,input.context]);
  return {id:row.rows[0].id,state:row.rows[0].state};
 });
}
export async function cancelAiComment(id:string,actorId:string,pool:Pool=communityDb()){
 return (await pool.query(`UPDATE community_ai_jobs SET state='cancelled',lease_token=NULL,lease_until=NULL,finished_at=now(),error_code='cancelled_by_author' WHERE id=$1 AND requested_by=$2 AND state IN ('queued','running')`,[id,actorId])).rowCount===1;
}
async function claim(pool:Pool,limit:number){return transaction(pool,async c=>{
 // An expired paid call is not automatically retried: billing/outcome could be unknown.
 await c.query(`UPDATE community_ai_jobs SET state='failed',finished_at=now(),error_code='lease_expired',lease_token=NULL WHERE state='running' AND lease_until<now()`);
 const job=(await c.query<Job>(`SELECT * FROM community_ai_jobs WHERE state='queued' ORDER BY created_at,id FOR UPDATE SKIP LOCKED LIMIT 1`)).rows[0];
 if(!job)return null;
 const p=(await c.query<Post>('SELECT * FROM community_posts WHERE id=$1',[job.post_id])).rows[0];
 if(!visible(p)||p.author_id!==job.requested_by||p.kind!=='question'||fingerprint(p)!==job.input_fingerprint){await c.query(`UPDATE community_ai_jobs SET state='cancelled',finished_at=now(),error_code='question_changed' WHERE id=$1`,[job.id]);return null;}
 const usage=await c.query(`INSERT INTO community_ai_daily_usage(day,attempts) VALUES(CURRENT_DATE,1) ON CONFLICT(day) DO UPDATE SET attempts=community_ai_daily_usage.attempts+1 WHERE community_ai_daily_usage.attempts<$1 RETURNING attempts`,[limit]);
 if(!usage.rowCount)return null;
 const token=randomUUID();await c.query(`UPDATE community_ai_jobs SET state='running',attempts=1,lease_token=$2,lease_until=now()+interval '90 seconds' WHERE id=$1`,[job.id,token]);
 return {...job,lease_token:token};
 });}
export async function runAiCommentOnce(options:{pool?:Pool;generate?:(input:CommunityReplyInput)=>Promise<CommunityReply>;dailyLimit?:number}={}){
 const pool=options.pool??communityDb(),limit=options.dailyLimit??40;
 if(!Number.isInteger(limit)||limit<1||limit>1000)throw new Error('invalid_daily_limit');
 const job=await claim(pool,limit);if(!job)return {state:'idle' as const};
 try{
  const generated=await (options.generate??(async input=>(await generateCommunityReply(input)).reply))({question:job.question,context:job.context});
  const reply=communityReplySchema.parse(generated);
  return await transaction(pool,async c=>{
   // Lock in the same order as enqueue (post -> job) to prevent a publication/edit deadlock.
   const p=(await c.query<Post>('SELECT * FROM community_posts WHERE id=$1 FOR UPDATE',[job.post_id])).rows[0];
   const current=(await c.query<Job&{expired:boolean}>(`SELECT *,lease_until<=now() AS expired FROM community_ai_jobs WHERE id=$1 FOR UPDATE`,[job.id])).rows[0];
   if(!current||current.state!=='running'||current.lease_token!==job.lease_token)return {state:'cancelled' as const};
   if(current.expired||!visible(p)||p.kind!=='question'||p.author_id!==job.requested_by||fingerprint(p)!==job.input_fingerprint){await c.query(`UPDATE community_ai_jobs SET state='cancelled',finished_at=now(),error_code='question_changed',lease_token=NULL WHERE id=$1`,[job.id]);return {state:'cancelled' as const};}
   const result=await c.query<{id:string}>(`INSERT INTO community_comments(id,post_id,author_id,author_name,author_type,body,status,ai_job_id,needs_verification) VALUES($1,$2,'system:fashionmap-ai','FashionMap AI','ai',$3,'published',$4,$5) ON CONFLICT(ai_job_id) DO NOTHING RETURNING id`,[randomUUID(),job.post_id,reply.answer,job.id,reply.needsVerification]);
   await c.query(`UPDATE community_ai_jobs SET state='succeeded',finished_at=now(),lease_token=NULL,lease_until=NULL WHERE id=$1`,[job.id]);
   return {state:'succeeded' as const,commentId:result.rows[0]?.id??null};
  });
 }catch{
  await pool.query(`UPDATE community_ai_jobs SET state='failed',finished_at=now(),error_code='generation_failed',lease_token=NULL,lease_until=NULL WHERE id=$1 AND state='running' AND lease_token=$2`,[job.id,job.lease_token]);
  return {state:'failed' as const};
 }
}
