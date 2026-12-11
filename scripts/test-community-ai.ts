import assert from 'node:assert/strict';
import { communityReplyInputSchema,communityReplySchema } from '../lib/ai/community-reply-schema';
import { geminiApiKey } from '../lib/ai/gemini-config';
import { MockProvider } from '../lib/ai/providers/mock';
import { GET,POST } from '../app/api/community/ai/reply/route';
async function main(){
 assert.ok(communityReplyInputSchema.safeParse({question:'소재가 궁금해요.'}).success);
 for(const data of [{question:''},{question:'a'.repeat(701)},{question:'test',context:'a'.repeat(4001)},{question:'test',apiKey:'should-not-be-accepted'}])assert.equal(communityReplyInputSchema.safeParse(data).success,false);
 assert.equal(communityReplySchema.safeParse({answer:'',needsVerification:true}).success,false);
 const mock=await new MockProvider().generateCommunityReply();assert.equal(mock.needsVerification,true);assert.match(mock.answer,/모의/);
 const names=['GOOGLE_AI_API_KEY','GEMINI_API_KEY','gemini'] as const;const original=names.map(n=>process.env[n]);
 try{names.forEach(n=>delete process.env[n]);assert.equal(geminiApiKey(),undefined);process.env.gemini='test-placeholder';assert.equal(geminiApiKey(),'test-placeholder');process.env.GEMINI_API_KEY=' preferred-placeholder ';assert.equal(geminiApiKey(),'preferred-placeholder');}finally{names.forEach((n,i)=>{if(original[i]===undefined)delete process.env[n];else process.env[n]=original[i];});}
 // Production blocks paid, unauthenticated draft calls regardless of key presence.
 const env=process.env as Record<string,string|undefined>,prior=env.NODE_ENV;try{env.NODE_ENV='production';assert.equal((await GET()).status,404);assert.equal((await POST(new Request('https://app/api/community/ai/reply',{method:'POST'}))).status,404);
 env.NODE_ENV='development';assert.equal((await POST(new Request('https://app/api/community/ai/reply',{method:'POST',headers:{origin:'https://other','content-type':'application/json'},body:'{}'}))).status,403);
 const invalid=await POST(new Request('https://app/api/community/ai/reply',{method:'POST',headers:{origin:'https://app','content-type':'application/json'},body:JSON.stringify({question:''})}));assert.equal(invalid.status,400);
 }finally{if(prior===undefined)delete env.NODE_ENV;else env.NODE_ENV=prior;}
 console.log('PASS: input/output schemas, key-name compatibility, explicit mock, production access blocked, cross-origin blocked, invalid input blocked. No external AI request made.');
}
main().catch(()=>{console.error('Community AI checks failed.');process.exitCode=1;});
