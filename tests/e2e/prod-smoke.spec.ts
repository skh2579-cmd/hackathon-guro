// 배포 사이트 읽기 전용 점검 (npm run test:smoke) — 데이터를 쓰지 않는다 (가입·견적·업로드 없음)
import { expect, test } from "./helpers";

const PAGES = ["/", "/printing", "/service", "/portfolio", "/process", "/design-studio", "/quote", "/contact", "/login", "/signup", "/forgot-password", "/admin/login"];

test.describe("배포 사이트 점검", () => {
  for (const path of PAGES) {
    test(`${path} 정상 표시`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBeLessThan(400);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
      });
      await page.waitForLoadState("networkidle");
      const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
      expect(broken).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    });
  }

  test("DB 연동 · 보호 페이지 · 보안 설정", async ({ page, request }) => {
    await page.goto("/contact");
    await expect(page.getByText("010-4933-2532").first()).toBeVisible();
    await page.goto("/mypage");
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
    expect(await (await request.get("/api/auth/get-session")).json()).toBeNull();
    // 로컬 저장소 경로는 운영에서 비활성 (Supabase Storage 사용)
    expect((await request.get("/api/storage/file?key=designs/x/y.png&expires=1&signature=x")).status()).toBe(404);
    // 편집기·견적 양식이 동작 가능한 상태
    await page.goto("/design-studio");
    await expect(page.getByRole("button", { name: "디자인 저장" })).toBeEnabled({ timeout: 30_000 });
    await page.goto("/quote");
    await expect(page.locator("#q-contact")).toBeVisible();
    // 파일 저장소 설정 여부: 첨부 칸 또는 대체 안내 중 하나는 반드시 보여야 함
    const fileInput = page.locator("#q-files");
    const fallback = page.getByText("디자인 파일은 견적 접수 후 이메일 또는 카카오톡으로 보내주세요");
    await expect(fileInput.or(fallback)).toBeVisible();
    test.info().annotations.push({ type: "storage", description: (await fileInput.count()) ? "파일 업로드 사용 가능" : "파일 저장소 미설정 (Vercel 환경변수 확인 필요)" });
  });
});
