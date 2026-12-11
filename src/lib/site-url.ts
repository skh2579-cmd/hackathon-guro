// 사이트 대표 주소 — 메일 링크, sitemap, 공유 미리보기(OG)에 사용
// 우선순위: SITE_URL(직접 지정, 예: 구입한 도메인) → BETTER_AUTH_URL → Vercel 운영 주소 → 로컬
export function siteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}
