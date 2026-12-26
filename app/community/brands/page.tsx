import Link from 'next/link';
import {getBrands} from '@/lib/community/repository';
const directory=[
 ['COS','여유 있는 재킷과 단정한 실루엣','https://www.cos.com/'],
 ['UNIQLO','밝은 니트와 베이직 데님','https://www.uniqlo.com/kr/ko/'],
 ['Carhartt WIP','워크웨어와 포켓 디테일','https://www.carhartt-wip.com/']
];
export default async function BrandsPage(){
 const brands=await getBrands().catch(()=>null);
 return <><span className="fm-eyebrow">BRAND DIRECTORY</span><h1>브랜드 탐색</h1>
 {!!brands?.length&&<div className="fm-brand-grid">{brands.map(b=><Link key={b.id} href={'/community/brands/'+encodeURIComponent(b.id)}><h2>{b.name}</h2><p>{b.description}</p><span>브랜드 둘러보기</span></Link>)}</div>}
 <div className="fm-section-title"><h2>스타일별 공식 사이트</h2><p>패션맵 편집 가이드입니다. 아래 브랜드와의 제휴나 착장 속 제품을 의미하지 않습니다.</p></div>
 <div className="fm-brand-grid">{directory.map(([name,text,url])=><a href={url} target="_blank" rel="noopener" key={name}><h2>{name}</h2><p>{text}</p><span>공식 사이트 ↗</span></a>)}</div>
 {!brands&&<p role="status">등록 브랜드 소식을 불러오지 못했어요.</p>}</>
}
