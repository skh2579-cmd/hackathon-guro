// spec §15 PHASE 7: 고객 가입 · 로그인 테스트 (spec §8.1)
import { expect, login, logout, PASSWORD, signup, test, uniq, alertBox } from "./helpers";

test.describe("고객 계정", () => {
  test("비로그인 마이페이지 접근 → 로그인 후 원래 페이지로", async ({ page }) => {
    await page.goto("/mypage/quotes");
    await expect(page).toHaveURL(/\/login\?redirect=%2Fmypage%2Fquotes/);
    const email = uniq("redir");
    // 가입 링크도 redirect 를 이어받는다
    await page.getByRole("link", { name: "회원가입" }).click();
    await expect(page).toHaveURL(/\/signup\?redirect=/);
    await page.locator("#signup-name").fill("리다이렉트");
    await page.locator("#signup-email").fill(email);
    await page.locator("#signup-password").fill(PASSWORD);
    await page.locator("#signup-confirm").fill(PASSWORD);
    await page.locator("#signup-consent").check();
    await page.getByRole("button", { name: "회원가입" }).click();
    await expect(page).toHaveURL(/\/mypage\/quotes$/);
  });

  test("회원가입 입력 검증", async ({ page }) => {
    await page.goto("/signup");
    await page.locator("#signup-name").fill("검증");
    await page.locator("#signup-email").fill("not-an-email");
    await page.getByRole("button", { name: "회원가입" }).click();
    await expect(alertBox(page)).toContainText("이메일 형식");
    await page.locator("#signup-email").fill(uniq("v"));
    await page.locator("#signup-password").fill("short");
    await page.getByRole("button", { name: "회원가입" }).click();
    await expect(alertBox(page)).toContainText("8자 이상");
    await page.locator("#signup-password").fill(PASSWORD);
    await page.locator("#signup-confirm").fill("different1234");
    await page.getByRole("button", { name: "회원가입" }).click();
    await expect(alertBox(page)).toContainText("일치하지 않습니다");
    await page.locator("#signup-confirm").fill(PASSWORD);
    await page.getByRole("button", { name: "회원가입" }).click();
    await expect(alertBox(page)).toContainText("개인정보");
  });

  test("가입 → 로그아웃 → 중복 가입 거부 → 로그인(유지) → 내 정보 수정", async ({ page, context }) => {
    const email = await signup(page, "고객계정");
    await logout(page);
    // 같은 이메일 재가입 불가
    await page.goto("/signup");
    await page.locator("#signup-name").fill("중복");
    await page.locator("#signup-email").fill(email);
    await page.locator("#signup-password").fill(PASSWORD);
    await page.locator("#signup-confirm").fill(PASSWORD);
    await page.locator("#signup-consent").check();
    await page.getByRole("button", { name: "회원가입" }).click();
    await expect(alertBox(page)).toContainText("이미 가입된 이메일");
    // 잘못된 비밀번호
    await page.goto("/login");
    await page.locator("#login-email").fill(email);
    await page.locator("#login-password").fill("wrongpass999");
    await page.locator("form").getByRole("button", { name: "로그인" }).click();
    await expect(alertBox(page)).toContainText("올바르지 않습니다");
    // 로그인 상태 유지: 세션 쿠키 만료가 수 일 이상
    await login(page, email);
    const session = (await context.cookies()).find((c) => c.name.includes("session_token"));
    expect(session?.expires ?? 0).toBeGreaterThan(Date.now() / 1000 + 7 * 24 * 3600);
    expect(session?.httpOnly).toBe(true);
    // 내 정보
    await page.goto("/mypage/profile");
    await expect(page.locator("#p-email")).toHaveValue(email);
    await expect(page.locator("#p-email")).toBeDisabled();
    await page.locator("#p-company").fill("테스트 상사");
    await page.locator("#p-phone").fill("02-123-4567");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByRole("status")).toContainText("저장했습니다");
    await page.reload();
    await expect(page.locator("#p-company")).toHaveValue("테스트 상사");
    // 견적 양식에 자동 입력
    await page.goto("/quote");
    await expect(page.locator("#q-company")).toHaveValue("테스트 상사");
    await expect(page.locator("#q-email")).toHaveValue(email);
  });

  test("비밀번호 찾기 안내 (메일 발송 보류)", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "비밀번호 찾기" }).click();
    await expect(page.getByText("온라인 비밀번호 재설정은 준비 중")).toBeVisible();
    await expect(page.locator("main").getByText("010-4933-2532")).toBeVisible();
  });

  test("로그인 시도 제한 (무차별 대입 방지)", async ({ page }) => {
    await page.goto("/login");
    const statuses = await page.evaluate(async () => {
      const out: number[] = [];
      for (let i = 0; i < 25; i++) {
        const r = await fetch("/api/auth/sign-in/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "nobody@test.local", password: "wrong-password" }) });
        out.push(r.status);
      }
      return out;
    });
    expect(statuses).toContain(429);
    await page.waitForTimeout(11_000); // 다음 테스트를 위해 제한 시간(10초) 경과 대기
  });
});
