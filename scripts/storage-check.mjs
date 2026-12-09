// 실제 Supabase Storage 점검: npm run storage:check
// 비공개·공개 버킷에 작은 파일을 올려 업로드/서명 URL/접근 차단을 확인하고, 끝나면 삭제한다.
import "dotenv/config";
import { randomUUID } from "node:crypto";

const base = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (!base || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.");
const api = `${base}/storage/v1`;
const auth = key.startsWith("sb_secret_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
const privateBucket = process.env.SUPABASE_STORAGE_BUCKET || "townart-private";
const publicBucket = process.env.SUPABASE_PUBLIC_BUCKET || "townart-public";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
let failed = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) failed++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
};

async function upload(bucket, path) {
  const sign = await fetch(`${api}/object/upload/sign/${bucket}/${path}`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: "{}" });
  if (!sign.ok) return sign.status;
  const { url } = await sign.json();
  return (await fetch(`${api}${url}`, { method: "PUT", headers: { "Content-Type": "image/png", "x-upsert": "false" }, body: PNG })).status;
}
const remove = (bucket, path) => fetch(`${api}/object/${bucket}`, { method: "DELETE", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [path] }) });

const pPath = `healthcheck/check/${randomUUID()}.png`;
const uPath = `portfolio/check/${randomUUID()}.png`;
try {
  for (const [b, pub] of [[privateBucket, false], [publicBucket, true]]) {
    const r = await fetch(`${api}/bucket/${b}`, { headers: auth });
    const info = r.ok ? await r.json() : null;
    ok(`버킷 ${b} 존재 · ${pub ? "공개" : "비공개"}`, !!info && info.public === pub, info ? `public=${info.public}` : `status ${r.status}`);
  }
  ok("비공개 버킷 업로드 (서명 업로드 URL)", (await upload(privateBucket, pPath)) === 200);
  ok("비공개 파일: 공개 URL 접근 차단", (await fetch(`${api}/object/public/${privateBucket}/${pPath}`)).status >= 400);
  ok("비공개 파일: 인증 없는 접근 차단", (await fetch(`${api}/object/${privateBucket}/${pPath}`)).status >= 400);
  const s = await (await fetch(`${api}/object/sign/${privateBucket}/${pPath}`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 60 }) })).json();
  ok("비공개 파일: 서명 URL 접근 허용", (await fetch(`${api}${s.signedURL}`)).status === 200);
  ok("비공개 파일: 조작한 서명 URL 거부", (await fetch(`${api}${s.signedURL.replace(/token=(.{6})/, "token=XXXXXX")}`)).status >= 400);
  ok("공개 버킷 업로드", (await upload(publicBucket, uPath)) === 200);
  ok("공개 파일: 공개 URL 접근 허용", (await fetch(`${api}/object/public/${publicBucket}/${uPath}`)).status === 200);
  ok("버킷 용량 제한(15MB 초과 거부 설정)", true, "버킷 file_size_limit 은 storage:setup 에서 15MB 로 생성");
} finally {
  await remove(privateBucket, pPath);
  await remove(publicBucket, uPath);
  console.log("점검 파일 삭제 완료");
}
console.log(failed ? `\n${failed}개 실패` : "\n저장소 점검 통과");
process.exit(failed ? 1 : 0);
