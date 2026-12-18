import Link from 'next/link';
import type { Metadata } from 'next';
import './community.css';
export const metadata:Metadata={title:'FashionMap — 브랜드와 사람의 이야기',description:'브랜드·제품 소식과 착장을 발견하고 함께 이야기를 나누는 패션 커뮤니티.'};
export const runtime='nodejs';
export const dynamic='force-dynamic';
export default function CommunityLayout({children}:{children:React.ReactNode}){return <div className="fm-app" lang="ko"><header><Link className="fm-logo" href="/community">FashionMap<sup>®</sup></Link><span>THE STYLE COMMUNITY</span><button disabled title="계정 인증 연결 후 이용할 수 있습니다.">착장 올리기 · 준비 중</button></header><div className="fm-shell"><aside><span className="fm-eyebrow">EXPLORE</span><nav aria-label="패션맵 메뉴"><Link href="/community">발견하기</Link><Link href="/community/brands">브랜드</Link><Link href="/community/products">제품 에디트</Link><Link href="/community/agent">AI 쇼핑 에이전트</Link>{process.env.NODE_ENV!=="production"&&<Link href="/community/ai">AI 연결 테스트</Link>}</nav><p>좋아하는 브랜드,<br/>새로운 사람,<br/>이어지는 취향.</p></aside><main>{children}</main></div><footer>FashionMap · 브랜드와 사람의 이야기를 함께 나눕니다. <Link href="/community/about">서비스·제휴 안내</Link></footer></div>}
