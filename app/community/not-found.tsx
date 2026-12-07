import Link from 'next/link';
export default function NotFound(){return <section className="fm-empty"><h1>이 페이지를 찾을 수 없어요.</h1><p>삭제되었거나 공개되지 않은 정보일 수 있습니다.</p><Link href="/community">피드로 돌아가기</Link></section>}
