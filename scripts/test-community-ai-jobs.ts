import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import type { Pool } from 'pg';
import { enqueueAiComment,runAiCommentOnce,cancelAiComment } from '../lib/community/ai-jobs';
const db=new PGlite();
// PostgreSQL engine, one local session. Network/multi-worker lock behavior requires staging PostgreSQL.
const query=async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {rows:r.rows,rowCount:r.affectedRows||r.rows.length};};
const pool={query,connect:async()=>({query,release(){}})} as unknown as Pool;
async function post(overrides:{private?:boolean;kind?:string}={}){const id=randomUUID();await query(`INSERT INTO community_posts(id,author_id,author_name,author_type,kind,title,body,visibility,moderation_status) VALUES($1,'alice','테스트 사용자','user',$2,'울 니트 관리 방법?','울 100% 제품 관리 질문입니다.',$3,'published')`,[id,overrides.kind??'question',overrides.private?'private':'public']);return id;}
async function state(id:string){return (await query('SELECT state,error_code FROM community_ai_jobs WHERE id=$1',[id])).rows[0] as {state:string;error_code:string};}
const answer=async()=>({answer:'테스트 답변입니다. 실제 Gemini 생성이 아닙니다.',needsVerification:true});
async function main(){
 for(const name of ['001_community.sql','002_community_ai_jobs.sql'])await db.exec(await readFile(new URL('../db/migrations/'+name,import.meta.url),'utf8'));
 const id=await post();await assert.rejects(()=>enqueueAiComment(id,'alice',false,pool));await assert.rejects(()=>enqueueAiComment(id,'bob',true,pool));
 const first=await enqueueAiComment(id,'alice',true,pool),duplicate=await enqueueAiComment(id,'alice',true,pool);assert.equal(first.id,duplicate.id);
 assert.equal((await runAiCommentOnce({pool,generate:answer})).state,'succeeded');assert.equal((await runAiCommentOnce({pool,generate:answer})).state,'idle');
 const comments=await query('SELECT author_type,needs_verification,ai_job_id FROM community_comments WHERE post_id=$1',[id]);assert.equal(comments.rows.length,1);assert.equal((comments.rows[0] as {author_type:string}).author_type,'ai');
 assert.equal((await state(first.id)).state,'succeeded');
 const privateId=await post({private:true});await assert.rejects(()=>enqueueAiComment(privateId,'alice',true,pool));
 const look=await post({kind:'look'});await assert.rejects(()=>enqueueAiComment(look,'alice',true,pool));
 const changed=await post(),changedJob=await enqueueAiComment(changed,'alice',true,pool);await query("UPDATE community_posts SET body='변경됨' WHERE id=$1",[changed]);await runAiCommentOnce({pool,generate:answer});assert.equal((await state(changedJob.id)).state,'cancelled');
 const during=await post(),duringJob=await enqueueAiComment(during,'alice',true,pool);await runAiCommentOnce({pool,generate:async()=>{await query('UPDATE community_posts SET deleted_at=now() WHERE id=$1',[during]);return answer();}});assert.equal((await state(duringJob.id)).state,'cancelled');
 const cancelId=await post(),cancelJob=await enqueueAiComment(cancelId,'alice',true,pool);assert.equal(await cancelAiComment(cancelJob.id,'bob',pool),false);await runAiCommentOnce({pool,generate:async()=>{assert.equal(await cancelAiComment(cancelJob.id,'alice',pool),true);return answer();}});assert.equal((await state(cancelJob.id)).state,'cancelled');
 const failId=await post(),failJob=await enqueueAiComment(failId,'alice',true,pool);await runAiCommentOnce({pool,generate:async()=>{throw Error('provider failure with private details');}});assert.equal((await state(failJob.id)).state,'failed');assert.equal((await state(failJob.id)).error_code,'generation_failed');
 const limited=await post(),limitedJob=await enqueueAiComment(limited,'alice',true,pool);assert.equal((await runAiCommentOnce({pool,generate:answer,dailyLimit:1})).state,'idle');assert.equal((await state(limitedJob.id)).state,'queued');
 const count=await query('SELECT count(*)::integer AS n FROM community_comments');assert.equal((count.rows[0] as {n:number}).n,1);
 console.log('PASS PostgreSQL-engine integration: consent/ownership, private and non-question exclusion, duplicate jobs, one AI comment, changed/deleted/cancelled question suppression, safe failure, persistent daily cap. No external AI call.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.close());
