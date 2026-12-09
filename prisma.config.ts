import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // `prisma generate` 는 DB 연결이 필요 없으므로, 환경변수가 없는 빌드 환경(Vercel 등)에서도
    // 실패하지 않도록 기본값을 둡니다. (src/lib/prisma.ts, prisma/seed.ts 와 동일)
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
});
