// spec §17 홈페이지: 모든 메뉴 정상 작동 · 모바일 반응형 · 이미지 정상 출력
import { expect, isMobile, test } from "./helpers";

const PAGES = ["/", "/printing", "/service", "/portfolio", "/process", "/design-studio", "/quote", "/contact", "/login", "/signup", "/forgot-password"];
const MENU = [
  ["HOME", "/"],
  ["PRINTING", "/printing"],
  ["SERVICE", "/service"],
  ["PORTFOLIO", "/portfolio"],
  ["PROCESS", "/process"],
  ["DESIGN STUDIO", "/design-studio"],
  ["QUOTE", "/quote"],
  ["CONTACT", "/contact"],
] as const;

test.describe("공개 페이지", () => {
  for (const path of PAGES) {
    test(`${path} — 정상 응답, 깨진 이미지·가로 넘침 없음`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBeLessThan(400);
      await expect(page.locator("header")).toBeVisible();
      // 지연 로딩 이미지까지 불러오도록 끝까지 스크롤
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
      });
      await page.waitForLoadState("networkidle");
      const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.currentSrc || i.src));
      expect(broken, "깨진 이미지").toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, "가로 스크롤(화면 넘침)").toBeLessThanOrEqual(1);
    });
  }

  test("내부 링크가 모두 열린다", async ({ page, request }) => {
    const hrefs = new Set<string>();
    for (const path of ["/", "/contact", "/portfolio"]) {
      await page.goto(path);
      for (const href of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) hrefs.add(href.split("#")[0]);
    }
    const bad: string[] = [];
    for (const href of hrefs) {
      const res = await request.get(href, { maxRedirects: 5 });
      if (res.status() >= 400) bad.push(`${href} → ${res.status()}`);
    }
    expect(bad).toEqual([]);
  });

  test("메뉴로 모든 페이지 이동", async ({ page }) => {
    await page.goto("/");
    for (const [label, path] of MENU) {
      if (isMobile(page)) {
        await page.getByRole("button", { name: "메뉴 열기" }).click();
        await page.locator("#mobile-menu").getByRole("link", { name: label, exact: true }).click();
      } else {
        await page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: label, exact: true }).click();
      }
      await expect(page).toHaveURL(new RegExp(`${path === "/" ? "/$" : path}`));
    }
  });

  test("연락처·카카오톡 버튼·샘플 표시 (사이트 설정·포트폴리오 DB 연동)", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByText("010-4933-2532").first()).toBeVisible();
    await expect(page.locator("a[href^='https://pf.kakao.com/']").first()).toBeVisible();
    await page.goto("/portfolio");
    await expect(page.getByText("실제 고객 작업물이 아닙니다")).toBeVisible();
    await page.getByRole("button", { name: /크게 보기/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});
