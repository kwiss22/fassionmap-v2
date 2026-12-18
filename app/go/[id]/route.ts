import {z} from 'zod';
import {purchaseDestination} from '@/lib/catalog/repository';
import {communityDb} from '@/lib/community/repository';
import {json,unavailable} from '@/lib/community/http';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const{id}=await params;if(!z.uuid().safeParse(id).success)return json({error:{code:'not_found'}},404);try{const target=await purchaseDestination(id);if(!target)return json({error:{code:'link_unavailable',message:'판매처 링크를 확인 중입니다.'}},404);try{await communityDb().query(`INSERT INTO community_catalog_clicks(product_id,day,clicks) VALUES($1,CURRENT_DATE,1) ON CONFLICT(product_id,day) DO UPDATE SET clicks=community_catalog_clicks.clicks+1`,[id]);}catch{/* Analytics failure must not invent a purchase or block a valid destination. */}return new Response(null,{status:303,headers:{Location:target.url,'Cache-Control':'no-store','Referrer-Policy':'strict-origin-when-cross-origin'}});}catch{return unavailable();}}
