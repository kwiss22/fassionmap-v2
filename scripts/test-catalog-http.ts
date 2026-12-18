import assert from 'node:assert/strict';
import {sameOrigin} from '../lib/community/origin';
import {randomUUID} from 'node:crypto';
import {POST as agent} from '../app/api/catalog/agent/route';
import {GET as adminGet,POST as adminPost} from '../app/api/catalog/admin/route';
import {GET as redirect} from '../app/go/[id]/route';
async function main(){
 assert.equal(sameOrigin(new Request('http://localhost:3133/api/catalog/agent',{headers:{host:'127.0.0.1:3133',origin:'http://127.0.0.1:3133'}})),true);
 assert.equal(sameOrigin(new Request('https://app/api/catalog/agent',{headers:{host:'app',origin:'https://evil.test'}})),false);

 assert.equal((await adminGet(new Request('https://app/api/catalog/admin'))).status,401);
 assert.equal((await adminPost(new Request('https://app/api/catalog/admin',{method:'POST'}))).status,401);
 assert.equal((await agent(new Request('https://app/api/catalog/agent',{method:'POST',headers:{origin:'https://other'}}))).status,403);
 assert.equal((await agent(new Request('https://app/api/catalog/agent',{method:'POST',headers:{origin:'https://app'}}))).status,400);
 const invalid=await agent(new Request('https://app/api/catalog/agent',{method:'POST',headers:{origin:'https://app','idempotency-key':randomUUID(),'content-type':'application/json'},body:JSON.stringify({prompt:'',originalUrl:'https://evil.invalid'})}));assert.equal(invalid.status,400);
 const tooBig=await agent(new Request('https://app/api/catalog/agent',{method:'POST',headers:{origin:'https://app','idempotency-key':randomUUID(),'content-type':'application/json'},body:'x'.repeat(25000)}));assert.equal(tooBig.status,413);
 assert.equal((await redirect(new Request('https://app/go/bad'),{params:Promise.resolve({id:'bad'})})).status,404);
 const priorDb=process.env.COMMUNITY_DATABASE_URL;
 try{delete process.env.COMMUNITY_DATABASE_URL;const failed=await agent(new Request('https://app/api/catalog/agent',{method:'POST',headers:{origin:'https://app','idempotency-key':randomUUID(),'content-type':'application/json'},body:JSON.stringify({prompt:'상품을 추천해 주세요'})}));assert.equal(failed.status,503);assert.match(failed.headers.get('set-cookie')||'',/fm_agent_session=.*HttpOnly/i);}finally{if(priorDb!==undefined)process.env.COMMUNITY_DATABASE_URL=priorDb;}
 console.log('PASS HTTP guards: anonymous admin denied, cross-origin rejected, idempotency key required, invalid input rejected, streaming body bounded, invalid redirect rejected. No model request.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
