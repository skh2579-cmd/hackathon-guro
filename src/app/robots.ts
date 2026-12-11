import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// 검색엔진 수집 규칙 — 관리자·마이페이지·API 는 제외
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/mypage", "/api/", "/reset-password"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
