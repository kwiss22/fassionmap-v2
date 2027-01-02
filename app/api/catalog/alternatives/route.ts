import {alternatives,alternativesEnabled} from '@/lib/catalog/alternatives';
import {topics} from '@/lib/catalog/style-topics';
export async function GET(request:Request){
  const topic=new URL(request.url).searchParams.get('topic');
  if(!topic||!/^\d$/.test(topic)||!topics[Number(topic)])
    return Response.json({error:'invalid_topic'},{status:400});
  if(!alternativesEnabled())return Response.json({error:'not_configured'},{status:503});
  try{
    return Response.json(await alternatives(Number(topic)),{headers:{'Cache-Control':'no-store'}});
  }catch{
    return Response.json({error:'temporarily_unavailable'},{status:502});
  }
}
