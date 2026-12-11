# TOWNART (투앤아트)

**YOUR DESIGN, OUR PRINT.** — DTG 의류 프린팅 홈페이지 + 온라인 견적/주문 관리 시스템

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 · Supabase PostgreSQL · Supabase Storage · Better Auth · Fabric.js

- 개발 명세서: [spec.md](spec.md)
- 진행 현황: PHASE 1 (초기 설정), PHASE 2 (홈페이지 디자인), PHASE 3 (DESIGN STUDIO), PHASE 4 (데이터베이스), PHASE 5 (견적·고객 시스템), PHASE 6 (관리자 시스템), PHASE 7 (통합 테스트) 완료
- 테스트 보고서: [docs/test-report.md](docs/test-report.md)
- 운영 가이드 (데이터 저장 위치, 비용, 복구, 메일·검색 설정): [docs/operations.md](docs/operations.md)
- 테스트용 샘플 이미지: `public/images/sample/` (실제 작업물 아님, 화면에 SAMPLE 표시). 실제 사진이 준비되면 교체

## 시작하기

```bash
npm install                 # 설치 (postinstall 에서 prisma generate 자동 실행)
cp .env.example .env        # 처음 한 번 — Supabase 연결 정보 등 입력
npm run db:deploy           # 마이그레이션 적용
npm run db:seed             # 초기 데이터 (사이트 설정, 샘플 포트폴리오, 관리자 계정*)
npm run storage:setup       # Supabase Storage 버킷 생성 — 비공개(고객 파일) + 공개(포트폴리오) (SUPABASE_SERVICE_ROLE_KEY 필요, 최초 1회)
npm run dev                 # http://localhost:3000
```

\* 관리자 계정은 `.env` 에 `ADMIN_EMAIL`, `ADMIN_PASSWORD`(12자 이상) 를 넣었을 때만 생성됩니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | Prisma Client 생성 + 프로덕션 빌드 |
| `npm test` | 단위 테스트 + DB 연동 테스트 (DB 테스트는 임시 스키마 `test_*` 를 만들어 실행 후 삭제 — 운영 데이터 무관) |
| `npm run test:e2e` | E2E 브라우저 테스트 (Playwright + Edge). 임시 스키마·로컬 저장소·별도 빌드 서버(포트 3100)에서 실행 — 운영 데이터 무관. `-- --no-build` 로 빌드 재사용 |
| `npm run test:security` | RLS 접근 차단 · 브라우저 코드 비밀값 점검 |
| `npm run storage:check` | 실제 Supabase Storage 업로드·서명 URL·접근 차단 점검 |
| `npm run test:smoke` | 배포 사이트(hackathon-guro-alpha.vercel.app) 읽기 전용 점검 |
| `npm run db:migrate:create` | 스키마 변경 후 새 마이그레이션 SQL 생성 (적용은 안 함) |
| `npm run db:deploy` | 마이그레이션 적용 (`prisma migrate deploy`) |
| `npm run db:status` | 마이그레이션 적용 상태 확인 |
| `npm run db:generate` | Prisma Client 재생성 |
| `npm run db:seed` | `prisma/seed.ts` 실행 (여러 번 실행해도 중복 생성 안 함) |
| `npm run db:studio` | Prisma Studio (DB GUI) |
| `npm run admin:list` | 관리자 계정 이메일 목록 |
| `npm run admin:password -- <이메일> <비밀번호>` | 관리자 비밀번호 재설정 (없으면 생성) |
| `npm run storage:setup` | Supabase Storage 버킷 생성 — `townart-private`(비공개), `townart-public`(공개) (최초 1회) |

### 데이터베이스 변경 절차 (spec §18)

1. `prisma/schema.prisma` 수정
2. `npm run db:migrate:create` → `prisma/migrations/<날짜>_<이름>/migration.sql` 생성 · 검토
   - **새 테이블에는 반드시 `ALTER TABLE "<table>" ENABLE ROW LEVEL SECURITY;` 를 추가** (아래 보안 참고)
3. `npm test` (임시 스키마에서 마이그레이션 + 테스트) → `npm run db:deploy`

## 구조

```
prisma/
  schema.prisma         # 데이터 모델 (spec §10, 테이블·컬럼은 snake_case 로 매핑)
  migrations/           # 마이그레이션 SQL (RLS 활성화 포함)
  seed.ts               # 초기 데이터
prisma.config.ts        # Prisma CLI 설정 (DIRECT_URL 사용)
tests/db-global-setup.ts  # DB 테스트용 임시 스키마 생성/삭제
tests/e2e/              # Playwright E2E (public, customer, studio, quote, admin, access, prod-smoke)
scripts/                # e2e.mjs(E2E 실행기), security-check.mjs, storage-check.mjs, setup-storage.mjs
docs/test-report.md     # 통합 테스트 보고서
src/
  app/
    actions/            # Server Actions — quote, inquiry, profile, uploads, designs, admin (모두 서버에서 로그인·관리자 확인 후 services 호출)
    api/auth/[...all]/  # Better Auth (가입·로그인·로그아웃·세션)
    api/storage/        # 로컬 저장소(개발 전용) 업로드·다운로드·공개 파일 — Supabase 사용 시 404
    layout.tsx          # 루트 레이아웃 (폰트, metadata)
    globals.css         # TOWNART 디자인 토큰 (spec §4.2)
    (public)/           # 고객용 페이지 — Header/Footer 공통 레이아웃
      page.tsx          # HOME
      printing/ service/ portfolio/ process/ design-studio/ quote/ contact/
    (auth)/             # login, signup, forgot-password
    mypage/             # 고객 마이페이지 — 요약, profile, quotes, orders, designs, inquiries (서버에서 로그인 확인)
    admin/
      login/            # 관리자 로그인 (사이드바 없음)
      (panel)/          # 관리자 화면 — layout 에서 서버가 관리자 확인 후 표시
        page.tsx        # 대시보드
        customers/ inquiries/ quotes/ orders/ designs/   # 목록 + [id] 상세
        portfolio/ settings/
  components/
    layout/             # Header, DesktopNav, MobileNav, Footer
    common/             # Container, ComingSoon, PageHero, SectionHeading, LinkButton, SampleBadge
    design-studio/      # DesignStudio(편집기 화면), SavedDesigns, PreviewModal, PrintNotice
    auth/               # LoginForm, SignupForm
    mypage/             # MypageNav, ProfileForm, 목록 UI
    quote/              # QuoteForm(견적), InquiryForm(문의)
    common/form.tsx     # 공통 폼 요소, 개인정보 동의, 봇 차단 입력
    admin/              # AdminNav, ui(표·필터·페이지 이동), forms(견적·주문·문의·고객·설정), PortfolioManager
    home/ printing/ portfolio/
  constants/            # site(메뉴), company(서비스·공정·DTG), contact, portfolio, statuses(상태 한글명), design-studio
  lib/
    prisma.ts           # getDb() — PrismaClient (Supabase transaction pooler), isDatabaseConfigured()
    auth/
      actor.ts          # Actor(로그인 사용자/비회원), requireUser / requireAdmin / ownerFilter
      server.ts         # Better Auth 설정, getCurrentActor()
    storage/            # 파일 저장소 — Supabase Storage(키 있을 때) / 로컬 디스크(개발), 서명된 URL
    upload/client.ts    # 브라우저 → 저장소 직접 업로드 + 서버 검증
    auth/guard.ts       # requireLogin (마이페이지)
    actions/result.ts   # Server Action 공통 오류 처리
    design-studio/      # engine(Fabric 래퍼), geometry(인쇄 영역), serialize(디자인 JSON)
    validations/        # image-upload, upload-policy(용도별 허용 형식·실제 바이트 검증), common(서버 입력 검증)
  services/             # DB 접근 계층 — 모든 조회·변경은 여기서 권한 검사
    cached.ts           # 공개 페이지용 캐시 조회 (getSiteSettings, getPublicPortfolio)
    settings.ts portfolio.ts customers.ts quotes.ts orders.ts designs.ts inquiries.ts sequences.ts profile.ts
    assets.ts           # 업로드 주소 발급·업로드 검증·파일 연결(소유자 확인)·연결 안 된 파일 정리
    dashboard.ts        # 관리자 대시보드 통계
    activity.ts         # 관리자 작업 이력
    design-storage.ts   # DESIGN STUDIO 브라우저 저장소 (비로그인 사용자)
  types/design.ts       # 디자인 JSON 타입
  generated/prisma/     # 생성된 Prisma Client (git 제외)
public/
  mockups/              # 티셔츠 목업 SVG
  images/ logos/ icons/
```

## 보안 (spec §11)

- **RLS**: 모든 테이블에 RLS 를 켜고 정책을 두지 않습니다 → Supabase Data API(anon/authenticated 키)로는 어떤 데이터도 읽거나 쓸 수 없습니다. 앱은 서버에서 Prisma(테이블 소유자)로만 접근합니다.
- **고객별 권한**: `src/services/` 의 모든 함수가 `Actor` 를 받아 검사합니다. 고객은 본인 데이터만, 관리자는 전체, 비회원은 견적·문의 접수와 공개 포트폴리오만. 다른 고객의 데이터는 "없음"으로 응답해 존재 여부도 알리지 않습니다. (`src/services/access.db.test.ts` 로 검증)
- **관리자 권한**: `profiles.role` 은 서버에서만 변경 (Better Auth `input: false`).
- **번호 발급**: 디자인 `TA-000001`, 견적 `TQ-000001`, 주문 `TO-000001` — 트랜잭션 내 순차 발급.
- **파일**: 비공개 버킷 + 만료 시간이 있는 서명된 URL. 브라우저가 저장소로 직접 올린 뒤(서버 요청 크기 제한 회피) **서버가 실제 파일 앞부분 바이트로 형식을 다시 검증**하고, 맞지 않으면 삭제합니다. 저장소 키에는 원본 파일명을 쓰지 않습니다. 디자인·견적에는 본인이 올린 파일만 연결할 수 있습니다.
- **로그인**: Better Auth (비밀번호 해시 저장, 로그인 시도 제한). 로그인 상태 유지 30일. 마이페이지는 서버에서 로그인 확인 후 본인 데이터만 조회.
- **봇 차단**: 비회원 양식(견적·문의)에 숨은 입력란(허니팟).
- **관리자**: `/admin` 전체가 서버에서 관리자 확인 후 표시되고, 모든 관리자 서비스 함수가 다시 검사합니다. 관리자 작업(견적 금액·상태, 주문 전환·상태, 문의 처리, 고객 수정·연결, 디자인 승인, 포트폴리오, 설정)은 `admin_activity_logs` 에 기록됩니다. 업무 기록(견적·주문·고객)은 삭제하지 않고 상태(거절·취소)로 관리합니다.
- **환경변수**: 비밀값은 `.env` (git 제외). 목록은 `.env.example`.

## 배포 (Vercel)

Vercel 프로젝트 → Settings → Environment Variables 에 등록 (값은 로컬 `.env` 와 같게, `BETTER_AUTH_URL` 만 실제 사이트 주소):

| 변수 | 설명 |
| --- | --- |
| `DATABASE_URL`, `DIRECT_URL` | Supabase DB 연결 |
| `BETTER_AUTH_SECRET` | 로그인 암호화 키 (로컬과 같은 값 또는 새 랜덤 값) |
| `BETTER_AUTH_URL` | 실제 사이트 주소 (예: `https://townart.vercel.app`) |
| `SUPABASE_URL`, `SUPABASE_STORAGE_BUCKET`, `SUPABASE_PUBLIC_BUCKET` | Supabase 프로젝트 주소, 비공개 버킷(`townart-private`), 공개 버킷(`townart-public`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 대시보드 → Project Settings → API Keys → **secret 키(`sb_secret_…`)**. 브라우저에 노출 금지 |

- `DATABASE_URL` 이 없으면 DB 를 사용하지 않고, 연락처·포트폴리오는 `src/constants` 의 값으로 대체 표시됩니다.
- `SUPABASE_SERVICE_ROLE_KEY` 가 없거나 형식이 틀리면 파일 업로드를 숨기고(견적: 이메일·카카오톡 안내), DESIGN STUDIO 는 브라우저 저장으로 동작합니다.
- 환경변수를 바꾼 뒤에는 Vercel 에서 **Redeploy** 해야 반영됩니다.

## 운영 정보 변경

### 관리자 계정

- 관리자 화면: `/admin` (로그인: `/admin/login`)
- 관리자 권한은 화면에서 줄 수 없습니다 (spec §10.1). `.env` 에 `ADMIN_EMAIL`, `ADMIN_PASSWORD`(12자 이상)를 넣고 `npm run db:seed` 를 실행하면 해당 계정이 관리자로 생성(또는 승격)됩니다.

### 연락처 · 카카오톡 · 운영시간

관리자 화면 **SETTINGS** 에서 수정하면 홈페이지에 바로 반영됩니다.

### 카카오톡 채널 주소 변경

현재 `https://pf.kakao.com/_townart` 는 **임의로 넣어 둔 값(placeholder)** 입니다. 실제 채널 주소(`https://pf.kakao.com/_xxxxx`)로 바꿔 주세요.

1. **DB 값 (실제 사이트에 표시되는 값)** — 둘 중 하나로 `site_settings` 테이블의 `kakao_channel_url` 수정
   - Supabase 대시보드 → Table Editor → `site_settings` → `kakao_channel_url`
   - 또는 로컬에서 `npm run db:studio` → SiteSetting → kakaoChannelUrl
2. **대체 값** — `src/constants/contact.ts` 의 `kakaoChannelUrl` (DB 미설정 환경 + seed 초기값)
3. **관리자 화면 SETTINGS (권장)** — 저장 즉시 반영
- DB 를 직접(1번) 바꾼 경우에는 공개 페이지 캐시 때문에 최대 1시간 후(또는 재배포 후) 반영됩니다. 값을 비우면 카카오톡 버튼이 숨겨집니다.
- 운영시간(`business_hours`)도 같은 방법으로 넣으면 CONTACT 페이지에 표시됩니다.

## spec.md 와 다른 점

| 항목 | spec | 실제 | 이유 |
| --- | --- | --- | --- |
| DB 접근 | Supabase 클라이언트 | Prisma 7 (`@prisma/adapter-pg`) 로 Supabase PostgreSQL 접근 | 기존 Prisma 세팅 유지 + 기존 Supabase DB 사용 (사용자 결정) |
| `supabase/`, `src/lib/supabase/` | 있음 | 없음 | 마이그레이션은 `prisma/migrations`, DB 접근은 `src/lib/prisma.ts` |
| 인증 | Supabase Auth | Better Auth (무료 오픈소스) | Prisma 와 같은 DB 사용. 사용자 테이블을 `profiles` 로 매핑 (spec §10.1) |
| RLS | 고객별 RLS 정책 | RLS 활성화(정책 없음 = API 차단) + 서버 측 권한 검사 | Prisma 는 서버에서 접속하므로 고객별 검사는 `src/services` 에서 수행 |
| 파일 저장 | Supabase Storage | Supabase Storage (REST, service 키) / 로컬 디스크(개발, 키 없을 때) | spec 과 동일한 비공개 버킷 + 서명된 URL |
| 추가 컬럼 | — | `quote_requests.admin_memo`, `quote_requests.privacy_consent_at`, `orders.admin_memo`, `portfolio.is_sample`, `designs.design_number`, `designs.canvas_version`, `number_sequences` 테이블 | §7.5 상담 메모, §11.5 동의 기록, §9.5 관리자 메모, §5.5 샘플 구분, §6.8 디자인 번호 |
| 빈 폴더 | — | `.gitkeep` 포함 | git 은 빈 폴더를 추적하지 않음 |
| DTF 인쇄 | 소개 섹션 있음 | 제외 | DTG 단일 운영 (사용자 확인) |
| 일일 생산량 | §1.4 300~500장 | 흰색 약 1,000장 · 유색 약 500장 | §1.2 기준으로 통일 (사용자 확인) |
| 디자인 JSON (§6.8) | 면마다 이미지 1개 | 면마다 `images` 배열 (여러 장) | 사용자 결정. x/y 는 이미지 중심점, width/height 는 회전 전 크기 (캔버스 기준 0~1) |
| DESIGN STUDIO 저장 | 서버 | 로그인: 내 계정(서버) / 비로그인: 브라우저 IndexedDB | 서버 저장은 회원 전용 |
| 비밀번호 재설정 (§8.1) | 이메일 재설정 | `/forgot-password` 에서 관리자 연락처 안내 | 메일 발송 서비스 미정 (보류 결정) |
| 이메일 알림 (§12) | 신규 견적·문의 알림 | 미구현 | 메일 발송 서비스 미정 (보류 결정) — 관리자 대시보드(PHASE 6)에서 확인 |
| 개인정보 보유 기간 | — | 견적·문의 수집일로부터 1년, 회원 정보 탈퇴 시까지 | 사용자 결정 (`src/constants/privacy.ts`) — 최종 문구는 법률 검토 권장 |
| 견적 첨부 형식 | 디자인 파일 | PNG·JPG·WebP·PDF·AI·EPS·PSD, 파일당 15MB, 최대 5개 | spec §6.5 용량 기준 적용 |
| 추가 경로 | §13 | `/forgot-password` | §8.1 비밀번호 재설정 안내 |
| 관리자 폴더 구조 | `admin/customers` 등 | `admin/(panel)/customers` 등 (URL 동일) | 로그인 화면만 사이드바·관리자 확인에서 제외하기 위한 route group |
| 관리자 작업 이력 (§2.2) | 테이블 미정의 | `admin_activity_logs` 추가 | 사용자 승인 |
| 문의 처리 담당자 (§9.7) | 컬럼 미정의 | `inquiries.assigned_to` 추가 — 처리한 관리자 자동 기록 | 사용자 승인 |
| 매출·주문 통계 | 1차 대시보드 / 2차 상세 통계 | 대시보드 숫자(이번 달·전체, 취소 제외, 주문 확정일 기준) | 기간별 그래프는 2차 (사용자 승인) |
| 포트폴리오 이미지 | Supabase Storage | 공개 버킷 `townart-public` | 공개 콘텐츠 — 비공개 버킷의 서명 URL 만료와 공개 페이지 캐시가 맞지 않음 (사용자 승인) |
| 업무 기록 삭제 | 미정 | 견적·주문·고객 삭제 기능 없음 (상태로 관리), 포트폴리오만 삭제 | 기록 보존 |
| 테스트 도구 | — | vitest 4 | vitest 5 는 `@types/node` 22 이상 필요 — 기존 `@types/node` 20 유지 |
| 디자인 톤 (§4) | Premium · Minimal · Clean | 같은 방향에 부드러운 톤 추가: 영문 제목 세리프(Young Serif), 아치·원형 이미지, 알약형 버튼, 둥근 입력칸·패널, 검은 면적 축소 (컬러는 spec §4.2 그대로) | 사용자 요청 (참고 사이트 분위기) |
| 모바일 메뉴 기준 | — | 1024px(`lg`) 미만 | 메뉴 8개 + CTA 가 768px 폭에서는 한 줄에 다 들어가지 않음 |
