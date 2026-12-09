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

// PrismaClient 싱글턴 — 생성에 쓴 클래스별로 1개씩 보관한다.
// · Next 는 렌더링 / Server Action / Route Handler 계층마다 생성된 클라이언트 모듈을 따로 불러올 수 있어
//   계층끼리 서로의 연결을 끊지 않도록 클래스별로 분리한다.
// · 개발 중 `prisma generate` 로 클라이언트가 바뀌면 새 클래스로 새 인스턴스를 만든다.
const globalForPrisma = globalThis as unknown as { prismaClients?: Map<unknown, PrismaClient> };

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL 이 설정되지 않았습니다.");
  // Supabase transaction pooler 사용 — 서버리스 환경을 고려해 연결 수를 작게 유지
  const adapter = new PrismaPg({ connectionString, max: 5 }, { schema: process.env.DATABASE_SCHEMA || undefined });
  // 원격 DB(풀러) 지연을 고려해 트랜잭션 시작 대기·실행 시간 여유 확보 (기본 2초/5초)
  return new PrismaClient({ adapter, transactionOptions: { maxWait: 10_000, timeout: 20_000 } });
}

/** PrismaClient (지연 생성). DB 가 설정되지 않았으면 오류. */
export function getDb(): PrismaClient {
  const clients = (globalForPrisma.prismaClients ??= new Map());
  let client = clients.get(PrismaClient);
  if (!client) {
    client = createPrismaClient();
    clients.set(PrismaClient, client);
  }
  return client;
}
