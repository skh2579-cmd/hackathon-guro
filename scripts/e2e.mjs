// E2E 테스트 실행기: npm run test:e2e [-- --project=desktop] [-- --no-build]
// 운영 데이터와 완전히 분리된 환경에서 실행한다.
//  1) Supabase DB 에 임시 스키마(test_e2e_*) 생성 + 마이그레이션 + seed(설정·샘플 포트폴리오·테스트 관리자)
//  2) 별도 폴더(.next-e2e)로 빌드 → 포트 3100 에서 실행 (파일 저장소는 로컬 .storage-e2e)
//  3) Playwright 실행 → 빌드된 브라우저 코드 비밀값 검사
//  4) 서버 종료, 임시 스키마 삭제, .storage-e2e 삭제
import "dotenv/config";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const args = process.argv.slice(2);
const noBuild = args.includes("--no-build");
const pwArgs = args.filter((a) => a !== "--no-build");
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
const DIST = ".next-e2e";
const STORAGE = ".storage-e2e";
const ADMIN = { email: "e2e-admin@test.local", password: "e2e-admin-pass-1234", name: "E2E관리자" };

if (!process.env.DATABASE_URL || !process.env.DIRECT_URL) throw new Error("DATABASE_URL / DIRECT_URL 이 필요합니다.");
const schema = `test_e2e_${Date.now().toString(36)}`;
const env = {
  ...process.env,
  DATABASE_SCHEMA: schema,
  STORAGE_DRIVER: "local",
  LOCAL_STORAGE_DIR: STORAGE,
  NEXT_DIST_DIR: DIST,
  BETTER_AUTH_URL: BASE_URL,
  ADMIN_EMAIL: ADMIN.email,
  ADMIN_PASSWORD: ADMIN.password,
  ADMIN_NAME: ADMIN.name,
  NEXT_TELEMETRY_DISABLED: "1",
  E2E_RELAXED_RATE_LIMIT: "1",
  // 테스트가 실제 메일(관리자 알림, 견적·입금 안내)을 보내지 않도록 메일 기능 끄기
  RESEND_API_KEY: "",
  MAIL_FROM: "",
};
const run = (cmd, cmdArgs, extra = {}) => {
  const r = spawnSync(cmd, cmdArgs, { stdio: "inherit", env: { ...env, ...extra }, shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error(`${cmd} ${cmdArgs.join(" ")} 실패 (exit ${r.status})`);
};

const admin = new pg.Client({ connectionString: process.env.DIRECT_URL });
let server;
let exitCode = 1;
try {
  // 1) 임시 스키마
  await admin.connect();
  await admin.query(`CREATE SCHEMA "${schema}"`);
  await admin.query(`SET search_path TO "${schema}"`);
  const dir = join("prisma", "migrations");
  for (const name of readdirSync(dir).filter((n) => /^\d+_/.test(n)).sort()) {
    await admin.query(readFileSync(join(dir, name, "migration.sql"), "utf8").replace(/CREATE SCHEMA IF NOT EXISTS "public";/g, ""));
  }
  console.log(`\n[e2e] 임시 스키마 ${schema} 준비`);
  run("npx", ["tsx", "prisma/seed.ts"]);

  // 2) 빌드 + 실행
  if (!noBuild || !existsSync(join(DIST, "BUILD_ID"))) run("npx", ["next", "build"]);
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env: { ...env, NODE_ENV: "production" }, stdio: ["ignore", "pipe", "pipe"] });
  server.stdout.on("data", (d) => process.env.E2E_VERBOSE && process.stdout.write(`[server] ${d}`));
  server.stderr.on("data", (d) => process.stderr.write(`[server] ${d}`));
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE_URL)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log(`[e2e] 테스트 서버 ${BASE_URL}`);

  // 3) Playwright
  const pw = spawnSync("npx", ["playwright", "test", ...pwArgs], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...env, E2E_BASE_URL: BASE_URL, E2E_ADMIN_EMAIL: ADMIN.email, E2E_ADMIN_PASSWORD: ADMIN.password, E2E_SCHEMA: schema },
  });
  exitCode = pw.status ?? 1;

  // 4) 빌드 결과 비밀값 검사
  const sec = spawnSync(process.execPath, ["scripts/security-check.mjs", "--bundle-only", `--dist=${DIST}`], { stdio: "inherit", env });
  if (sec.status !== 0) exitCode = exitCode || 1;
} finally {
  if (server?.pid) {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
    else server.kill("SIGTERM");
  }
  try {
    await admin.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    console.log(`[e2e] 임시 스키마 ${schema} 삭제`);
  } catch (e) {
    console.error("[e2e] 스키마 삭제 실패", e);
  }
  await admin.end().catch(() => {});
  rmSync(STORAGE, { recursive: true, force: true });
}
process.exit(exitCode);
