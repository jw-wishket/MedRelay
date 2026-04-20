# MedRelay

상급종합병원 ↔ 협력병원 간 환자 회송 요청을 웹에서 클릭 몇 번으로 처리할 수 있는 멀티테넌트 SaaS 플랫폼 (MVP Phase 0).

**핵심 가치**: "전화 1통을 줄인다" — 요청 등록 → 협력병원 동시 알림 → 선착순 수용 → 완료 처리까지 단일 흐름.

---

## 스택

- **프론트엔드**: Next.js 14 (App Router) · TypeScript · Tailwind CSS
- **백엔드**: Supabase (Postgres · Auth · Realtime · RLS)
- **배포**: Vercel (프론트) + Supabase (백엔드, 한국 리전)

## 주요 기능

- Magic Link 기반 로그인 (비밀번호 관리 불필요)
- 병원·역할 기반 멀티테넌시 (RLS로 격리 보장)
- 회송 요청 등록 (환자 최소 8필드, 식별정보 저장 금지)
- 지역 기반 협력병원 자동 매칭
- 수용/거절 선착순 처리 (행 잠금으로 동시성 제어)
- 실시간 알림 벨 (현재 5초 polling, 프로덕션에서 Supabase Realtime 활성)
- 병상 수 수동 업데이트 (최근 갱신 시각 표시)
- 감사 로그 (본 병원 액션 조회)

---

## 로컬 개발 세팅

### 전제 조건
- Node.js 22+ · pnpm 10+
- Docker Desktop (로컬 Supabase 스택용)

### 세팅
```bash
pnpm install
cp .env.example .env.local

# 로컬 Supabase 스택 기동 (첫 실행은 이미지 다운로드로 5~10분)
# Windows에서는 studio/realtime이 컨테이너 버그로 제외됨. 필요 시 --exclude에서 제거.
pnpm exec supabase start --exclude studio,imgproxy,edge-runtime,logflare,vector,realtime

# 마이그레이션 + 시드 적용은 start 시 자동 수행.
# 재적용이 필요하면:
pnpm db:reset

pnpm dev   # http://localhost:3000
```

### 환경변수 (.env.local)
`pnpm exec supabase status -o env` 출력에서 `ANON_KEY`, `SERVICE_ROLE_KEY`, `API_URL`을 복사해 넣으세요. `.env.example` 참고.

---

## 테스트 계정 (시드 데이터)

모두 Magic Link 로그인. 비밀번호(`medrelay123`)도 있지만 UI는 Magic Link만 노출.

| 이메일 | 역할 | 소속 병원 | 지역 |
|---|---|---|---|
| `req@upper.test`       | requester (요청자) | 서울상급종합병원 | 서울 |
| `acc@gangnam.test`     | acceptor (수용자)  | 강남재활요양병원 | 서울 |
| `acc@eunpyeong.test`   | acceptor           | 은평협력병원     | 서울 |
| `acc@suwon.test`       | acceptor           | 수원재활병원     | 경기남부 |
| `acc@seongnam.test`    | acceptor           | 성남요양병원     | 경기남부 |
| `acc@incheon.test`     | acceptor           | 인천연계병원     | 인천 |

로컬 Magic Link 수신: **Mailpit** http://127.0.0.1:54324

---

## 데모 시나리오 (3분)

1. 브라우저 A에서 `req@upper.test`로 로그인 → `/dashboard`
2. [+ 새 요청] → 8필드 입력 (예: 80대 남, 폐렴 회복기, 경기남부) → 등록
3. 브라우저 B (시크릿 창)에서 `acc@suwon.test`로 로그인 → `/inbox` — 요청이 "신규" 뱃지로 도착
4. [수용] + 메모 "205호 가능" 클릭
5. 브라우저 A의 `/dashboard`에서 "수용됨" 상태 확인 (최대 5초 내 반영, 알림 벨에도 미읽음 뱃지)
6. 요청 상세에서 [완료 처리] → "완료"
7. `/audit`에서 전체 액션 기록 확인

---

## 검증

```bash
pnpm typecheck          # TypeScript 전체 검증
pnpm build              # 프로덕션 빌드

# RLS 정책 테스트 (5개 케이스)
docker exec -i supabase_db_medrelay psql -U postgres -d postgres \
  < supabase/tests/rls_isolation.sql
# 모든 assertion 결과가 't'이어야 함
```

---

## 범위 외 (Phase 1 이후)

- 이메일/카카오 알림톡/SMS
- 웹 푸시 (Service Worker + VAPID)
- EMR 연동
- 파일·이미지 첨부
- 병원 관리자 콘솔 (사용자 초대, 파트너십 관리) — 초기엔 DB 직접 관리
- 리포팅 대시보드

## 보안 메모

- 환자 식별정보(이름·주민번호·차트번호) **저장 금지** — 스키마에 컬럼 자체 없음
- 모든 도메인 테이블에 RLS 활성화, `hospital_id` / `app_role` JWT 클레임 기반 격리
- 감사 로그: 요청 열람·수용·거절·완료·취소 액션 전체 기록
- Supabase Auth `custom_access_token_hook`으로 JWT에 `hospital_id`, `app_role` 주입 (`SECURITY DEFINER`)
