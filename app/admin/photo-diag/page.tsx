import { notFound } from "next/navigation";

import {
  PHOTO_FINDER_PROMPT,
  PHOTO_FINDER_WEB_BASELINE_QUESTION,
} from "@/lib/ai/prompts/photo-finder";
import { DEFAULT_PHOTO_MODEL } from "@/lib/photo-diag/gemini-photo";

import { PhotoDiagClient } from "./PhotoDiagClient";

export const metadata = { title: "사진 검색 진단" };

export default function PhotoDiagPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="min-h-[100dvh] bg-surface px-4 py-8 text-on-surface sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-[22px] font-semibold">사진 검색 진단</h1>
        <p className="mt-1 text-[13px] text-on-surface-variant">
          사진과 짧은 요청을 Gemini API에 한 번 보내고, 응답 원문·검색 출처·응답 시간을 화면 추출 결과와
          나란히 봅니다. 같은 사진을 Gemini 웹에도 넣어 비교 기록을 남깁니다. 개발 환경 전용이며
          사진 원본은 저장하지 않습니다.
        </p>
        <PhotoDiagClient
          defaultModel={DEFAULT_PHOTO_MODEL}
          defaultPrompt={PHOTO_FINDER_PROMPT}
          webQuestion={PHOTO_FINDER_WEB_BASELINE_QUESTION}
        />
      </div>
    </main>
  );
}
