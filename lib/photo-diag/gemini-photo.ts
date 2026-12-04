/**
 * 사진 → Gemini(google_search grounding) 단일 요청 진단용.
 *
 * 목적: "검색 자체가 못 찾는 문제"와 "화면이 정보를 누락하는 문제"를 구분하기 위해
 * API 원문·grounding 출처·응답 시간을 가공 없이 보존한다.
 * 프롬프트는 lib/ai/prompts/photo-finder.ts.
 *
 * getLLMProvider()를 거치지 않고 REST를 직접 부르는 이유: 이 진단의 목적이
 * SDK/Provider가 가공하기 전의 원문 JSON(groundingMetadata 포함)을 보는 것이기 때문.
 * 실제 서비스로 옮길 때는 Provider에 메서드를 추가한다.
 *
 * 키·사진 원본은 절대 로그/응답에 남기지 않는다.
 */

import { buildPhotoFinderText } from "@/lib/ai/prompts/photo-finder";
import { assertAiDailyBudget } from "@/lib/ai/rate-limit";

export const DEFAULT_PHOTO_MODEL = "gemini-flash-latest";
/** thinking 토큰까지 포함되는 상한. 잘림 여부는 finishReason=MAX_TOKENS로 기록된다. */
export const PHOTO_MAX_OUTPUT_TOKENS = 8192;

export type GroundingSource = { title: string; uri: string };

export type PhotoSearchDiag = {
  ok: boolean;
  error?: string;
  httpStatus?: number;
  requestedModel: string;
  maxOutputTokens: number;
  modelVersion?: string;
  prompt: string;
  note: string;
  elapsedMs: number;
  finishReason?: string;
  /** thought 파트를 제외한 최종 텍스트 원문 */
  rawText: string;
  webSearchQueries: string[];
  groundingSources: GroundingSource[];
  groundingSupportCount: number;
  usage?: Record<string, unknown>;
  /** generateContent 응답 JSON 전체 (요청 이미지는 포함되지 않음) */
  rawJson?: unknown;
};

type GeminiPart = { text?: string; thought?: boolean };
type GeminiCandidate = {
  content?: { parts?: GeminiPart[] };
  finishReason?: string;
  groundingMetadata?: {
    webSearchQueries?: string[];
    groundingChunks?: { web?: { uri?: string; title?: string } }[];
    groundingSupports?: unknown[];
  };
};
type GeminiResponse = {
  candidates?: GeminiCandidate[];
  modelVersion?: string;
  usageMetadata?: Record<string, unknown>;
  error?: { message?: string; status?: string };
};

const MODEL_ID_PATTERN = /^[a-zA-Z0-9.-]+$/;

export async function runPhotoSearch(input: {
  imageBase64: string;
  mimeType: string;
  prompt: string;
  note: string;
  model: string;
  timeoutMs?: number;
}): Promise<PhotoSearchDiag> {
  const base = {
    requestedModel: input.model,
    maxOutputTokens: PHOTO_MAX_OUTPUT_TOKENS,
    prompt: input.prompt,
    note: input.note,
    rawText: "",
    webSearchQueries: [],
    groundingSources: [],
    groundingSupportCount: 0,
  };

  const apiKey = process.env.GOOGLE_AI_API_KEY?.trim();
  if (!apiKey) {
    return { ...base, ok: false, error: "GOOGLE_AI_API_KEY 없음", elapsedMs: 0 };
  }
  if (!MODEL_ID_PATTERN.test(input.model)) {
    return { ...base, ok: false, error: "모델 ID 형식 오류", elapsedMs: 0 };
  }

  try {
    assertAiDailyBudget();
  } catch (error) {
    return { ...base, ok: false, error: (error as Error).message, elapsedMs: 0 };
  }

  const text = buildPhotoFinderText(input.prompt, input.note);

  const started = Date.now();
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${input.model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { inlineData: { mimeType: input.mimeType, data: input.imageBase64 } },
                { text },
              ],
            },
          ],
          tools: [{ google_search: {} }],
          generationConfig: { maxOutputTokens: PHOTO_MAX_OUTPUT_TOKENS },
        }),
        signal: AbortSignal.timeout(input.timeoutMs ?? 180_000),
        cache: "no-store",
      }
    );
    const elapsedMs = Date.now() - started;
    const json = (await res.json().catch(() => null)) as GeminiResponse | null;

    if (!res.ok || !json) {
      return {
        ...base,
        ok: false,
        httpStatus: res.status,
        error: json?.error?.message ?? `HTTP ${res.status}`,
        elapsedMs,
        rawJson: json,
      };
    }

    const candidate = json.candidates?.[0];
    const rawText = (candidate?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    const gm = candidate?.groundingMetadata;

    return {
      ...base,
      ok: true,
      httpStatus: res.status,
      modelVersion: json.modelVersion,
      elapsedMs,
      finishReason: candidate?.finishReason,
      rawText,
      webSearchQueries: gm?.webSearchQueries ?? [],
      groundingSources: (gm?.groundingChunks ?? [])
        .map((c) => ({ title: c.web?.title ?? "", uri: c.web?.uri ?? "" }))
        .filter((s) => s.uri),
      groundingSupportCount: gm?.groundingSupports?.length ?? 0,
      usage: json.usageMetadata,
      rawJson: json,
    };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    return {
      ...base,
      ok: false,
      error: name === "TimeoutError" ? "시간 초과" : error instanceof Error ? error.message : "요청 실패",
      elapsedMs: Date.now() - started,
    };
  }
}
