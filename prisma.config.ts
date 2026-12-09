import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI(마이그레이션 등)는 Supabase session pooler(DIRECT_URL)를 사용한다.
// 앱 런타임은 transaction pooler(DATABASE_URL)를 src/lib/prisma.ts 에서 사용한다.
// `prisma generate` 는 DB 연결이 필요 없으므로, 환경변수가 없는 빌드 환경(Vercel 등)에서도
// 실패하지 않도록 placeholder 를 둔다.
const PLACEHOLDER_URL = "postgresql://placeholder:placeholder@localhost:5432/placeholder";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? PLACEHOLDER_URL,
  },
});
