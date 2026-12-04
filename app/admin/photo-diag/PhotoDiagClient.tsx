"use client";

import { useEffect, useRef, useState } from "react";

import type { ScreenExtraction } from "@/lib/photo-diag/extract";
import type { PhotoSearchDiag } from "@/lib/photo-diag/gemini-photo";

type SearchResponse = {
  image: { name: string; type: string; bytes: number; sha256: string };
  diag: PhotoSearchDiag;
  screen: ScreenExtraction;
  checkedAt: string;
};

type RecordRow = {
  file: string;
  savedAt: string;
  imageName?: string;
  model?: string;
  apiMs?: number;
  webMs?: number | null;
  verdict?: { problem?: string; apiProduct?: string; webProduct?: string } | null;
};

const PRODUCT_VERDICTS = ["정답", "부분 정답", "오답", "모름이라고 답함", "확인 불가"] as const;
const PROBLEM_TYPES = [
  "문제 없음",
  "검색 자체가 못 찾음",
  "원문엔 있는데 화면에서 누락",
  "둘 다",
  "링크가 틀림(403/404 등)",
] as const;

const box = "rounded-xl border border-outline-variant bg-surface-container-lowest p-4";
const label = "text-[12px] font-medium text-on-surface-variant";
const input =
  "mt-1 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[14px] text-on-surface";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function seconds(ms?: number | null): string {
  return typeof ms === "number" ? `${(ms / 1000).toFixed(1)}초` : "—";
}

export function PhotoDiagClient(props: {
  defaultModel: string;
  defaultPrompt: string;
  webQuestion: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [model, setModel] = useState(props.defaultModel);
  const [prompt, setPrompt] = useState(props.defaultPrompt);
  const [note, setNote] = useState("");
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);

  // Gemini 웹 비교
  const [webModel, setWebModel] = useState("");
  const [webText, setWebText] = useState("");
  const [webSeconds, setWebSeconds] = useState("");
  const [apiProduct, setApiProduct] = useState("");
  const [webProduct, setWebProduct] = useState("");
  const [problem, setProblem] = useState("");
  const [answer, setAnswer] = useState("");
  const [memo, setMemo] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [records, setRecords] = useState<RecordRow[]>([]);

  const startedAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick(Date.now() - startedAt.current), 200);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    void loadRecords();
  }, []);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function loadRecords() {
    const res = await fetch("/api/diag/photo-records").catch(() => null);
    if (!res?.ok) return;
    const json = (await res.json()) as { records: RecordRow[] };
    setRecords(json.records);
  }

  async function run() {
    if (!file) return;
    setRunning(true);
    setError(null);
    setResult(null);
    setSaveMsg(null);
    startedAt.current = Date.now();
    setTick(0);
    const form = new FormData();
    form.set("image", file);
    form.set("model", model);
    form.set("prompt", prompt);
    form.set("note", note);
    try {
      const res = await fetch("/api/diag/photo-search", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? `HTTP ${res.status}`);
      else setResult(json as SearchResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "요청 실패");
    } finally {
      setRunning(false);
    }
  }

  async function save() {
    if (!result) return;
    setSaveMsg(null);
    const webMs = Number(webSeconds) > 0 ? Math.round(Number(webSeconds) * 1000) : null;
    const res = await fetch("/api/diag/photo-records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image: result.image,
        diag: result.diag,
        screen: result.screen,
        web: {
          question: props.webQuestion,
          modelShownOnWeb: webModel || null,
          answer: webText,
          elapsedMs: webMs,
        },
        verdict: {
          correctAnswer: answer || null,
          apiProduct: apiProduct || null,
          webProduct: webProduct || null,
          problem: problem || null,
          memo: memo || null,
        },
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaveMsg(res.ok ? `저장됨: ${json.file}` : `저장 실패: ${json.error ?? res.status}`);
    if (res.ok) void loadRecords();
  }

  const d = result?.diag;
  const s = result?.screen;
  const droppedCount = s?.rawLinks.filter((l) => !l.shownOnScreen).length ?? 0;

  return (
    <div className="mt-6 space-y-5">
      {/* 입력 */}
      <section className={box}>
        <div className="grid gap-4 md:grid-cols-[180px_1fr]">
          <div>
            <span className={label}>사진 (JPEG/PNG/WebP, 4MB 이하)</span>
            <label className="mt-1 flex h-[180px] cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-outline-variant bg-surface text-[12px] text-on-surface-variant">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="선택한 사진" className="h-full w-full object-contain" />
              ) : (
                "눌러서 선택"
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className={label}>모델 ID</span>
                <input className={input} value={model} onChange={(e) => setModel(e.target.value)} />
              </label>
              <label className="block">
                <span className={label}>사용자 메모 (선택, 검증되지 않은 단서로 전달)</span>
                <input
                  className={input}
                  value={note}
                  maxLength={500}
                  placeholder="예: 왼쪽 사람의 재킷"
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>
            <details>
              <summary className="cursor-pointer text-[12px] text-on-surface-variant">
                프롬프트 보기/수정 ({prompt.length}자)
              </summary>
              <textarea
                className={`${input} h-40 font-mono text-[12px]`}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <button
                type="button"
                className="mt-1 text-[12px] underline"
                onClick={() => setPrompt(props.defaultPrompt)}
              >
                기본 프롬프트로 되돌리기
              </button>
            </details>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!file || running}
                onClick={run}
                className="rounded-full bg-primary px-5 py-2 text-[14px] font-medium text-on-primary disabled:opacity-40"
              >
                {running ? "검색 중…" : "Gemini API로 검색"}
              </button>
              {running && <span className="font-mono text-[13px]">{seconds(tick)}</span>}
              {error && <span className="text-[13px] text-error">{error}</span>}
            </div>
          </div>
        </div>
      </section>

      {d && s && (
        <>
          {/* 요약 */}
          <section className={`${box} grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2 lg:grid-cols-4`}>
            <Stat k="상태" v={d.ok ? `성공 (HTTP ${d.httpStatus})` : `실패: ${d.error}`} warn={!d.ok} />
            <Stat k="응답 시간" v={seconds(d.elapsedMs)} />
            <Stat k="요청 모델 → 실제 모델" v={`${d.requestedModel} → ${d.modelVersion ?? "?"}`} />
            <Stat
              k="종료 이유"
              v={d.finishReason ?? "—"}
              warn={!!d.finishReason && d.finishReason !== "STOP"}
            />
            <Stat k="검색 출처(grounding)" v={`${d.groundingSources.length}개`} warn={d.ok && !d.groundingSources.length} />
            <Stat k="Google 검색어" v={d.webSearchQueries.length ? d.webSearchQueries.join(" / ") : "없음"} />
            <Stat k="원문 링크 / 화면 표시" v={`${s.rawLinks.length}개 / ${s.products.length}개`} warn={droppedCount > 0} />
            <Stat
              k="토큰 (입력/출력/생각)"
              v={[d.usage?.promptTokenCount, d.usage?.candidatesTokenCount, d.usage?.thoughtsTokenCount]
                .map((x) => (typeof x === "number" ? x : "—"))
                .join(" / ")}
            />
          </section>

          {/* 원문 vs 화면 */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div className={box}>
              <h2 className="text-[15px] font-semibold">API 원문</h2>
              <p className="text-[12px] text-on-surface-variant">thought 파트를 제외한 최종 텍스트, 가공 없음</p>
              <pre className="mt-3 max-h-[560px] overflow-auto whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                {d.rawText || "(빈 응답)"}
              </pre>
            </div>
            <div className={box}>
              <h2 className="text-[15px] font-semibold">화면에 표시될 결과</h2>
              <p className="text-[12px] text-on-surface-variant">
                reference/photo-finder 추출 로직 그대로. 상품 이미지는 가져오지 않음.
              </p>
              <dl className="mt-3 grid grid-cols-[64px_1fr] gap-y-1 text-[13px]">
                <dt className="text-on-surface-variant">브랜드</dt>
                <dd>{s.brand ?? <Missing />}</dd>
                <dt className="text-on-surface-variant">제품명</dt>
                <dd>{s.model ?? <Missing />}</dd>
                <dt className="text-on-surface-variant">설명</dt>
                <dd>{s.description ?? <Missing />}</dd>
              </dl>
              <ul className="mt-4 space-y-3">
                {s.products.length === 0 && (
                  <li className="text-[13px] text-on-surface-variant">추출된 판매 링크 없음</li>
                )}
                {s.products.map((p) => (
                  <li key={p.url} className="rounded-lg border border-outline-variant p-3">
                    <div className="text-[14px] font-medium">{p.title}</div>
                    {p.reason && <p className="mt-1 text-[12px] text-on-surface-variant">{p.reason}</p>}
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-1 block break-all text-[13px] text-primary underline"
                    >
                      {hostOf(p.url)} — 판매 페이지 열기
                    </a>
                    <span className="mt-1 inline-block text-[11px] text-on-surface-variant">
                      {p.grounded ? "검색 출처와 일치" : "AI가 적은 주소 (검색 출처 목록에 없음)"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 누락 대조 */}
          <section className={box}>
            <h2 className="text-[15px] font-semibold">원문 링크 대조</h2>
            <p className="text-[12px] text-on-surface-variant">
              원문에 나온 모든 링크와 화면 표시 여부. 빠진 링크는 화면 쪽 문제 후보입니다.
            </p>
            {s.rawLinks.length === 0 ? (
              <p className="mt-3 text-[13px]">원문에 링크가 없습니다 → 검색/응답 쪽 문제 후보.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead className="text-on-surface-variant">
                    <tr>
                      <th className="py-1 pr-3 font-medium">화면</th>
                      <th className="py-1 pr-3 font-medium">라벨</th>
                      <th className="py-1 pr-3 font-medium">주소</th>
                      <th className="py-1 font-medium">빠진 이유</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.rawLinks.map((l) => (
                      <tr key={l.url} className="border-t border-outline-variant align-top">
                        <td className="py-1.5 pr-3">{l.shownOnScreen ? "표시" : "누락"}</td>
                        <td className="py-1.5 pr-3">{l.label ?? "—"}</td>
                        <td className="py-1.5 pr-3 break-all">
                          <a href={l.url} target="_blank" rel="noreferrer noopener" className="underline">
                            {l.url}
                          </a>
                        </td>
                        <td className="py-1.5">{l.dropReason ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {s.unusedHeadings.length > 0 && (
              <p className="mt-3 text-[13px]">
                <span className="text-on-surface-variant">카드 제목으로 쓰이지 않은 원문 제목: </span>
                {s.unusedHeadings.join(" · ")}
              </p>
            )}
          </section>

          {/* grounding */}
          <section className={box}>
            <h2 className="text-[15px] font-semibold">검색 출처 (groundingMetadata)</h2>
            <p className="text-[12px] text-on-surface-variant">
              Google 검색 리다이렉트 주소라 실제 판매 페이지 주소와 다를 수 있습니다. 출처가 있다고 동일 제품·재고가
              확인된 것은 아닙니다.
            </p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-[13px]">
              {d.groundingSources.length === 0 && <li className="list-none">없음</li>}
              {d.groundingSources.map((g, i) => (
                <li key={`${g.uri}-${i}`}>
                  <a href={g.uri} target="_blank" rel="noreferrer noopener" className="underline">
                    {g.title || hostOf(g.uri)}
                  </a>
                </li>
              ))}
            </ol>
          </section>

          {/* Gemini 웹 비교 */}
          <section className={box}>
            <h2 className="text-[15px] font-semibold">Gemini 웹과 비교 기록</h2>
            <p className="mt-1 text-[13px]">
              같은 사진을 gemini.google.com에 올리고 이 질문을 그대로 입력하세요:{" "}
              <code className="rounded bg-surface px-1.5 py-0.5">{props.webQuestion}</code>
              <button
                type="button"
                className="ml-2 text-[12px] underline"
                onClick={() => void navigator.clipboard?.writeText(props.webQuestion)}
              >
                복사
              </button>
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className={label}>웹 화면에 표시된 모델 이름 (그대로)</span>
                <input className={input} value={webModel} onChange={(e) => setWebModel(e.target.value)} />
              </label>
              <label className="block">
                <span className={label}>웹 응답 시간 (초, 직접 잰 값)</span>
                <input
                  className={input}
                  inputMode="decimal"
                  value={webSeconds}
                  onChange={(e) => setWebSeconds(e.target.value)}
                />
              </label>
              <label className="block">
                <span className={label}>실제 정답 제품 (아는 경우)</span>
                <input className={input} value={answer} onChange={(e) => setAnswer(e.target.value)} />
              </label>
            </div>
            <label className="mt-3 block">
              <span className={label}>Gemini 웹 답변 원문 (붙여넣기)</span>
              <textarea
                className={`${input} h-36 text-[13px]`}
                value={webText}
                onChange={(e) => setWebText(e.target.value)}
              />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Select k="API 제품 판정" v={apiProduct} set={setApiProduct} options={PRODUCT_VERDICTS} />
              <Select k="웹 제품 판정" v={webProduct} set={setWebProduct} options={PRODUCT_VERDICTS} />
              <Select k="문제 분류" v={problem} set={setProblem} options={PROBLEM_TYPES} />
            </div>
            <label className="mt-3 block">
              <span className={label}>메모 (국내 판매처 유무, 링크 열림 여부 등)</span>
              <textarea className={`${input} h-20 text-[13px]`} value={memo} onChange={(e) => setMemo(e.target.value)} />
            </label>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={save}
                className="rounded-full border border-outline px-5 py-2 text-[14px] font-medium"
              >
                기록 저장
              </button>
              {saveMsg && <span className="text-[13px]">{saveMsg}</span>}
            </div>
            <p className="mt-2 text-[12px] text-on-surface-variant">
              모델·프롬프트·API 원문 JSON·화면 추출 결과·웹 답변이 data/photo-diag/에 저장됩니다. 사진은 파일명과 해시만
              남습니다.
            </p>
          </section>

          <details className={box}>
            <summary className="cursor-pointer text-[14px] font-semibold">API 응답 JSON 전체</summary>
            <pre className="mt-3 max-h-[600px] overflow-auto text-[12px]">
              {JSON.stringify(d.rawJson ?? null, null, 2)}
            </pre>
          </details>
        </>
      )}

      {/* 기록 목록 */}
      <section className={box}>
        <h2 className="text-[15px] font-semibold">저장된 비교 기록</h2>
        {records.length === 0 ? (
          <p className="mt-2 text-[13px] text-on-surface-variant">아직 없음</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-on-surface-variant">
                <tr>
                  <th className="py-1 pr-3 font-medium">시각</th>
                  <th className="py-1 pr-3 font-medium">사진</th>
                  <th className="py-1 pr-3 font-medium">모델</th>
                  <th className="py-1 pr-3 font-medium">API / 웹</th>
                  <th className="py-1 pr-3 font-medium">판정 (API / 웹)</th>
                  <th className="py-1 font-medium">문제 분류</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.file} className="border-t border-outline-variant">
                    <td className="py-1.5 pr-3">{new Date(r.savedAt).toLocaleString("ko-KR")}</td>
                    <td className="py-1.5 pr-3">{r.imageName ?? "—"}</td>
                    <td className="py-1.5 pr-3">{r.model ?? "—"}</td>
                    <td className="py-1.5 pr-3">
                      {seconds(r.apiMs)} / {seconds(r.webMs)}
                    </td>
                    <td className="py-1.5 pr-3">
                      {r.verdict?.apiProduct ?? "—"} / {r.verdict?.webProduct ?? "—"}
                    </td>
                    <td className="py-1.5">{r.verdict?.problem ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div>
      <div className="text-[11px] text-on-surface-variant">{k}</div>
      <div className={`break-words ${warn ? "text-error" : ""}`}>{v}</div>
    </div>
  );
}

function Missing() {
  return <span className="text-error">원문에서 못 찾음</span>;
}

function Select(props: {
  k: string;
  v: string;
  set: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <label className="block">
      <span className={label}>{props.k}</span>
      <select className={input} value={props.v} onChange={(e) => props.set(e.target.value)}>
        <option value="">선택</option>
        {props.options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
