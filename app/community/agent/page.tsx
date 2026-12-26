import {z} from 'zod';
import {AgentConversation} from '@/components/catalog/AgentConversation';
import {getEntry} from '@/lib/catalog/repository';
export default async function AgentPage({searchParams}:{searchParams:Promise<{product?:string;style?:string}>}){const{product,style}=await searchParams;let name:string|undefined;if(product&&z.uuid().safeParse(product).success){try{name=(await getEntry(product))?.name;}catch{}}return <AgentConversation style={typeof style==="string"?style.slice(0,120):undefined} productName={name} productId={name?product:undefined}/>}
