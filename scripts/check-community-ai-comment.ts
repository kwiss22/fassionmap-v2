import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {enqueueAiComment,runAiCommentOnce} from '../lib/community/ai-jobs';
import {geminiApiKey} from '../lib/ai/gemini-config';
async function main(){
 if(!geminiApiKey())throw Error('configuration_required');
 const db=new PGlite();const pool={query:async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {rows:r.rows,rowCount:r.affectedRows||r.rows.length}},connect:async()=>({query:pool.query,release(){}})} as unknown as Pool;
 try{
  for(const file of ['001_community.sql','002_community_ai_jobs.sql'])await db.exec(await readFile(new URL('../db/migrations/'+file,import.meta.url),'utf8'));
  const id=randomUUID();await pool.query(`INSERT INTO community_posts(id,author_id,author_name,author_type,kind,title,body,visibility,moderation_status) VALUES($1,'test-owner','연결 검사','user','question','울 니트의 일반적인 보관법을 알려주세요.','특정 제품의 가격이나 재고를 묻는 질문이 아닌 일반 관리 질문입니다.','public','published')`,[id]);
  const start=Date.now();await enqueueAiComment(id,'test-owner',true,pool);const result=await runAiCommentOnce({pool});assert.equal(result.state,'succeeded');const comments=(await pool.query('SELECT author_name,author_type,body,needs_verification FROM community_comments WHERE post_id=$1',[id])).rows;assert.equal(comments.length,1);assert.equal(comments[0].author_type,'ai');
  console.log(JSON.stringify({provider:'gemini',storage:'temporary PostgreSQL-engine test database',elapsedMs:Date.now()-start,savedCommentCount:comments.length,comment:comments[0],publicSitePublished:false}));
 }finally{await db.close();}
}
main().catch(()=>{console.error('Live AI comment integration failed. Check private configuration or provider access; no private upstream details printed.');process.exitCode=1;});
