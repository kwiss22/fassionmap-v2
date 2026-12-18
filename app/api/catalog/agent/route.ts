import {sameOrigin} from '@/lib/community/origin';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {catalogAgent} from '@/lib/catalog/agent';
import {agentInputSchema} from '@/lib/catalog/schema';
import {guestSession,networkHash,sessionSecret} from '@/lib/catalog/session';
import {json} from '@/lib/community/http';
export const runtime='nodejs';export const maxDuration=60;
export async function POST(request:Request){
 let issuedGuest:{id:string;token:string}|null=null;
 const respond=(data:unknown,status=200)=>{const response=NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});if(issuedGuest)response.cookies.set('fm_agent_session',issuedGuest.token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',maxAge:86400,path:'/api/catalog/agent'});return response;};
 if(!sameOrigin(request))return json({error:{code:'forbidden',message:'같은 사이트에서 요청해 주세요.'}},403);
 const requestId=request.headers.get('idempotency-key');if(!z.uuid().safeParse(requestId).success)return json({error:{code:'invalid_request',message:'요청을 다시 보내 주세요.'}},400);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:{code:'invalid_content_type'}},415);
 let input:unknown;try{const reader=request.body?.getReader();if(!reader)throw Error();let bytes=0,text='';const decoder=new TextDecoder();for(;;){const{done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>24000){await reader.cancel();return json({error:{code:'too_large'}},413);}text+=decoder.decode(value,{stream:true});}input=JSON.parse(text+decoder.decode());}catch{return json({error:{code:'invalid_input',message:'입력 내용을 확인해 주세요.'}},400);}
 const checked=agentInputSchema.safeParse(input);if(!checked.success)return json({error:{code:'invalid_input',message:'요청은 700자 이내로 입력하고 예산을 확인해 주세요.'}},400);
 try{const key=sessionSecret(),cookie=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('fm_agent_session='))?.slice('fm_agent_session='.length);const guest=guestSession(cookie,key);issuedGuest=guest;const ip=process.env.VERCEL?request.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown':'development';const result=await catalogAgent(guest.id,requestId!,checked.data,{networkKey:networkHash(ip,key)});return respond(result);}
 catch(error){const code=error instanceof Error?error.message:'';const limited=code==='rate_limited',busy=code==='ai_busy'||code==='request_conflict';return respond({error:{code:limited?'rate_limited':busy?'request_conflict':'service_unavailable',message:limited?'오늘의 AI 이용 한도에 도달했습니다.':busy?'이전 요청을 처리 중입니다. 잠시 후 다시 시도해 주세요.':'AI 상담 연결을 준비 중이거나 응답을 완료하지 못했습니다. 상품은 직접 둘러볼 수 있습니다.'}},limited?429:busy?409:503);}
}
