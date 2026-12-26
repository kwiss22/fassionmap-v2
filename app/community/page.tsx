import Link from 'next/link';
import {listEntries} from '@/lib/catalog/repository';
import {getBrands,getPosts} from '@/lib/community/repository';
import {CatalogCard} from '@/components/catalog/CatalogCard';
import {Lookbook} from '@/components/community/Discover';
import {PostCard} from '@/components/community/CommunityViews';

export default async function CommunityPage({searchParams}:{searchParams:Promise<{cursor?:string}>}){
 const {cursor}=await searchParams;
 const [brands,page,products]=await Promise.all([
 getBrands().catch(()=>null),getPosts(cursor??null).catch(()=>null),listEntries({limit:6}).catch(()=>null)]);
 return <>
 {!cursor&&<>
 <Lookbook/>
 <Link className="agent-strip" href="/community/agent"><b>✦</b><div><strong>오늘은 어떻게 입을까요?</strong><span>AI 코디에게 상황과 예산을 알려주세요</span></div><em>→</em></Link>
 {!!brands?.length&&<section className="fm-brand-strip" aria-label="브랜드 탐색">{brands.slice(0,4).map(b=><Link key={b.id} href={'/community/brands/'+encodeURIComponent(b.id)}>{b.name}<small>브랜드 둘러보기 ↗</small></Link>)}</section>}
 </>}
 {!!page?.posts.length&&<><div className="fm-section-title"><h2>새로운 이야기</h2></div><section className="fm-grid">{page.posts.map(p=><PostCard key={p.id} post={p}/>)}</section></>}
 {page?.nextCursor&&<Link className="fm-more" href={'/community?cursor='+encodeURIComponent(page.nextCursor)}>더 보기</Link>}
 {cursor&&<Link href="/community">처음으로</Link>}
 {!cursor&&!!products?.length&&<><div className="fm-section-title"><h2>착장에 더할 아이템</h2></div><section className="fm-catalog-grid">{products.map(p=><CatalogCard key={p.id} product={p}/>)}</section></>}
 {(!page||!brands||!products)&&<p className="fm-note" role="status">일부 브랜드·커뮤니티 정보를 불러오지 못했어요.</p>}
 </>
}
