# 비공개 QA 배포 준비

## 현재 상태

배포 대상은 kwiss22/fassionmap-v2의 feature/community-ai-mvp-20261204 브랜치다. 새 SNS 경로는 /community이며 기존 홈/쇼핑 화면과 구분한다. Vercel용 프레임워크·설치·빌드 설정을 vercel.json에 추가했다. 이 파일이나 GitHub push만으로 배포가 생성되는 것은 아니다.

직접 배포용 토큰은 없지만 GitHub 상태 조회에서 이 저장소의 기존 Vercel 자동 배포 연결과 성공한 Preview deployment를 확인했다. 새 브랜치 push도 Vercel이 자동 빌드한다. 현재 Cloud에는 HTTP/SSH 미리보기 포털도 없다. Sites의 현재 source 인증은 http_extra_header이고, 이전 자동 승인 검토에서 토큰을 터미널 세션에 보내는 동작이 거부됐다. 같은 방식의 전송을 재시도하거나 우회하지 않았다.

## Vercel에서 연결할 대상

- Repository: kwiss22/fassionmap-v2
- QA branch: feature/community-ai-mvp-20261204
- Root Directory: 저장소 루트 (experiments/community-mvp가 아님)
- Framework: Next.js
- Build: npm run build
- Node: 24.x 권장 (현재 로컬 검증 버전과 동일 계열)
- 초기 접근: Deployment Protection의 Vercel Authentication 등 제공되는 비공개 접근 보호를 켠다. 지원 여부/플랜을 확인한다. 보호를 지원하지 않으면 민감 테스트 데이터·유료 공개 AI를 노출하지 않는다.
- 새 프로젝트의 기본 Production Branch가 master일 수 있으므로 QA 브랜치의 배포인지 반드시 확인한다. 기존 서비스의 도메인·Production Branch를 임의 변경하지 않는다.

## 필요한 서버 설정

| 이름 | 용도 | 연결 안 됐을 때 |
|---|---|---|
| COMMUNITY_DATABASE_URL | TLS 검증 가능한 PostgreSQL 접속 | /community는 연결 준비 화면, API는 503 |
| GOOGLE_AI_API_KEY 또는 GEMINI_API_KEY | Gemini 호출 | AI 실행 불가 |
| GEMINI_MODEL | 선택 모델 설정 | gemini-flash-latest 기본값 |

키와 DB URL은 플랫폼 비밀 설정에만 등록한다. 기존 Cloud 환경의 gemini 변수는 Vercel로 자동 복사되지 않는다. 비밀값을 채팅·Git·배포 로그에 넣지 않는다. NEXT_PUBLIC_ 접두어 금지.

DB 준비 후 백업/권한을 확인한 신뢰할 수 있는 실행 환경에서 npm run db:community로 001/002 schema를 적용한다. migration에는 데모 계정·가짜 신상·댓글 자동 주입이 없다. QA 콘텐츠는 권한 있는 운영자가 입력하고 실제/예시 여부를 기록해야 한다.

## 배포 후 QA 순서

1. 배포 보호 상태, QA 브랜치와 commit, HTTPS 접속 확인.
2. /community, /community/brands와 실제 브랜드/게시물 상세 직접 접근·새로고침·뒤로가기.
3. DB가 없는 경우 503과 연결 준비 화면, 빈 DB이면 빈 목록. 이 둘을 정상 데이터 노출로 혼동하지 않는다.
4. 공개/검토 통과 콘텐츠만 조회되는지 확인. 비공개·삭제·숨김은 상세/API/댓글에서도 제외.
5. production의 /community/ai와 /api/community/ai/reply는 의도적으로 404. 인증 없는 유료 테스트 API를 열지 않는다.
6. 일반 사용자 공개 게시/댓글 작성은 인증 미구현 상태로 비활성. worker는 별도 실행 환경에 등록해야 하며 웹 배포만으로 실행되지 않는다.
7. 인증 후 공개 AI 댓글 요청과 워커 스케줄 연결이 완료되기 전에는 전체 서비스 QA 완료라고 표시하지 않는다.

## 제공 가능한 검증 범위

현 단계: SSR 화면·읽기 API·DB 접근 필터·서버 AI worker 로직. 실제 운영 DB/인증/스토리지/워커가 설정되면 해당 기능까지 검증을 넓힌다. 모든 기능이 완성된 v1.0 출시 배포와 구분한다.

## 자동 배포 연결 확인

Vercel 프로젝트는 kwiss22-navercoms-projects/fassionmap-v2이며 GitHub commit status의 Vercel 항목과 deployments API로 결과를 확인한다. 성공한 deployment의 environment_url을 사용한다. HTTP 검사에서 Preview 주소는 Vercel SSO 로그인으로 302 이동했다. 보호를 해제하거나 우회하지 않았다.

운영 DB가 준비되지 않아도 `/qa/preview.html`에서 현재 디자인과 화면 이동을 확인할 수 있게 정적 QA 파일을 함께 배포한다. 이 경로는 예시 콘텐츠·화면 내 체험 댓글이며 실제 DB/AI 기능과 구분한다. `/community`는 실제 서버 연동 경로다.
