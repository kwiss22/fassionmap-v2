import {alternativesEnabled} from '@/lib/catalog/alternatives';
import {Alternatives} from '@/components/catalog/Alternatives';
import Link from 'next/link';
import {listEntries} from '@/lib/catalog/repository';
import {CatalogCard} from '@/components/catalog/CatalogCard';
export default async function ProductsPage(){let products;try{products=await listEntries();}catch{return <><h1>아이템</h1><p role="status">현재 제품 정보를 불러오지 못했어요.</p><Link className="fm-cta" href="/community/brands">브랜드 공식 사이트 둘러보기</Link><Alternatives enabled={alternativesEnabled()}/></>;}return <><span className="fm-eyebrow">CURATED PRODUCTS</span><h1>취향을 발견하는 제품들.</h1><p className="fm-intro">확인한 제품 정보와 판매처를 한곳에서 살펴보세요.</p><Link className="fm-cta" href="/community/agent">AI와 함께 찾아보기</Link><div className="fm-catalog-grid">{products.length?products.map(p=><CatalogCard key={p.id} product={p}/>):<div className="fm-empty">아직 공개된 제품이 없습니다. 확인을 마친 제품부터 소개하겠습니다.</div>}</div><p className="fm-note">일부 판매처 링크는 제휴 링크이며, 해당 링크를 통해 구매하면 FashionMap이 수수료를 받을 수 있습니다.</p><Alternatives enabled={alternativesEnabled()}/></>}
