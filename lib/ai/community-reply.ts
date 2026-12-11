import 'server-only';
import { createHash } from 'node:crypto';
import { getLLMProvider } from './client';
import { geminiApiKey,geminiModel } from './gemini-config';
import { assertAiDailyBudget } from './rate-limit';
import { communityReplyInputSchema,communityReplySchema } from './community-reply-schema';
import type { CommunityReply } from './types';
const cache=new Map<string,{value:CommunityReply;expires:number}>();
const pending=new Map<string,Promise<CommunityReply>>();
export async function generateCommunityReply(raw:unknown){
 const input=communityReplyInputSchema.parse(raw);
 if(!geminiApiKey())throw new Error('gemini_not_configured');
 const key=createHash('sha256').update(JSON.stringify({input,model:geminiModel(),version:1})).digest('hex');
 const cached=cache.get(key);if(cached&&cached.expires>Date.now())return {reply:cached.value,cached:true};
 if(pending.has(key))return {reply:await pending.get(key)!,cached:true};
 if(pending.size>=2)throw new Error('ai_busy');
 // One call, no hidden retry. Existing per-process daily guard is shared with other AI features.
 assertAiDailyBudget();
 const task=getLLMProvider('gemini').generateCommunityReply(input,{maxOutputTokens:2048,temperature:0.2}).then(value=>communityReplySchema.parse(value));
 pending.set(key,task);
 try{const value=await task;if(cache.size>=100)cache.delete(cache.keys().next().value!);cache.set(key,{value,expires:Date.now()+24*60*60*1000});return {reply:value,cached:false};}finally{pending.delete(key);}
}
