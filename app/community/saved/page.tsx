import {Lookbook,SavedProducts} from '@/components/community/Discover';
export default function Saved(){
 return <><h1>내 컬렉션</h1><p>이 기기의 브라우저에 저장됩니다. 사이트 데이터를 지우면 사라져요.</p>
 <div className="fm-section-title"><h2>착장</h2></div><Lookbook savedOnly/>
 <div className="fm-section-title"><h2>아이템</h2></div><SavedProducts/></>
}
