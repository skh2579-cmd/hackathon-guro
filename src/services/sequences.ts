import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { NUMBER_PREFIX, type NumberKind } from "@/constants/statuses";

export function formatNumber(kind: NumberKind, value: number): string {
  return `${NUMBER_PREFIX[kind]}-${String(value).padStart(6, "0")}`;
}

/**
 * 순차 번호 발급 (TA-000001 …). 반드시 트랜잭션 안에서 호출한다.
 * upsert + increment 는 행 잠금으로 직렬화되어 동시 요청에도 번호가 겹치지 않는다.
 */
export async function nextNumber(tx: Prisma.TransactionClient, kind: NumberKind): Promise<string> {
  const row = await tx.numberSequence.upsert({
    where: { key: kind },
    create: { key: kind, lastValue: 1 },
    update: { lastValue: { increment: 1 } },
  });
  return formatNumber(kind, row.lastValue);
}
