import {PGlite} from '@electric-sql/pglite';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import type {Pool} from 'pg';
import {saveMerchant,saveEntry} from '../lib/catalog/repository';
import {catalogAgent} from '../lib/catalog/agent';
const db=new PGlite();const query=async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {rows:r.rows,rowCount:r.affectedRows||r.rows.length}};const pool={query,connect:async()=>({query,release(){}})} as unknown as Pool;
async function main(){for(const file of ['001_community.sql','002_community_ai_jobs.sql','003_community_catalog.sql'])await db.exec(await readFile(new URL('../db/migrations/'+file,import.meta.url),'utf8'));await saveMerchant({id:'test-shop',name:'테스트 전용 판매처',originalHost:'www.wconcept.co.kr',networkCode:'wconcept',affiliateApproved:false,deeplinkAllowed:false},pool);const id=randomUUID();await saveEntry({id,merchantId:'test-shop',name:'통합 테스트용 코튼 셔츠',description:'실제 판매 상품이 아닌 시스템 검사 fixture. 코튼 소재의 기본 셔츠라는 가상의 조건.',originalUrl:'https://www.wconcept.co.kr/Product/309066852',status:'published',reviewedAt:new Date().toISOString()},pool);const started=Date.now();const result=await catalogAgent(randomUUID(),randomUUID(),{prompt:'출근용으로 단정하게 입을 수 있는 옷을 고르고 싶어요.'},{pool});if(result.recommendations.some(r=>r.product.id!==id))throw Error('invalid_product');console.log(JSON.stringify({provider:'gemini',elapsedMs:Date.now()-started,catalog:'temporary test fixtures only',recommendationCount:result.recommendations.length,message:result.message,followUpQuestion:result.followUpQuestion,publicSitePublished:false}));}
main().catch(()=>{console.error('Live catalog agent check failed. No secrets or upstream details were printed.');process.exitCode=1}).finally(()=>db.close());
