// 관리자 계정 관리 (DATABASE_URL 필요 — .env)
//   npm run admin:list                                   관리자 계정 이메일 목록
//   npm run admin:password -- <이메일> <새 비밀번호>      비밀번호 재설정 (계정이 없으면 관리자 계정 생성)
// 비밀번호는 12자 이상. 변경하면 그 계정의 기존 로그인은 모두 해제된다.
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL 이 없습니다. .env 파일을 먼저 만들어 주세요 (docs/operations.md 참고).");
  process.exit(1);
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }, { schema: process.env.DATABASE_SCHEMA || undefined }),
});

async function list() {
  const admins = await prisma.user.findMany({ where: { role: "admin" }, select: { email: true, name: true, createdAt: true }, orderBy: { createdAt: "asc" } });
  if (admins.length === 0) return console.log("관리자 계정이 없습니다. npm run admin:password -- <이메일> <비밀번호> 로 만드세요.");
  console.log(`관리자 계정 ${admins.length}개`);
  for (const a of admins) console.log(`  · ${a.email}  (${a.name}, ${a.createdAt.toISOString().slice(0, 10)} 생성)`);
}

async function setPassword(rawEmail: string | undefined, password: string | undefined) {
  const email = rawEmail?.trim().toLowerCase();
  if (!email || !password) throw new Error("사용법: npm run admin:password -- <이메일> <새 비밀번호>");
  if (password.length < 12) throw new Error("관리자 비밀번호는 12자 이상이어야 합니다.");
  const hash = await hashPassword(password);

  const user = await prisma.user.findUnique({ where: { email }, include: { accounts: { where: { providerId: "credential" } } } });
  if (!user) {
    const userId = randomUUID();
    await prisma.user.create({
      data: {
        id: userId,
        email,
        name: process.env.ADMIN_NAME?.trim() || "관리자",
        emailVerified: true,
        role: "admin",
        accounts: { create: { id: randomUUID(), accountId: userId, providerId: "credential", password: hash } },
      },
    });
    return console.log(`✓ 관리자 계정을 새로 만들었습니다: ${email}`);
  }

  await prisma.$transaction(async (tx) => {
    if (user.accounts[0]) await tx.account.update({ where: { id: user.accounts[0].id }, data: { password: hash } });
    else await tx.account.create({ data: { id: randomUUID(), accountId: user.id, providerId: "credential", userId: user.id, password: hash } });
    if (user.role !== "admin") await tx.user.update({ where: { id: user.id }, data: { role: "admin" } });
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
  console.log(`✓ 비밀번호를 변경했습니다: ${email}${user.role !== "admin" ? " (관리자 권한 부여)" : ""}`);
}

const [command, ...args] = process.argv.slice(2);
(command === "list" ? list() : command === "password" ? setPassword(args[0], args[1]) : Promise.reject(new Error("명령: list | password")))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
