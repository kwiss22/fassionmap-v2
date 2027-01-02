import 'server-only';
import {fetchAliexpressProductsPage} from '@/lib/aliexpress-api';
import {topics} from './style-topics';

export function alternativesEnabled(){
  return ['ALIEXPRESS_APP_KEY','ALIEXPRESS_APP_SECRET','ALIEXPRESS_TRACKING_ID']
    .every(key=>!!process.env[key]?.trim());
}

function allowed(value:string, image=false){
  try{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||url.port)return false;
    return image ? url.hostname.endsWith('.alicdn.com') :
      ['s.click.aliexpress.com','a.aliexpress.com'].includes(url.hostname);
  }catch{return false}
}

async function query(index:number){
  const {items}=await fetchAliexpressProductsPage(topics[index][1],{pageSize:24,koreanAlternatives:true});
  const seen=new Set<string>();
  const products=items.filter(item=>{
    const id=item.id.split('-')[1];
    if(!/^\d+$/.test(id)||seen.has(id)||!allowed(item.link)||!allowed(item.imageUrl,true))return false;
    seen.add(id);
    return true;
  }).slice(0,6);
  return {products,checkedAt:new Date().toISOString()};
}

// Six fixed searches per instance. Share concurrent requests and briefly cool down failures.
const cache=new Map<number,{until:number;value:ReturnType<typeof query>}>();
export function alternatives(index:number){
  if(!Number.isInteger(index)||!topics[index]||!alternativesEnabled())throw Error('unavailable');
  const current=cache.get(index);
  if(current&&current.until>Date.now())return current.value;
  const entry={until:Date.now()+300000,value:query(index)};
  cache.set(index,entry);
  entry.value.catch(()=>{entry.until=Date.now()+15000});
  return entry.value;
}
