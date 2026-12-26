import {notFound} from 'next/navigation';
import {Lookbook} from '@/components/community/Discover';
export default async function Look({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[012]$/.test(id))notFound();
 return <Lookbook detail={Number(id)}/>
}
