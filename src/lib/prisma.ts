import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * DB 연결 여부. DATABASE_URL 이 없는 환경(예: 환경변수를 아직 등록하지 않은 Vercel)에서는
 * 공개 페이지가 상수 값으로 대체 표시된다 (src/services/settings.ts, portfolio.ts).
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

// 개발 중 HMR 로 PrismaClient 가 여러 번 생성되는 것을 막기 위한 싱글턴
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL 이 설정되지 않았습니다.");
  // Supabase transaction pooler 사용 — 서버리스 환경을 고려해 연결 수를 작게 유지
  const adapter = new PrismaPg({ connectionString, max: 5 }, { schema: process.env.DATABASE_SCHEMA || undefined });
  return new PrismaClient({ adapter });
}

/** PrismaClient (지연 생성). DB 가 설정되지 않았으면 오류. */
export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createPrismaClient();
  return globalForPrisma.prisma;
}
