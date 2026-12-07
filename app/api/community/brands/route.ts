import { getBrands } from '@/lib/community/repository';
import { json, unavailable } from '@/lib/community/http';
export const runtime='nodejs';
export async function GET(){try{return json({brands:await getBrands()});}catch{return unavailable();}}
