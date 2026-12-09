import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  }),
});

async function main() {
  await prisma.post.deleteMany();
  await prisma.post.createMany({
    data: [
      { title: "해커톤 시작!", content: "Next.js + Prisma 세팅 완료" },
      { title: "두 번째 글", content: "seed 로 생성된 데이터입니다." },
    ],
  });
  console.log("🌱 Seed 완료");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
