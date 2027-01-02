'use client';
import {useState} from 'react';
import type {Product} from '@/lib/product';
import {topics} from '@/lib/catalog/style-topics';

export function Alternatives({enabled,style='',budget}:{enabled:boolean;style?:string;budget?:number}){
 const [topic,setTopic]=useState(()=>Math.max(0,topics.findIndex(t=>t[2].test(style))));
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [items,setItems]=useState<Product[]>([]);
 async function search(){
   setBusy(true);setItems([]);setMessage('');
   try{
     const res=await fetch('/api/catalog/alternatives?topic='+topic,{signal:AbortSignal.timeout(12000)});
     if(!res.ok)throw Error();
     const data:{products:Product[];checkedAt:string}=await res.json();
     const matches=data.products.filter(p=>!budget||p.price<=budget);
     setItems(matches);
     setMessage(matches.length?'조회 '+new Date(data.checkedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' (한국 시간)':
       '가격과 제휴 링크를 확인할 수 있는 조건 내 상품이 없어요. 다른 종류를 선택해 보세요.');
   }catch{setMessage('판매처 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.')}
   finally{setBusy(false)}
 }
 return <section className="fm-section-title fm-alternatives">
   <span className="fm-eyebrow">ALIEXPRESS · 제휴</span>
   <h2>비슷한 스타일 둘러보기</h2>
   <p>선택한 키워드로 찾는 별도 상품입니다. 사진 속 제품이나 동일 브랜드로 확인된 상품은 아닙니다.</p>
   {!enabled?<p role="status">현재 알리익스프레스 상품 조회를 이용할 수 없어요.</p>:<>
   <p>제휴 링크로 구매하면 패션맵이 수수료를 받을 수 있습니다. 배송비·세금과 최종 가격은 판매처에서 확인하세요.</p>
   <div className="fm-topics">{topics.map(([label],i)=><button key={label} disabled={busy} aria-pressed={topic===i} onClick={()=>{setTopic(i);setMessage('');setItems([])}}>{label}</button>)}</div>
   <button className="fm-cta" disabled={busy} onClick={search}>{busy?'조회 중…':'알리에서 '+topics[topic][0]+' 찾기'}</button>
   <p role="status">{message}</p>
   <div className="fm-catalog-grid">{items.map(p=><a className="alt-product" key={p.id} href={p.link} target="_blank" rel="sponsored noopener">
    <img loading="lazy" referrerPolicy="no-referrer" src={p.imageUrl} alt="" onError={e=>{e.currentTarget.hidden=true}}/>
    <span>{p.name}</span><strong>{p.price.toLocaleString('ko-KR')}원</strong>판매처에서 보기 ↗
   </a>)}</div></>}
 </section>
}
