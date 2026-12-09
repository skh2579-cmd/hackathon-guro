// Supabase Storage 버킷 생성 (최초 1회): npm run storage:setup
// - SUPABASE_STORAGE_BUCKET (기본 townart-private): 비공개 — 고객 파일, 서명 URL 로만 접근 (spec §11.4)
// - SUPABASE_PUBLIC_BUCKET  (기본 townart-public) : 공개 — 포트폴리오 이미지
// 필요: .env 의 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY(sb_secret_… 또는 service_role JWT)
import "dotenv/config";

const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.");
if (!/^sb_secret_/.test(key) && !/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY 형식이 올바르지 않습니다. Supabase 대시보드 → Project Settings → API Keys 의 secret 키(sb_secret_…)를 넣어 주세요.");
}
const headers = key.startsWith("sb_secret_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
const IMAGES = ["image/png", "image/jpeg", "image/webp"];

const buckets = [
  {
    id: process.env.SUPABASE_STORAGE_BUCKET || "townart-private",
    public: false,
    allowed: [...IMAGES, "application/pdf", "image/vnd.adobe.photoshop", "application/postscript", "application/octet-stream", "application/illustrator"],
  },
  { id: process.env.SUPABASE_PUBLIC_BUCKET || "townart-public", public: true, allowed: [...IMAGES, "application/octet-stream"] },
];

for (const b of buckets) {
  const existing = await fetch(`${url}/storage/v1/bucket/${b.id}`, { headers });
  if (existing.ok) {
    const info = await existing.json();
    console.log(`· 버킷 "${b.id}" 이미 있음 (public: ${info.public})`);
    if (info.public !== b.public) console.warn(`⚠️ "${b.id}" 는 ${b.public ? "공개" : "비공개"} 버킷이어야 합니다. Supabase 대시보드에서 변경하세요.`);
    continue;
  }
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ id: b.id, name: b.id, public: b.public, file_size_limit: 15 * 1024 * 1024, allowed_mime_types: b.allowed }),
  });
  if (!res.ok) throw new Error(`버킷 생성 실패 (${res.status}): ${await res.text()}`);
  console.log(`✓ ${b.public ? "공개" : "비공개"} 버킷 "${b.id}" 생성`);
}
