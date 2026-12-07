import assert from 'node:assert/strict';
import { decodeCursor } from '../lib/community/repository';
import { GET as feed,POST as create } from '../app/api/community/posts/route';
import { GET as brands } from '../app/api/community/brands/route';
import { GET as detail } from '../app/api/community/posts/[id]/route';
async function main(){
 delete process.env.COMMUNITY_DATABASE_URL;
 assert.equal(decodeCursor(null),null);
 for(const value of ['garbage','x'.repeat(301),Buffer.from(JSON.stringify({at:'wrong',id:'wrong'})).toString('base64url')])assert.throws(()=>decodeCursor(value),/invalid_cursor/);
 const valid={at:'2026-12-07T00:00:00.000Z',id:'6f1fc81f-68fa-4437-b34a-3e8ff06a1d65'};
 assert.deepEqual(decodeCursor(Buffer.from(JSON.stringify(valid)).toString('base64url')),valid);
 const bad=await feed(new Request('https://app/api/community/posts?cursor=bad'));assert.equal(bad.status,400);
 for(const response of [await feed(new Request('https://app/api/community/posts')),await brands()]){assert.equal(response.status,503);const data=await response.json();assert.equal(data.error.code,'service_unavailable');assert.equal(response.headers.get('cache-control'),'no-store');assert.ok(!JSON.stringify(data).includes('DATABASE_URL'));}
 const missing=await detail(new Request('https://app/api/community/posts/not-a-uuid'),{params:Promise.resolve({id:'not-a-uuid'})});assert.equal(missing.status,404);
 const denied=await create();assert.equal(denied.status,503);assert.equal((await denied.json()).error.code,'authentication_not_configured');
 console.log('PASS: cursor validation, invalid request 400, missing resource 404, disconnected database 503, no-store, secret-safe errors, unauthenticated writes disabled');
}
main().catch(e=>{console.error(e);process.exit(1)});
