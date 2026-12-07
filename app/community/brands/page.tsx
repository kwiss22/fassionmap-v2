import Link from 'next/link';
import { getBrands } from '@/lib/community/repository';
import { ConnectionNotice } from '@/components/community/CommunityViews';
export default async function BrandsPage(){let brands;try{brands=await getBrands();}catch{return <ConnectionNotice/>;}return <><span className="fm-eyebrow">BRANDS TO KNOW</span><h1>브랜드에서 시작되는 취향.</h1><div className="fm-brand-grid">{brands.length?brands.map(b=><Link key={b.id} href={`/community/brands/${encodeURIComponent(b.id)}`}><h2>{b.name}</h2><p>{b.description}</p><span>브랜드 둘러보기</span></Link>):<div className="fm-empty">아직 등록된 브랜드가 없습니다.</div>}</div></>}
