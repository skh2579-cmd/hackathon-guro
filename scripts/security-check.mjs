// 보안 점검 (spec §17 보안): npm run test:security
//  1) RLS — Supabase Data API 가 쓰는 역할(anon, authenticated)로 전환해 public 테이블 접근이 막히는지 확인 (읽기 전용, 롤백)
//  2) 환경변수 — 빌드된 브라우저 코드(.next/static)에 비밀값이 포함되지 않았는지 검사
// 옵션: --bundle-only (2만), --dist=<빌드 폴더> (기본 .next)
import "dotenv/config";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const args = process.argv.slice(2);
const bundleOnly = args.includes("--bundle-only");
const dist = args.find((a) => a.startsWith("--dist="))?.slice(7) ?? ".next";
let failed = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) failed++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
};

// ── 1) RLS ──
if (!bundleOnly) {
  const c = new pg.Client({ connectionString: process.env.DIRECT_URL });
  await c.connect();
  const tables = (await c.query(`select c.relname, c.relrowsecurity rls, (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=c.relname)::int policies
    from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by 1`)).rows;
  const noRls = tables.filter((t) => !t.rls).map((t) => t.relname);
  ok(`모든 public 테이블 RLS 활성화 (${tables.length}개)`, noRls.length === 0, noRls.join(", "));
  const withPolicies = tables.filter((t) => t.policies > 0).map((t) => t.relname);
  ok("RLS 정책 없음 (Data API 전면 차단)", withPolicies.length === 0, withPolicies.join(", "));

  for (const role of ["anon", "authenticated"]) {
    const leaks = [];
    for (const t of tables) {
      await c.query("BEGIN READ ONLY");
      try {
        await c.query(`SET LOCAL ROLE ${role}`);
        const { rows } = await c.query(`select count(*)::int n from public."${t.relname}"`);
        if (rows[0].n > 0) leaks.push(`${t.relname}(${rows[0].n})`);
      } catch (e) {
        if (!/permission denied/i.test(String(e.message))) leaks.push(`${t.relname}: ${e.message}`);
      } finally {
        await c.query("ROLLBACK");
      }
    }
    ok(`${role} 역할로 모든 테이블 조회 시 데이터 0건`, leaks.length === 0, leaks.join(", "));
  }
  // 쓰기 시도도 차단되는지 (롤백)
  await c.query("BEGIN");
  try {
    await c.query("SET LOCAL ROLE anon");
    await c.query(`insert into public.portfolio (id, title, category, image_path, updated_at) values ('rls-check', 'x', '단체복', '/x', now())`);
    ok("anon 역할 쓰기 차단", false, "insert 성공");
  } catch (e) {
    ok("anon 역할 쓰기 차단", /row-level security|permission denied/i.test(String(e.message)), String(e.message).slice(0, 80));
  } finally {
    await c.query("ROLLBACK");
  }
  await c.end();
}

// ── 2) 브라우저 코드 비밀값 검사 ──
const staticDir = join(dist, "static");
if (!existsSync(staticDir)) {
  ok(`빌드 결과(${staticDir}) 존재`, false, "먼저 npm run build 를 실행하세요");
} else {
  const secrets = [];
  const add = (label, value) => value && value.length >= 8 && secrets.push({ label, value });
  for (const k of ["DATABASE_URL", "DIRECT_URL"]) {
    const v = process.env[k];
    add(k, v);
    try {
      add(`${k} 비밀번호`, decodeURIComponent(new URL(v).password));
    } catch {}
  }
  add("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  add("BETTER_AUTH_SECRET", process.env.BETTER_AUTH_SECRET);
  add("STORAGE_SIGNING_SECRET", process.env.STORAGE_SIGNING_SECRET);
  add("ADMIN_PASSWORD", process.env.ADMIN_PASSWORD);
  const patterns = [/sb_secret_[A-Za-z0-9_-]{10,}/, /postgres(?:ql)?:\/\/[^"'\s]+:[^"'\s]+@/];

  const files = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|css|html|json|map|txt)$/.test(name)) files.push(p);
    }
  };
  walk(staticDir);
  const found = [];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const s of secrets) if (text.includes(s.value)) found.push(`${s.label} → ${f}`);
    for (const re of patterns) if (re.test(text)) found.push(`${re} → ${f}`);
  }
  ok(`브라우저 코드에 비밀값 없음 (파일 ${files.length}개, 검사 항목 ${secrets.length}개)`, found.length === 0, found.slice(0, 5).join(" | "));
  const publicEnv = Object.keys(process.env).filter((k) => k.startsWith("NEXT_PUBLIC_"));
  ok("NEXT_PUBLIC_ 환경변수 미사용 (브라우저 노출 변수 없음)", publicEnv.length === 0, publicEnv.join(", "));
}

console.log(failed ? `\n${failed}개 실패` : "\n보안 점검 통과");
process.exit(failed ? 1 : 0);
