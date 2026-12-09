# TOWNART (투앤아트)

**YOUR DESIGN, OUR PRINT.** — DTG 의류 프린팅 홈페이지 + 온라인 견적/주문 관리 시스템

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (SQLite)

- 개발 명세서: [spec.md](spec.md)
- 진행 현황: PHASE 1 (초기 설정), PHASE 2 (홈페이지 디자인), PHASE 3 (DESIGN STUDIO) 완료
- 테스트용 샘플 이미지: `public/images/sample/` (실제 작업물 아님, 화면에 SAMPLE 표시). 실제 사진이 준비되면 교체

## 시작하기

```bash
npm install                 # 설치 (postinstall 에서 prisma generate 자동 실행)
cp .env.example .env        # 처음 한 번
npm run db:migrate          # DB 생성 + 마이그레이션 적용
npm run db:seed             # (선택) 예시 데이터
npm run dev                 # http://localhost:3000
```

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | Prisma Client 생성 + 프로덕션 빌드 |
| `npm test` | 단위 테스트 (vitest — 좌표 변환, 인쇄 영역, 업로드 검증) |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성/적용 (`prisma migrate dev`) |
| `npm run db:push` | 마이그레이션 없이 스키마를 DB에 바로 반영 (빠른 프로토타이핑) |
| `npm run db:generate` | Prisma Client 재생성 |
| `npm run db:seed` | `prisma/seed.ts` 실행 |
| `npm run db:studio` | Prisma Studio (DB GUI) |
| `npm run db:reset` | DB 초기화 후 마이그레이션 + seed 재실행 |

> Prisma 7 에서는 `migrate dev` 후 Client 가 자동 생성되지 않으므로, 스키마 변경 후 `npm run db:generate` 를 실행하세요.

## 구조

```
prisma/
  schema.prisma         # 데이터 모델
  seed.ts               # 시드 데이터
prisma.config.ts        # Prisma CLI 설정 (DATABASE_URL, seed 명령)
src/
  app/
    layout.tsx          # 루트 레이아웃 (폰트, metadata)
    globals.css         # TOWNART 디자인 토큰 (spec §4.2)
    (public)/           # 고객용 페이지 — Header/Footer 공통 레이아웃
      page.tsx          # HOME
      printing/ service/ portfolio/ process/ design-studio/ quote/ contact/
    (auth)/             # login, signup (PHASE 5)
    mypage/             # 고객 마이페이지 (PHASE 5)
    admin/              # 관리자 (PHASE 6)
    api/
    actions.ts          # Prisma 예시 Server Actions (현재 미사용)
  components/
    layout/             # Header, DesktopNav, MobileNav, Footer
    common/             # Container, ComingSoon, PageHero, SectionHeading, LinkButton, SampleBadge
    design-studio/      # DesignStudio(편집기 화면), SavedDesigns, PreviewModal, PrintNotice
    home/ printing/ portfolio/ quote/ admin/
  constants/            # site(메뉴), company(서비스·공정·DTG), contact(연락처), portfolio(샘플 데이터)
  lib/
    prisma.ts           # PrismaClient 싱글턴 (import { prisma } from "@/lib/prisma")
    design-studio/      # engine(Fabric 래퍼), geometry(인쇄 영역), serialize(디자인 JSON)
    validations/        # image-upload (확장자·실제 형식·크기 검증)
    auth/ utils/
  services/design-storage.ts  # 디자인 저장소 (PHASE 3: 브라우저 IndexedDB → PHASE 4 에서 DB 로 교체)
  types/design.ts       # 디자인 JSON 타입
  hooks/
  generated/prisma/     # 생성된 Prisma Client (git 제외)
public/
  mockups/              # 티셔츠 목업 SVG (basic_tshirt-{front|back}-{white|black}.svg)
  images/ logos/ icons/
```

### spec.md 와 다른 점

| 항목 | spec | 실제 | 이유 |
| --- | --- | --- | --- |
| 데이터베이스 | Supabase PostgreSQL | Prisma 7 + SQLite | 이미 세팅된 환경을 유지하기로 결정. 마이그레이션은 `prisma/migrations` 로 관리 |
| `supabase/`, `src/lib/supabase/` | 있음 | 없음 | 위와 같은 이유. DB 접근은 `src/lib/prisma.ts` |
| 인증 / 파일 저장 / RLS | Supabase Auth·Storage·RLS | 미정 | PHASE 4~5 시작 전에 대체 방식 결정 |
| 빈 폴더 | — | `.gitkeep` 포함 | git 은 빈 폴더를 추적하지 않음 |
| DTF 인쇄 | 소개 섹션 있음 | 제외 | DTG 단일 운영 (사용자 확인) |
| 일일 생산량 | §1.4 300~500장 | 흰색 약 1,000장 · 유색 약 500장 | §1.2 기준으로 통일 (사용자 확인) |
| 디자인 JSON (§6.8) | 면마다 이미지 1개 | 면마다 `images` 배열 (여러 장) | 사용자 결정. x/y 는 이미지 중심점, width/height 는 회전 전 크기 (캔버스 기준 0~1) |
| 디자인 저장 (PHASE 3) | Supabase | 브라우저 IndexedDB | DB 는 PHASE 4. 같은 브라우저에서만 불러올 수 있음. 디자인 번호 `TA-000001` 은 PHASE 4 에서 발급 |
| 테스트 도구 | — | vitest 4 | vitest 5 는 `@types/node` 22 이상 필요 — 기존 `@types/node` 20 유지 |
| 모바일 메뉴 기준 | — | 1024px(`lg`) 미만 | 메뉴 8개 + CTA 가 768px 폭에서는 한 줄에 다 들어가지 않음 |

> ⚠️ Vercel 배포 환경에서는 SQLite 파일을 계속 유지하거나 쓸 수 없습니다. 운영 배포(PHASE 8) 전에 호스팅 DB(예: Turso/libSQL)로 옮겨야 합니다.

## Postgres 로 전환하려면

1. `npm i @prisma/adapter-pg && npm un @prisma/adapter-better-sqlite3`
2. `schema.prisma` 의 `provider = "postgresql"`, `.env` 의 `DATABASE_URL` 변경
3. `src/lib/prisma.ts`, `prisma/seed.ts` 의 어댑터를 `PrismaPg` 로 교체
4. `prisma/migrations` 삭제 후 `npm run db:migrate`
