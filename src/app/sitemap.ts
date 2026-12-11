import type { MetadataRoute } from "next";
import { MAIN_NAV } from "@/constants/site";
import { siteUrl } from "@/lib/site-url";

// 검색엔진에 알려줄 공개 페이지 목록 (네이버 서치어드바이저·구글 서치콘솔에 /sitemap.xml 로 제출)
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const extra = ["/guide", "/terms", "/privacy"];
  return [...MAIN_NAV.map((item) => item.href), ...extra].map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" || path === "/portfolio" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : ["/terms", "/privacy"].includes(path) ? 0.3 : 0.7,
  }));
}
