# Gemini 커뮤니티 답변 연결

## 연결한 기능

`getLLMProvider('gemini').generateCommunityReply()`로 제품 질문 답변 초안을 생성한다. 기존 provider에 메서드를 추가하고 mock 구현도 유지했다. 키는 서버에서 `GOOGLE_AI_API_KEY` → `GEMINI_API_KEY` → 기존 환경 이름 `gemini` 순서로 찾는다. 기존 다른 AI 기능은 LLM_PROVIDER 선택을 그대로 유지한다.

새 프롬프트는 웹 검색·이미지 확인을 실행하지 않았음을 명시한다. 모르는 제품의 가격·재고·출시일·브랜드를 생성하지 않도록 하고, 답변에 `needsVerification`을 반환한다. JSON structured output과 Zod 이중 검증을 사용한다. 이 호출로 실제 제품 검색·웹 근거 검증이 완료됐다고 표시하지 않는다.

## 직접 테스트

- 서버 비밀 설정에 기존 키를 등록한 개발 환경에서 `npm run dev`.
- `/community/ai`에서 참고 제품 설명과 질문을 입력하면 실제 Gemini 요청을 보낸다. 비밀·개인정보를 넣지 않는다.
- 개발 CLI: `node --conditions=react-server --import tsx scripts/check-community-gemini.ts`.
- Node 24 프록시 전용 실행환경에서는 해당 환경의 정상 프록시 설정과 함께 `node --use-env-proxy --conditions=react-server --import tsx scripts/check-community-gemini.ts`로 검사할 수 있다. TLS 검증을 끄지 않는다.

## 현재 경계

공개 댓글 자동 게시가 아니다. DB·인증 없는 상태에서 유료 AI 호출을 인터넷에 노출하지 않도록 `/api/community/ai/reply`와 테스트 화면은 production에서 404 처리한다. 웹/앱 사용자 댓글 및 AI 시스템 댓글 저장은 인증·DB·영속 작업 큐 연결 이후 구현한다. 테스트 화면은 저장하지 않는 개인 답변 초안이다.

요청 크기/입력 길이 제한·동일 출처 검사·25초 제공자 timeout·출력 토큰 상한·24시간 프로세스 메모리 캐시·같은 요청 병합·최대 동시 2건·기존 일일 호출 가드를 적용했다. 자동 재시도는 하지 않는다. 캐시와 호출 가드는 개발 프로세스 범위이며 재시작·다중 인스턴스에 대한 운영 비용 제한이 아니다. 운영 공개 전에 사용자별 영속 한도·관리자 중단·인증·데이터 보관 정책을 추가해야 한다.

## 검증

키 이름 호환·입출력 검증·모의 응답 표시·프로덕션 차단·다른 출처 차단·잘못된 입력 차단을 외부 호출 없이 검사한다. `node --conditions=react-server --import tsx scripts/test-community-ai.ts`.

실제 API 결과는 실행 환경과 제공자 상태에 따라 달라지므로 키 존재·코드 연결·실제 응답·공개 서비스 적용을 각각 구분한다. 키는 소스/로그/브라우저에 포함하지 않는다. 기존 등록 키를 별도 파일로 복제하지 않았다.

### 실제 연결 확인 — 2026-12-11

등록된 기존 키를 사용해 커뮤니티 provider 경로로 한국어 울 니트 관리 질문을 전송했다. 현재 클라우드는 Node의 환경 프록시 사용이 필요했으며 `--use-env-proxy` 적용 후 약 12.3초에 유효한 JSON 답변을 받았다. 공개 게시·웹 검색·상품 가격 검증은 수행하지 않았다. 이 시간은 단일 테스트 값이며 서비스 지연 보장이 아니다. Node 24 개발 서버에서도 환경에 따라 `NODE_USE_ENV_PROXY=1 npm run dev`가 필요할 수 있다.
