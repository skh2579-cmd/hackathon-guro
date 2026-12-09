// spec §15 PHASE 7: 고객별 권한 테스트 / spec §17 보안 (고객 간 데이터 접근 차단 · 파일 접근 권한)
import { expect, files, logout, signup, test, alertBox } from "./helpers";

test.describe("고객별 권한", () => {
  test("다른 회원의 견적·디자인·파일에 접근할 수 없다", async ({ page, request }) => {
    // 회원 A: 디자인 저장 + 첨부 견적
    await signup(page, "권한A");
    await page.goto("/design-studio");
    await expect(page.getByRole("button", { name: "내 계정에 저장" })).toBeEnabled();
    await page.locator("#design-upload").setInputFiles(files.wide);
    await expect(page.getByRole("status")).toContainText("추가했습니다");
    await page.getByRole("button", { name: "내 계정에 저장" }).click();
    await expect(page.getByRole("status")).toContainText("내 계정에 저장했습니다");
    const designNumber = (await page.getByRole("status").textContent())!.match(/TA-\d{6}/)![0];
    const designId = (await page.getByRole("link", { name: "이 디자인으로 견적 문의" }).getAttribute("href"))!.split("design=")[1];
    await page.goto(`/quote?design=${designId}`);
    await page.locator("#q-consent").check();
    await page.getByRole("button", { name: "견적 문의 접수" }).click();
    const quoteNumber = (await page.getByTestId("quote-number").textContent())!;

    // A 의 미리보기 서명 URL (마이페이지) — 서명이 있으면 열리고, 조작하면 거부
    await page.goto("/mypage/designs");
    const signed = await page.getByRole("img", { name: "앞면 미리보기" }).first().getAttribute("src");
    expect(signed).toBeTruthy();
    expect((await request.get(signed!)).status()).toBe(200);
    const tampered = signed!.replace(/signature=([^&]{6})/, "signature=XXXXXX").replace(/token=([^&]{6})/, "token=XXXXXX");
    expect((await request.get(tampered)).status()).toBeGreaterThanOrEqual(400);
    const unsigned = signed!.split("?")[0] + (signed!.includes("/api/storage/file") ? `?key=${new URL(signed!, "http://x").searchParams.get("key")}` : "");
    expect((await request.get(unsigned)).status()).toBeGreaterThanOrEqual(400);

    // 회원 B
    await logout(page);
    await signup(page, "권한B");
    await page.goto("/mypage/quotes");
    await expect(page.getByText("견적 요청 내역이 없습니다")).toBeVisible();
    await expect(page.getByText(quoteNumber)).toHaveCount(0);
    await page.goto("/mypage/designs");
    await expect(page.getByText("저장한 디자인이 없습니다")).toBeVisible();
    await expect(page.getByText(designNumber)).toHaveCount(0);
    // A 의 디자인을 편집기로 직접 열기 시도
    await page.goto(`/design-studio?design=${designId}`);
    await expect(alertBox(page)).toContainText("찾을 수 없");
    // A 의 디자인을 견적에 연결 시도 (주소 조작) — 선택지에 없음
    await page.goto(`/quote?design=${designId}`);
    await expect(page.locator("#q-design")).toHaveValue("");
    // 관리자 화면 차단
    await page.goto(`/admin/designs/${designId}`);
    await expect(page).toHaveURL(/\/admin\/login\?error=forbidden/);
  });

  test("비로그인 상태: 마이페이지·관리자 차단, 로그인 세션 없음", async ({ page, request }) => {
    for (const path of ["/mypage", "/mypage/orders", "/mypage/designs"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?redirect=/);
    }
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/admin\/login\?redirect=/);
    expect(await (await request.get("/api/auth/get-session")).json()).toBeNull();
  });
});
