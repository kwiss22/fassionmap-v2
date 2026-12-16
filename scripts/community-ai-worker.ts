import { communityDb } from '../lib/community/repository';
import { enqueueAiComment,runAiCommentOnce,cancelAiComment } from '../lib/community/ai-jobs';
import { geminiApiKey } from '../lib/ai/gemini-config';
async function main(){
 const [action,id,actor,...flags]=process.argv.slice(2);
 try{
  if(!process.env.COMMUNITY_DATABASE_URL)throw Error('configuration_required');
  if(action==='enqueue'){
   if(!id||!actor||!flags.includes('--consent-confirmed'))throw Error('invalid_arguments');
   const job=await enqueueAiComment(id,actor,true);console.log(JSON.stringify(job));
  }else if(action==='cancel'){
   if(!id||!actor)throw Error('invalid_arguments');console.log(JSON.stringify({cancelled:await cancelAiComment(id,actor)}));
  }else if(action==='run-once'){
   if(!geminiApiKey())throw Error('configuration_required');console.log(JSON.stringify(await runAiCommentOnce()));
  }else throw Error('invalid_arguments');
 }catch{console.error('AI comment worker could not complete. Check private configuration, arguments, question ownership and consent. Upstream details are not printed.');process.exitCode=1;}
 finally{if(process.env.COMMUNITY_DATABASE_URL)await communityDb().end();}
}
main();
