import Link from 'next/link';
import {Navigation} from '@/components/community/Discover';
import './community.css';
import './platform.css';
export const metadata={title:'FashionMap — 스타일 발견',description:'착장과 브랜드를 발견하고 AI와 내 스타일을 완성하세요.',manifest:'/fashionmap.webmanifest',icons:{icon:'/style/icon-192.png'}};
export const viewport={viewportFit:'cover',themeColor:'#ffffff'};
export const runtime='nodejs';
export const dynamic='force-dynamic';
export default function CommunityLayout({children}:{children:React.ReactNode}){
 return <div className="fm-app platform" lang="ko">
 <header><Link className="fm-logo" href="/community">FashionMap<sup>●</sup></Link><Navigation/><Link className="about-link" href="/community/about">패션맵 소개 ↗</Link></header>
 <main>{children}</main>
 <footer>FashionMap · 상품 주문과 결제, 배송, 반품은 외부 판매처에서 진행됩니다. 일부 링크를 통해 구매하면 제휴 수수료를 받을 수 있습니다. <Link href="/community/about">자세히 보기</Link></footer>
 </div>
}
