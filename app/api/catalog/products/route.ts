import {listEntries} from '@/lib/catalog/repository';
import {json,unavailable} from '@/lib/community/http';
export const runtime='nodejs';
export async function GET(){try{return json({products:await listEntries(),scope:'registered-catalog'});}catch{return unavailable();}}
