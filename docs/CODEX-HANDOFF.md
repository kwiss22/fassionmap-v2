# Codex 검토 요청 — 사진 속 옷 찾기 (2026-12-04)

## 목표

사진 속 옷의 **브랜드·제품·실제 판매처**를 빠르고 정확하게 찾는 것. 비교 기준은 Gemini 웹에 사진을 넣고
"이 옷 판매하는 사이트 찾아줘"라고 물었을 때의 결과(정확도, 국내 판매 링크, 속도).

제약:
- 네이버 쇼핑 API는 2026-07-31 종료. 다시 연결하지 않는다.
- AliExpress는 원본을 못 찾았을 때 사용자가 선택하는 대안으로만 쓴다.
- 가격·재고·정확도 수치를 만들어 넣지 않는다.
- 상품 이미지를 못 가져오면 큰 빈 영역 대신 제품명·판매 링크를 먼저 보여준다.

`AGENTS.md`와 `docs/PRD.md`에는 "사진 분석 하지 않음", "모든 결과는 네이버 경유" 같은 이전 기획이 남아 있다.
최신 방향은 위 목표가 우선이며, 문서 정리는 아직 하지 않았다.

## 지금 화면

| 화면 | 스크린샷 |
|---|---|
| 상품 검색 (모바일 390px, AliExpress 결과) | [mobile-search.png](screenshots/mobile-search.png) |
| 피드 | [mobile-feed.png](screenshots/mobile-feed.png) |
| 저장함 / 내 정보 | [mobile-saved.png](screenshots/mobile-saved.png), [mobile-me.png](screenshots/mobile-me.png) |
| 사진 검색 진단 (빈 상태) | [photo-diag-empty.png](screenshots/photo-diag-empty.png) |
| 사진 검색 진단 (결과) | [photo-diag-result.png](screenshots/photo-diag-result.png) |

## 사진 검색 진단 도구 (개발 전용)

`npm run dev` → http://localhost:3000/admin/photo-diag

사진과 짧은 요청을 Gemini(`google_search` 도구 사용)에 한 번 보내고, API 원문·검색 출처·응답 시간을
"화면에 표시될 결과"와 나란히 보여준다. 검색 자체의 문제와 화면의 정보 누락을 구분하는 것이 목적.

| 파일 | 역할 |
|---|---|
| `lib/ai/prompts/photo-finder.ts` | 프롬프트 (reference/photo-finder에서 그대로 옮김) |
| `lib/photo-diag/gemini-photo.ts` | Gemini REST 단일 호출, 원문 JSON 보존 |
| `lib/photo-diag/extract.ts` | 화면 추출 로직(레퍼런스와 동일) + 원문 링크별 표시/누락 이유 |
| `app/api/diag/photo-search/route.ts` | 진단 API (production에서 404) |
| `app/api/diag/photo-records/route.ts` | 비교 기록 저장 (`data/photo-diag/`, git 제외) |
| `app/admin/photo-diag/` | 진단 화면 |

Provider 추상화(`getLLMProvider()`)를 거치지 않고 REST를 직접 부른다. SDK가 가공하기 전의 원문과
groundingMetadata를 보기 위해서다. 실제 서비스로 옮길 때는 Provider에 메서드를 추가해야 한다.

참조 구현: 브랜치 `reference/photo-finder-20261125`의 `reference/photo-finder/` (`HANDOFF.md` 참고).

## 지금까지 측정한 것 (샘플 사진 1장 `coat.jpg`, 정답 모름)

### 1. 레퍼런스의 긴 프롬프트는 검색을 억제한다

| 프롬프트 | 검색어 | 출처 | 결과 |
|---|---|---|---|
| 레퍼런스 프롬프트 (주의 문구 많음) | 0개 (2회 중 2회) | 0 | "브랜드·제품 알 수 없음", 링크 없음 |
| "이 옷 판매하는 사이트 찾아줘" | 1–3개 | 6–12 | 군용 필드 자켓으로 특정, Etsy/eBay 등 |

"모르면 모른다고 해", "단정하지 마" 같은 지시 때문에 모델이 검색 없이 바로 포기하는 것으로 보인다.

### 2. 화면 추출이 정보를 버린다

짧은 프롬프트의 답에는 본문 링크가 없고, 판매처 주소는 `groundingMetadata.groundingChunks`에만 있다.
레퍼런스 추출 로직은 본문의 markdown 링크만 읽어서 **판매 링크 0개**가 됐다. "브랜드: …" 줄이 없으면
브랜드도 빈칸이 된다.

### 3. 속도

같은 사진, 짧은 프롬프트, google_search 사용:

| 설정 | 첫 글자 | 완료 | 검색 | 답 수준 |
|---|---|---|---|---|
| gemini-flash-latest (3.8-flash), thinking 기본 | — | 31–41초 | 할 때도 안 할 때도 있음 | 보통 |
| 같은 모델, `thinkingLevel: "low"` | — | 14초 | 함 | 기본과 비슷 |
| 같은 모델, low + 스트리밍 | 9초 | 16초 | 함 | 기본과 비슷 |
| gemini-flash-lite-latest (3.5-flash-lite) | — | 6초 | 함 | 엉뚱함("스톡 사진") |
| flash-lite + 스트리밍 | 3초 | 4초 | 함 | 정보 거의 없음 |

`thinkingLevel: "minimal"`은 3.8-flash에서 400(미지원).

### 4. 일관성

같은 사진인데 실행마다 답이 다르다 (캐나다군 MK2 / 미군 정글 퍼티그 / 검색 안 하고 포기).
정답을 아는 사진으로 정확도를 따로 검증해야 한다.

## 검토해 줬으면 하는 것

1. 빠르면서(첫 글자 10초 이내 목표) 검색을 확실히 하게 만드는 프롬프트·설정 구성
2. 본문 링크 + grounding 출처를 합쳐 판매처 후보를 보여주는 화면 추출 방식
   (grounding URI는 `vertexaisearch.cloud.google.com` 리다이렉트 주소임)
3. 스트리밍 결과를 단계적으로 보여주는 UI (제품명 먼저, 판매 링크는 나오는 대로)
4. 지금 앱 UI(스크린샷)에서 사진 검색을 메인으로 놓으려면 무엇을 바꿔야 할지

## 실행

```bash
npm install
cp .env.local.example .env.local   # GOOGLE_AI_API_KEY 필요 (결제 연결된 프로젝트의 키여야 google_search 사용 가능)
npm run dev
```
