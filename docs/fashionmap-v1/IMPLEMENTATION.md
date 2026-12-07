# v1.0 기반 통합 현황 — 2026-12-07

## 이번에 구현한 범위

기존 Next.js 앱 내부 `/community`에 SSR 기반 피드·브랜드 목록/상세·게시물/댓글 열람을 추가했다. 이전 `/`, 쇼핑 검색과 Worker 실험판은 보존한다. 새 경로는 기존 온보딩 강제 이동과 모바일 전용 전역 셸을 사용하지 않는다.

서버 전용 PostgreSQL 저장소, schema migration, 커서 페이지네이션, 공개/검토 통과/미삭제 필터, 공개 댓글 필터, 데이터베이스 미연결 503과 잘못된 ID 404를 구현했다. 읽기 API는 웹·안드로이드가 공유할 수 있다. 임의 회원 헤더를 인증으로 신뢰하지 않는다. 인증 연결 전 쓰기 API는 503으로 차단한다.

## 실행

1. `npm ci` (Node는 설치된 Next.js의 지원 버전을 따를 것).
2. PostgreSQL을 준비하고 서버 비밀 설정에 `COMMUNITY_DATABASE_URL`을 등록한다. 실제 값·접속 URL을 소스·브라우저·로그에 넣지 않는다.
3. DB 소유자가 백업·권한·TLS 설정을 확인한 환경에서 `node scripts/migrate-community.mjs`를 실행한다. 스키마는 데모 소식·사진·댓글·이용자를 주입하지 않는다.
4. `npm run dev` 후 `/community`. DB가 없으면 연결 준비 화면이 정상 결과다. DB가 비어 있으면 빈 화면을 제공한다.
5. 타입: `npx tsc --noEmit`. 기반 검사: `node --conditions=react-server --import tsx scripts/test-community-foundation.ts`. 빌드: `npm run build`.

## API

- `GET /api/community/brands`
- `GET /api/community/posts?cursor=<opaque>&brand=<id>`: 최대 20개 + nextCursor.
- `GET /api/community/posts/:id`: 공개 게시물과 공개 댓글 최대 100개. 댓글 페이지네이션은 후속 작업.
- `POST /api/community/posts`: 인증 미설정으로 503. 공개 작성 미제공.

브랜드·게시물은 실제 DB에서 읽는다. 미연결 시 성공 응답이나 프리뷰 데이터로 대체하지 않는다. DB 풀은 프로세스당 최대 5개 연결이며 다중 인스턴스는 별도 풀링·용량 산정이 필요하다.

## 아직 완료하지 않은 부분

실제 운영 PostgreSQL 연결·migration 실행·트랜잭션 통합 테스트, 계정 인증/세션/권한 기반 쓰기, 이미지 업로드·저장소, 서버 저장/팔로우, 공개 댓글 작성, 제품·인물 페이지, 신고·관리자·알림, 영속 AI 작업과 소식 수집·자동 발행, Android 앱, 웹 배포와 브라우저 QA는 미완료다. schema의 author_id는 인증 통합 전 임시 텍스트 키이며 실제 계정 FK/삭제 정책은 다음 마이그레이션에서 연결해야 한다. SSL 인증서 검증을 무력화하지 않는다.

실제 DB를 임의 생성하거나 API 비밀값을 옮기지 않았다. 이 변경은 운영 가능한 v1.0 전체가 아니라 기존 앱에 통합한 서버 기반의 첫 단계다.
