// Supabase Storage 비공개 버킷 생성 (최초 1회): npm run storage:setup
// 필요: .env 의 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY(sb_secret_… 또는 service_role JWT), SUPABASE_STORAGE_BUCKET
import "dotenv/config";

const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const bucket = process.env.SUPABASE_STORAGE_BUCKET || "townart-private";
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.");
if (!/^sb_secret_/.test(key) && !/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY 형식이 올바르지 않습니다. Supabase 대시보드 → Project Settings → API Keys 의 secret 키(sb_secret_…)를 넣어 주세요.");
}
const headers = key.startsWith("sb_secret_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };

const existing = await fetch(`${url}/storage/v1/bucket/${bucket}`, { headers });
if (existing.ok) {
  const info = await existing.json();
  console.log(`· 버킷 "${bucket}" 이미 있음 (public: ${info.public})`);
  if (info.public) console.warn("⚠️ 공개 버킷입니다. Supabase 대시보드에서 비공개(private)로 변경하세요.");
} else {
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: false, // spec §11.4 비공개 버킷 — 서명된 URL 로만 접근
      file_size_limit: 15 * 1024 * 1024,
      allowed_mime_types: ["image/png", "image/jpeg", "image/webp", "application/pdf", "image/vnd.adobe.photoshop", "application/postscript", "application/octet-stream", "application/illustrator"],
    }),
  });
  if (!res.ok) throw new Error(`버킷 생성 실패 (${res.status}): ${await res.text()}`);
  console.log(`✓ 비공개 버킷 "${bucket}" 생성`);
}
