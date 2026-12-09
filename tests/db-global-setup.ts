// DB 테스트용 임시 스키마 생성 → 마이그레이션 적용 → (테스트) → 스키마 삭제
// 운영 데이터(public 스키마)에는 접근하지 않는다.
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

export default async function setup() {
  const adminUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!adminUrl || !process.env.DATABASE_URL) {
    console.warn("[db test] DATABASE_URL 미설정 — DB 테스트를 건너뜁니다.");
    process.env.DB_TEST_SKIP = "1";
    return;
  }
  const schema = `test_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  const dir = join(process.cwd(), "prisma", "migrations");
  for (const name of readdirSync(dir).filter((n) => /^\d+_/.test(n)).sort()) {
    const sql = readFileSync(join(dir, name, "migration.sql"), "utf8").replace(/CREATE SCHEMA IF NOT EXISTS "public";/g, "");
    await client.query(sql);
  }
  process.env.DATABASE_SCHEMA = schema;
  console.log(`[db test] 임시 스키마 ${schema} 준비`);

  return async () => {
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await client.end();
    console.log(`[db test] 임시 스키마 ${schema} 삭제`);
  };
}
