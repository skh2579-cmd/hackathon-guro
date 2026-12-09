import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { loadPublicPortfolio, PORTFOLIO_TAG } from "./portfolio";
import { loadSiteSettings, SETTINGS_TAG } from "./settings";

// 공개 페이지용 캐시 조회. 데이터를 바꾸는 Server Action 에서 revalidateTag(태그) 로 갱신한다.

export async function getSiteSettings() {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  return loadSiteSettings();
}

export async function getPublicPortfolio() {
  "use cache";
  cacheTag(PORTFOLIO_TAG);
  cacheLife("hours");
  return loadPublicPortfolio();
}
