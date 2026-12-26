'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import type {CatalogEntry} from '@/lib/catalog/schema';
import {CatalogCard} from '../catalog/CatalogCard';

const paths=['M3 10l9-7 9 7v11h-6v-7H9v7H3z','M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z','M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6m-3-3h6','M3 4h18v16H3zM8 4v16M12 9h5m-5 4h4','M5 3h14v18l-7-5-7 5z'];
function Icon({i,fill=false}:{i:number;fill?:boolean}){
 return <svg aria-hidden width="23" height="23" viewBox="0 0 24 24" fill={fill?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={paths[i]}/></svg>
}
export function Navigation(){
 const path=usePathname();
 return <nav className="platform-nav" aria-label="주 메뉴">{['','brands','agent','products','saved'].map((slug,i)=>{
 const href='/community'+(slug?'/'+slug:'');
 const active=i?path.startsWith(href):path===href||/^\/community\/(looks|posts)/.test(path);
 return <Link key={slug} href={href} aria-current={active?'page':undefined}><Icon i={i}/>{['발견','브랜드','AI 코디','아이템','저장'][i]}</Link>
 })}</nav>
}
const looks=[
 ['미니멀','블레이저의 여유','블랙 블레이저 · 화이트 티셔츠','어깨선이 살짝 내려오는 블레이저에 흰 티셔츠를 받쳐 입어 보세요. 재킷을 열었을 때 보이는 흰색이 어두운 차림에 선을 만들어 줍니다.','검은색 와이드 팬츠와 가죽 로퍼로 마무리하면 출근길에도 잘 어울려요.'],
 ['데일리','부드러운 오후','아이보리 니트 · 라이트 데님','아이보리 니트의 도톰한 질감은 밝은 워싱 데님과 잘 어울려요. 니트 앞자락만 살짝 넣어 허리선을 잡아 보세요.','가방과 신발에 짙은 브라운을 반복하면 밝은 두 색이 차분하게 이어집니다.'],
 ['캐주얼','도시의 유틸리티','올리브 필드 재킷 · 크루넥 티셔츠','앞주머니가 큰 재킷을 입을 때는 안쪽을 단색 티셔츠로 정리해 보세요. 올리브와 흰색이 만나면 무거운 원단도 한결 가볍게 보여요.','일자 데님과 낮은 스니커즈를 더하면 걷기 좋은 주말 옷차림이 됩니다.']
];
const key='fm-saved-looks';
function read(key:string):string[]{
 const data=JSON.parse(localStorage.getItem(key)||'[]');
 return Array.isArray(data)?data.filter(x=>typeof x==='string'):[];
}
export function Lookbook({detail,savedOnly=false}:{detail?:number;savedOnly?:boolean}){
 const [filter,setFilter]=useState('전체'),[ids,setIds]=useState<string[]|null>(null),[error,setError]=useState('');
 useEffect(()=>{
 function sync(){try{setIds(read(key))}catch{setError('이 기기의 저장 설정을 확인해 주세요.')}}
 sync();window.addEventListener('storage',sync);window.addEventListener('pageshow',sync);
 return ()=>{window.removeEventListener('storage',sync);window.removeEventListener('pageshow',sync)}
 },[]);
 function toggle(id:string){
 try{const old=read(key),next=old.includes(id)?old.filter(x=>x!==id):[id,...old];localStorage.setItem(key,JSON.stringify(next));setIds(next)}
 catch{setError('저장할 수 없습니다. 브라우저 설정을 확인해 주세요.')}
 }
 const list=looks.map((item,i)=>({item,i})).filter(({item,i})=>detail!==undefined?detail===i:savedOnly?ids?.includes(String(i)):filter==='전체'||filter===item[0]);
 return <>
 {detail===undefined&&!savedOnly&&<div className="edit-title"><h1>스타일 발견</h1><div>{['전체',...looks.map(l=>l[0])].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div></div>}
 {error&&<p role="alert">{error}</p>}
 {savedOnly&&ids&&!list.length&&<Link className="fm-cta" href="/community">저장할 스타일 둘러보기 →</Link>}
 <div className={detail===undefined?'look-grid':'look-detail'}>{list.map(({item:[tag,title,items,tip,finish],i})=>{
 const id=String(i),saved=!!ids?.includes(id);
 const art=<><img src={'/style/look-'+id+'.webp'} alt={items} width="418" height="418"/><div><small>{tag}</small><strong>{title}</strong><span>{items}</span></div></>;
 return <article key={id}><div className="look-cover">{detail===undefined?<Link href={'/community/looks/'+id}>{art}</Link>:art}
 <button onClick={()=>toggle(id)} aria-label={title+' 저장'} aria-pressed={saved}><Icon i={4} fill={saved}/></button></div>
 {detail!==undefined&&<section><Link href="/community">← 발견으로</Link><h1>{title}</h1><p>{tip}</p><p>{finish}</p><Link className="fm-cta" href={'/community/agent?style='+encodeURIComponent(items)}>이 조합으로 AI 코디 받기 ↗</Link></section>}</article>
 })}</div>
 {!!list.length&&<p className="edit-credit">FashionMap Edit　·　AI 생성 착장 이미지</p>}
 </>
}
export function SavedProducts(){
 const [items,setItems]=useState<CatalogEntry[]>([]),[note,setNote]=useState('불러오는 중…');
 useEffect(()=>{
 let current=true;
 async function load(){
 try{
 const ids=read('fm-catalog-saved').filter(id=>/^[a-f0-9-]{36}$/i.test(id));
 const results=await Promise.allSettled(ids.map(async id=>{
 const r=await fetch('/api/catalog/products/'+id,{cache:'no-store'});
 if(!r.ok)throw Error();
 return (await r.json()).product as CatalogEntry;
 }));
 if(!current)return;
 const visible=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
 setItems(visible);setNote(!ids.length?'아직 저장한 아이템이 없어요.':visible.length<ids.length?'일부 아이템을 불러올 수 없습니다.':'');
 }catch{if(current)setNote('저장 목록을 읽을 수 없습니다.')}
 }
 load();window.addEventListener('storage',load);window.addEventListener('fm-save',load);
 return ()=>{current=false;window.removeEventListener('storage',load);window.removeEventListener('fm-save',load)}
 },[]);
 return <>{note&&<p role="status">{note}</p>}<div className="fm-catalog-grid">{items.map(product=><CatalogCard key={product.id} product={product}/>)}</div></>
}
