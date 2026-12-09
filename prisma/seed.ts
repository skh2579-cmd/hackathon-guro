// 초기 데이터 (npm run db:seed) — 여러 번 실행해도 중복 생성하지 않는다.
// 1) 사이트 설정: 사용자에게 확인받은 연락처 (spec §5.7)
// 2) 포트폴리오: 테스트용 샘플 (is_sample = true, 화면에 SAMPLE 표시) — 테이블이 비어 있을 때만
// 3) 관리자 계정: ADMIN_EMAIL / ADMIN_PASSWORD 가 모두 있을 때만 (비밀번호는 코드에 두지 않음)
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { CONTACT } from "../src/constants/contact";
import { PORTFOLIO_ITEMS } from "../src/constants/portfolio";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL 이 필요합니다.");
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }, { schema: process.env.DATABASE_SCHEMA || undefined }),
});

async function seedSettings() {
  const data = {
    phone: CONTACT.phone,
    email: CONTACT.email,
    address: CONTACT.address,
    kakaoChannelUrl: CONTACT.kakaoChannelUrl,
    businessHours: CONTACT.businessHours,
  };
  const existing = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  if (existing) {
    console.log("· 사이트 설정: 이미 있음 (유지)");
    return;
  }
  await prisma.siteSetting.create({ data: { id: 1, ...data } });
  console.log("✓ 사이트 설정 생성");
}

async function seedPortfolio() {
  const count = await prisma.portfolio.count();
  if (count > 0) {
    console.log(`· 포트폴리오: ${count}개 있음 (유지)`);
    return;
  }
  await prisma.portfolio.createMany({
    data: PORTFOLIO_ITEMS.map((item, i) => ({
      title: item.title,
      description: item.description,
      category: item.category,
      imagePath: item.image,
      isVisible: true,
      isSample: item.isSample,
      displayOrder: i,
    })),
  });
  console.log(`✓ 샘플 포트폴리오 ${PORTFOLIO_ITEMS.length}개 생성`);
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("· 관리자 계정: ADMIN_EMAIL / ADMIN_PASSWORD 미설정 — 건너뜀");
    return;
  }
  if (password.length < 12) throw new Error("ADMIN_PASSWORD 는 12자 이상이어야 합니다.");
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "admin") await prisma.user.update({ where: { id: existing.id }, data: { role: "admin" } });
    console.log(`· 관리자 계정: ${email} 이미 있음 (관리자 권한 확인)`);
    return;
  }
  const userId = randomUUID();
  await prisma.user.create({
    data: {
      id: userId,
      email,
      name: process.env.ADMIN_NAME?.trim() || "관리자",
      emailVerified: true,
      role: "admin",
      // Better Auth 이메일/비밀번호 계정 형식
      accounts: { create: { id: randomUUID(), accountId: userId, providerId: "credential", password: await hashPassword(password) } },
    },
  });
  console.log(`✓ 관리자 계정 생성: ${email}`);
}

async function main() {
  await seedSettings();
  await seedPortfolio();
  await seedAdmin();
  console.log("🌱 Seed 완료");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
