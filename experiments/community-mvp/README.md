# FashionMap Community MVP

Private, server-backed implementation of the original FashionMap social flow, with optional AI assistance. This is a separate prototype, not a modification of the older photo-finder or concept UI.

## Implemented

- Upload a JPEG/PNG/WebP outfit, re-encode it in-browser, write the image and post to R2.
- Add clothing hotspots, edit brand/product links, distinguish author input, unknown products and AI candidates.
- Save, like and follow with per-viewer durable keys. Filter by self-declared region, style, followed accounts, saved items or open questions. Sort by real likes or saved-style overlap (not claimed to be AI).
- Ask/answer product questions and mark them resolved. Questions and answers are durable.
- Request optional AI clothing tag/style drafts and source-backed question research. Requests run separately from posting, with persistent job state; the author explicitly adopts drafts.
- Delete own posts and their photos. Basic ownership, URL/image validation, bounded uploads and same-origin mutation checks.

## Honest limits

The three initial cards are fictional AI-generated examples. Their regional settings are themes, not actual shooting locations. Likes and questions start at zero. There are no fabricated users, sales, popularity scores, prices, affiliate commissions or authenticity guarantees.

This build is owner-private. It has not been opened to other users. It is not a production social network: no public signup, full moderation/report console, durable global abuse/spend guard, pagination beyond the first 60 posts, or affiliate settlement. Preview post capacity is 100.

AI requires a server-only `GEMINI_API_KEY` and optional `GEMINI_MODEL`. No credential values are included. AI completion has not been verified live for this new app. Tests use a mocked model. The AI execution request remains open separately from the posting request; closing the browser may interrupt it. Interrupted jobs are marked failed after 90 seconds and never prevent manual use. This is not a fully autonomous durable queue.

The R2 deployment binding has not yet been verified live. The deployment credential transport was rejected by automatic approval review. No live URL should be described as ready until deployment and storage checks succeed.

## Data model

`BUCKET` stores `posts/`, `images/`, `questions/`, `answers/`, `likes/`, `users/<hashed-user>/saved/`, `users/<hashed-user>/follows/`, and `jobs/`. Viewer identity comes from Sites' `oai-authenticated-user-id` header. Missing identity cannot write. A display alias is chosen by the author; no facial identity or body classification is inferred.

The code does not store API credentials, personal email addresses or source image metadata. Do not make the Site public without access, abuse, moderation, storage lifecycle and consent review. Deleting a post removes its post record and photo; replies/jobs and related references are not yet fully purged and need a retention policy before public launch.

## Checks / build

Node.js 22+; no dependencies:

```sh
npm test
npm run build
```

`dist/server/index.js` exports a Worker `fetch(request, env, ctx)` handler. The hosting manifest declares the intended R2 binding. It is not a Next.js page and should not overwrite the existing Next.js app. No external credentials are required for tests; a memory R2 double checks the actual API workflow and ownership boundaries.

Browser viewport QA was not available. The interface includes responsive desktop/tablet/mobile CSS, but screenshots and actual device testing are still required.

## Handoff location

This folder is an isolated experiment under fassionmap-v2. The root Next.js application is unchanged. Copy hosting.example.json only when configuring a new supported deployment; it contains no Site identity.

## v1.0 SNS 화면 작업 (2026-12-05)

기본 `/`는 브랜드 이야기·착장이 섞인 SNS 피드다. `/brands`, `/brands/:slug`, `/posts/:id`는 새로고침 가능한 직접 경로이며 기존 서버 저장형 실험판은 `/community.html`에 보존했다.

새 피드의 브랜드 소식은 **UI 예시**이며 실제 신상·제품 발표가 아니다. AI 생성 이미지는 해당 브랜드 상품을 묘사하지 않는다. 댓글·저장·브랜드 관심은 이 브라우저의 체험 데이터다. 실제 로그인·공개 댓글·동기화·AI 자동 선정·수집·게시·답변과 연결되지 않았다. 계정 기반 SNS로 오인시키지 않도록 화면에 표시했다. 공식 홈페이지 링크 외 제공처를 검증한 것으로 표시하지 않는다.

검증: 기존 API 테스트, 새 UI JavaScript 구문 검사, 생성 Worker 구문 검사, 실제 fetch 핸들러 경로/이미지 MIME 검사, DOM 피드/브랜드/상세/누락 상태 확인. 브라우저 렌더링과 반응형 시각 검사는 미완료. 이 변경만으로 운영 가능한 v1.0이 완성된 것은 아니다.
