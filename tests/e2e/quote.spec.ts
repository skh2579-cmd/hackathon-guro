// spec §15 PHASE 7: 견적 접수 / spec §17 견적 시스템 (요청 저장 · 디자인 연결 · 첨부 파일 저장)
import { expect, files, signup, test, alertBox } from "./helpers";

test.describe("견적 · 문의", () => {
  test("회원: 디자인 연결 + 첨부(위장 파일 차단) 견적 → 마이페이지 확인", async ({ page }) => {
    const email = await signup(page, "견적회원");
    // 디자인 저장
    await page.goto("/design-studio");
    await expect(page.getByRole("button", { name: "내 계정에 저장" })).toBeEnabled();
    await page.locator("#design-upload").setInputFiles(files.square);
    await expect(page.getByRole("status")).toContainText("추가했습니다");
    await page.getByRole("button", { name: "내 계정에 저장" }).click();
    await expect(page.getByRole("status")).toContainText("내 계정에 저장했습니다");
    const number = (await page.getByRole("status").textContent())!.match(/TA-\d{6}/)![0];
    await page.getByRole("link", { name: "이 디자인으로 견적 문의" }).click();

    // 자동 입력 + 디자인 선택
    await expect(page.locator("#q-email")).toHaveValue(email);
    await expect(page.locator("#q-contact")).toHaveValue("견적회원");
    await expect(page.locator("#q-design option:checked")).toContainText(number);

    // 첨부: 위장 파일은 서버 검증에서 거부, PDF 는 업로드
    await page.locator("#q-files").setInputFiles(files.fakePdf);
    await expect(alertBox(page)).toContainText("형식");
    await page.locator("#q-files").setInputFiles(files.pdf);
    await expect(page.getByText("design.pdf")).toBeVisible();

    await page.locator("#q-qty").fill("30");
    await page.locator("#q-size").fill("A4");
    await page.locator("#q-content").fill("E2E 견적");
    await page.locator("#q-consent").check();
    await page.getByRole("button", { name: "견적 문의 접수" }).click();
    const quoteNumber = (await page.getByTestId("quote-number").textContent())!;
    expect(quoteNumber).toMatch(/^TQ-\d{6}$/);

    await page.getByRole("link", { name: "내 견적 내역 보기" }).click();
    const card = page.locator("li", { hasText: quoteNumber });
    await expect(card).toContainText(number);
    await expect(card).toContainText("1개");
    await expect(card).toContainText("접수");
    await page.goto("/mypage/designs");
    await expect(page.locator("li", { hasText: number })).toContainText("견적 연결");
  });

  test("비회원: 필수 입력·개인정보 동의 확인 후 접수", async ({ page }) => {
    await page.goto("/quote");
    await expect(page.getByText("로그인 후 이용할 수 있습니다")).toBeVisible();
    await page.locator("#q-contact").fill("비회원");
    await page.locator("#q-phone").fill("12");
    await page.locator("#q-email").fill("guest@example.com");
    await page.getByRole("button", { name: "견적 문의 접수" }).click();
    await expect(alertBox(page)).toContainText("동의");
    await page.locator("#q-consent").check();
    await page.getByRole("button", { name: "견적 문의 접수" }).click();
    await expect(alertBox(page)).toContainText("연락처 형식");
    await page.locator("#q-phone").fill("02-123-4567");
    await page.getByRole("button", { name: "견적 문의 접수" }).click();
    await expect(page.getByTestId("quote-number")).toHaveText(/^TQ-\d{6}$/);
    await expect(page.getByRole("link", { name: "회원가입하고 내역 관리하기" })).toBeVisible();
  });

  test("회원 문의 → 마이페이지 문의 내역", async ({ page }) => {
    await signup(page, "문의회원");
    const subject = `E2E 문의 ${Date.now()}`;
    await page.goto("/contact");
    await page.locator("#i-contact").fill("문의회원");
    await page.locator("#i-phone").fill("010-2222-3333");
    await page.locator("#i-email").fill("q@example.com");
    await page.locator("#i-subject").fill(subject);
    await page.locator("#i-content").fill("인쇄 가능 여부 문의");
    await page.locator("#i-consent").check();
    await page.getByRole("button", { name: "문의하기" }).click();
    await expect(page.getByRole("status")).toContainText("문의가 접수되었습니다");
    await page.goto("/mypage/inquiries");
    await expect(page.locator("li", { hasText: subject })).toContainText("신규");
  });
});
