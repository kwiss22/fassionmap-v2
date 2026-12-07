import { getPosts, decodeCursor } from '@/lib/community/repository';
import { json, unavailable, writesUnavailable } from '@/lib/community/http';
export const runtime='nodejs';
export async function GET(request:Request){const url=new URL(request.url),cursor=url.searchParams.get('cursor');try{decodeCursor(cursor);}catch{return json({error:{code:'invalid_cursor',message:'페이지 정보를 확인해 주세요.',retryable:false}},400);}try{return json(await getPosts(cursor,url.searchParams.get('brand')));}catch{return unavailable();}}
export const POST=writesUnavailable;
