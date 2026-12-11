import { notFound } from 'next/navigation';
import { geminiApiKey } from '@/lib/ai/gemini-config';
import { ReplyTester } from './ReplyTester';
export default function AiPage(){if(process.env.NODE_ENV==='production')notFound();if(!geminiApiKey())return <section className="fm-empty"><h1>Gemini 설정이 필요합니다.</h1><p>서버 비밀 설정에 GOOGLE_AI_API_KEY 또는 GEMINI_API_KEY를 등록해 주세요. 기존 gemini 이름도 지원합니다.</p></section>;return <ReplyTester/>}
