import { getPost,getComments } from '@/lib/community/repository';
import { json,unavailable } from '@/lib/community/http';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const post=await getPost(id);if(!post)return json({error:{code:'not_found',message:'게시물을 찾을 수 없습니다.',retryable:false}},404);return json({post,comments:await getComments(id)});}catch{return unavailable();}}
