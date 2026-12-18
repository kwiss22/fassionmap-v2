import {sameOrigin} from '@/lib/community/origin';
import { generateCommunityReply } from '@/lib/ai/community-reply';
import { geminiApiKey } from '@/lib/ai/gemini-config';
import { communityReplyInputSchema } from '@/lib/ai/community-reply-schema';
import { json } from '@/lib/community/http';
export const runtime='nodejs';
function enabled(){return process.env.NODE_ENV!=='production';}
export async function GET(){if(!enabled())return json({error:{code:'not_found'}},404);return json({configured:!!geminiApiKey(),mode:'private-development-draft',publicComments:false,webSearch:false});}
export async function POST(request:Request){
 if(!enabled())return json({error:{code:'not_found'}},404);
 if(!sameOrigin(request))return json({error:{code:'forbidden',message:'같은 사이트에서 요청해 주세요.'}},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:{code:'invalid_request'}},415);
 const declared=Number(request.headers.get('content-length'));if(declared>20000)return json({error:{code:'too_large'}},413);
 let raw:unknown;
 try{const reader=request.body?.getReader();if(!reader)return json({error:{code:'invalid_request'}},400);const decoder=new TextDecoder();let size=0,text='';for(;;){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000){await reader.cancel();return json({error:{code:'too_large'}},413);}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();raw=JSON.parse(text);}catch{return json({error:{code:'invalid_request'}},400);}
 const parsed=communityReplyInputSchema.safeParse(raw);if(!parsed.success)return json({error:{code:'invalid_input',message:'질문은 700자, 참고 내용은 4,000자 이내로 입력해 주세요.'}},400);
 try{return json({...await generateCommunityReply(parsed.data),provider:'gemini',published:false,webSearch:false});}
 catch(e){const message=e instanceof Error?e.message:'';const limited=message.includes('한도')||message==='ai_busy';return json({error:{code:limited?'rate_limited':'ai_unavailable',message:limited?'AI 요청 한도 또는 동시 요청 한도에 도달했습니다.':'Gemini 답변을 완료하지 못했습니다. 키·할당량·연결 상태를 확인해 주세요.',retryable:true}},limited?429:503);}
}
