import {alternativesEnabled} from '@/lib/catalog/alternatives';
import {Alternatives} from '@/components/catalog/Alternatives';
import {topics} from '@/lib/catalog/style-topics';
import {notFound} from 'next/navigation';
import {Lookbook} from '@/components/community/Discover';
export default async function Look({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[012]$/.test(id))notFound();
 return <><Lookbook detail={Number(id)}/><Alternatives key={id} enabled={alternativesEnabled()} style={topics[Number(id)][0]}/></>
}
