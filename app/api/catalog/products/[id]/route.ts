import {z} from 'zod';
import {getEntry} from '@/lib/catalog/repository';
import {json,unavailable} from '@/lib/community/http';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const{id}=await params;if(!z.uuid().safeParse(id).success)return json({error:{code:'not_found'}},404);try{const product=await getEntry(id);return product?json({product}):json({error:{code:'not_found'}},404);}catch{return unavailable();}}
