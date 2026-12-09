# Hackathon Starter

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (SQLite)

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
  schema.prisma       # 데이터 모델
  seed.ts             # 시드 데이터
  migrations/
prisma.config.ts      # Prisma CLI 설정 (DATABASE_URL, seed 명령)
src/
  app/
    page.tsx          # 예시: Post 목록 + 작성 폼
    actions.ts        # 예시: Server Actions (create/delete)
  lib/prisma.ts       # PrismaClient 싱글턴 (import { prisma } from "@/lib/prisma")
  generated/prisma/   # 생성된 Prisma Client (git 제외)
```

## Postgres 로 전환하려면

1. `npm i @prisma/adapter-pg && npm un @prisma/adapter-better-sqlite3`
2. `schema.prisma` 의 `provider = "postgresql"`, `.env` 의 `DATABASE_URL` 변경
3. `src/lib/prisma.ts`, `prisma/seed.ts` 의 어댑터를 `PrismaPg` 로 교체
4. `prisma/migrations` 삭제 후 `npm run db:migrate`
