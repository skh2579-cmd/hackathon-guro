// spec §15 PHASE 7: 관리자 확인 · 주문 전환 · 주문 상태 변경 / spec §17 관리자 시스템
import pg from "pg";
import { adminLogin, expectNoOverflow, choose, expect, files, login, logout, signup, test, alertBox } from "./helpers";

async function db<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const c = new pg.Client({ connectionString: process.env.DIRECT_URL });
  await c.connect();
  try {
    await c.query(`SET search_path TO "${process.env.E2E_SCHEMA}"`);
    return (await c.query(sql, params)).rows as T[];
  } finally {
    await c.end();
  }
}

test.describe("관리자", () => {
  test("일반 회원은 관리자 화면에 들어갈 수 없다", async ({ page }) => {
    await page.goto("/admin/quotes");
    await expect(page).toHaveURL(/\/admin\/login\?redirect=%2Fadmin/);
    const email = await signup(page, "일반회원");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login\?error=forbidden/);
    await expect(alertBox(page)).toContainText("관리자 권한이 없는");
    await logout(page);
    await page.goto("/admin/login");
    await page.locator("#admin-email").fill(email);
    await page.locator("#admin-password").fill("testpass1234");
    await page.getByRole("button", { name: "관리자 로그인" }).click();
    await expect(alertBox(page)).toContainText("관리자 권한이 없는");
  });

  test("견적 처리 → 주문 전환 → 상태 변경 → 고객 화면 반영 (핵심 업무 흐름)", async ({ page }) => {
    // 고객: 디자인 + 첨부 견적, 문의 (실행마다 고유한 이름)
    const custName = `흐름고객${Date.now().toString(36)}`;
    const custEmail = await signup(page, custName);
    await page.goto("/design-studio");
    await expect(page.getByRole("button", { name: "내 계정에 저장" })).toBeEnabled();
    await page.locator("#design-upload").setInputFiles(files.wide);
    await expect(page.getByRole("status")).toContainText("추가했습니다");
    await page.getByRole("button", { name: "내 계정에 저장" }).click();
    await expect(page.getByRole("status")).toContainText("내 계정에 저장했습니다");
    const designNumber = (await page.getByRole("status").textContent())!.match(/TA-\d{6}/)![0];
    await page.getByRole("link", { name: "이 디자인으로 견적 문의" }).click();
    await page.locator("#q-files").setInputFiles(files.pdf);
    await expect(page.getByText("design.pdf")).toBeVisible();
    // 사이즈별 수량 → 총 수량 자동 합계 (30장)
    await page.locator("#q-size-S").fill("10");
    await page.locator("#q-size-M").fill("15");
    await page.getByRole("button", { name: "+ 아동 사이즈" }).click();
    await page.locator("#q-size-110").fill("5");
    await expect(page.getByTestId("q-size-total")).toHaveText("30");
    await expect(page.locator("#q-qty")).toHaveValue("30");
    await page.locator("#q-consent").check();
    await page.getByRole("button", { name: "견적 문의 접수" }).click();
    const quoteNumber = (await page.getByTestId("quote-number").textContent())!;
    const subject = `흐름 문의 ${Date.now()}`;
    await page.goto("/contact");
    await page.locator("#i-contact").fill(custName);
    await page.locator("#i-phone").fill("010-3333-4444");
    await page.locator("#i-email").fill("flow@example.com");
    await page.locator("#i-subject").fill(subject);
    await page.locator("#i-content").fill("문의 내용");
    await page.locator("#i-consent").check();
    await page.getByRole("button", { name: "문의하기" }).click();
    await expect(page.getByRole("status")).toContainText("문의가 접수되었습니다");
    await logout(page);

    // 관리자
    await adminLogin(page);
    const [counts] = await db<{ customers: number; quotes: number; inquiries: number }>(
      `select (select count(*) from customers)::int customers, (select count(*) from quote_requests where status='received')::int quotes, (select count(*) from inquiries where status='new')::int inquiries`,
    );
    const stat = (label: string) => page.locator("span", { hasText: new RegExp(`^${label}$`) }).locator("xpath=following-sibling::span");
    await expectNoOverflow(page);
    await expect(stat("전체 고객")).toHaveText(String(counts.customers));
    await expect(stat("신규 견적")).toHaveText(String(counts.quotes));
    await expect(stat("신규 문의")).toHaveText(String(counts.inquiries));

    // 견적 상세
    await page.goto(`/admin/quotes?q=${quoteNumber}`);
    await page.getByRole("link", { name: quoteNumber, exact: true }).filter({ visible: true }).click();
    await expect(page.getByRole("link", { name: designNumber })).toBeVisible();
    await expect(page.getByText("견적 승인만으로는 주문이 생성되지 않습니다")).toBeVisible();
    await expect(page.getByText("S 10 · M 15 · 110(아동) 5").filter({ visible: true })).toBeVisible();
    await expectNoOverflow(page);
    // 첨부 다운로드 (서명 URL)
    // 새 창(파일 내려받기)을 여는 대신 서명 URL 을 받아 직접 요청
    await page.evaluate(() => {
      (window as unknown as { __opened?: string }).__opened = undefined;
      window.open = ((url: string) => {
        (window as unknown as { __opened?: string }).__opened = url;
        return null;
      }) as typeof window.open;
    });
    await page.getByRole("button", { name: /design\.pdf/ }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __opened?: string }).__opened)).toBeTruthy();
    const fileUrl = (await page.evaluate(() => (window as unknown as { __opened?: string }).__opened))!;
    expect(fileUrl).toMatch(/signature=|token=/); // 서명된 URL
    const fileRes = await page.request.get(fileUrl);
    expect(fileRes.status()).toBe(200);
    expect((await fileRes.body()).subarray(0, 5).toString()).toBe("%PDF-");

    const quoteUrl = page.url();

    // 금액 입력 + 승인 → 주문 전환
    await choose(page, "#aq-status", "approved");
    await page.locator("#aq-amount").fill("300000");
    await page.locator("#aq-memo").fill("E2E 상담 메모");
    await page.locator("#aq-memo").locator("xpath=ancestor::form").getByRole("button", { name: "저장" }).click();
    await expect(page.locator("#co-amount")).toHaveValue("300000");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "주문으로 전환" }).click();
    await expect(page).toHaveURL(/\/admin\/orders\//);
    // Next 16 은 이전 페이지를 숨긴 채 DOM 에 유지하므로 보이는 주문 제목을 기다린다
    const orderTitle = page.locator("h1", { hasText: /^TO-\d{6}$/ });
    await expect(orderTitle).toBeVisible();
    const orderNumber = (await orderTitle.textContent())!;
    expect(orderNumber).toMatch(/^TO-\d{6}$/);

    // 상태 변경 + 이력
    await choose(page, "#os-status", "printing");
    await page.locator("#os-memo").fill("인쇄 시작 E2E");
    await page.getByRole("button", { name: "상태 변경" }).click();
    await expect(page.getByText("인쇄 시작 E2E")).toBeVisible();
    await expect(page.getByText(/주문 확정 → 인쇄 작업 중/)).toBeVisible();
    await expectNoOverflow(page);

    // 견적서 · 거래명세서 (인쇄 화면) — 금액은 한글로, 사이즈 포함
    const orderUrl = page.url();
    const shot = async (name: string) => {
      if (!process.env.E2E_SHOT_DIR) return;
      await page.screenshot({ path: `${process.env.E2E_SHOT_DIR}/${name}-${test.info().project.name}.png`, fullPage: true });
      if (test.info().project.name === "desktop") await page.pdf({ path: `${process.env.E2E_SHOT_DIR}/${name}.pdf`, format: "A4", printBackground: true });
    };
    await page.goto(quoteUrl.replace("/admin/quotes/", "/admin/print/quote/"));
    await expect(page.locator("h1", { hasText: "견적서" })).toBeVisible();
    await expect(page.getByText("일금 삼십만원정")).toBeVisible();
    await expect(page.getByText("S 10 · M 15 · 110(아동) 5")).toBeVisible();
    await expect(page.getByText("244-86-01433")).toBeVisible();
    await page.getByRole("radio", { name: "부가세 별도" }).click();
    await expect(page.getByText("일금 삼십삼만원정")).toBeVisible(); // 300,000 + 10%
    await shot("quote-doc");
    await page.goto(orderUrl.replace("/admin/orders/", "/admin/print/order/"));
    await expect(page.locator("h1", { hasText: "거래명세서" })).toBeVisible();
    await expect(page.getByText("일금 삼십만원정")).toBeVisible();
    await shot("order-statement");
    await page.goto(orderUrl);

    // 택배 접수 엑셀 → 송장번호 일괄 입력 (배송지는 DB 로 넣음 — 주소 검색 팝업은 외부 서비스)
    await db(`update orders set recipient_name=$2, recipient_phone='010-3333-4444', postal_code='02719', address='서울 성북구 정릉로 307', address_detail='B201호' where order_number=$1`, [orderNumber, custName]);
    await page.goto("/admin/orders");
    await expect(page.getByRole("link", { name: "엑셀 내려받기" })).toBeVisible();
    const xlsx = await page.request.get("/api/admin/shipping-export");
    expect(xlsx.status()).toBe(200);
    expect(xlsx.headers()["content-type"]).toContain("spreadsheetml");
    const xlsxBody = await xlsx.body();
    expect(xlsxBody.subarray(0, 2).toString()).toBe("PK"); // ZIP(.xlsx)
    expect(xlsxBody.includes(Buffer.from(orderNumber))).toBe(true);
    expect(xlsxBody.includes(Buffer.from("02719"))).toBe(true);

    const tracking = `4009${Date.now().toString().slice(-8)}`;
    await page.getByRole("link", { name: "송장번호 일괄 입력" }).click();
    await page.locator("#ti-file").setInputFiles({ name: "logen.csv", mimeType: "text/csv", buffer: Buffer.from(`운송장번호,수하인명,고객주문번호\n${tracking},${custName},${orderNumber}\n`) });
    await page.getByRole("button", { name: "미리보기" }).click();
    await expect(page.getByText("입력할 송장 1건")).toBeVisible();
    await page.locator("#ti-ship").uncheck(); // 상태는 그대로 (아래에서 '인쇄 작업 중' 확인)
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "송장번호 1건 입력" }).click();
    await expect(page.getByText("송장번호 1건 입력 완료")).toBeVisible();
    const [saved] = await db<{ tracking_number: string; order_status: string }>(`select tracking_number, order_status from orders where order_number=$1`, [orderNumber]);
    expect(saved).toEqual({ tracking_number: tracking, order_status: "printing" });

    // 문의 처리 → 담당자
    await page.goto("/admin/inquiries?status=new");
    await page.getByRole("link", { name: subject }).filter({ visible: true }).click();
    await choose(page, "#ai-status", "answered");
    await page.locator("#ai-memo").fill("전화 안내 완료");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("처리 담당자: E2E관리자").filter({ visible: true })).toBeVisible();

    // 고객 누적 통계
    await page.goto(`/admin/customers?q=${encodeURIComponent(custName)}`);
    await page.getByRole("link", { name: custName, exact: true }).filter({ visible: true }).click();
    await expect(page.getByText("300,000원").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText("1회", { exact: true }).filter({ visible: true })).toBeVisible();
    await expectNoOverflow(page);

    // 디자인 최종 승인
    await page.goto("/admin/designs");
    await page.getByRole("link", { name: designNumber }).filter({ visible: true }).click();
    await expect(page.getByRole("link", { name: orderNumber }).filter({ visible: true })).toBeVisible();
    await expectNoOverflow(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "최종 승인 디자인 지정" }).click();
    await expect(page.getByText("최종 승인된 디자인입니다")).toBeVisible();

    // 작업 이력
    await page.goto("/admin/settings");
    for (const word of [`${quoteNumber} → 주문 ${orderNumber}`, `${orderNumber}: 상태 주문 확정 → 인쇄 작업 중`, `${quoteNumber}: 상태 접수 → 승인`, "최종 승인 디자인 지정"]) await expect(page.getByText(word).filter({ visible: true }).first()).toBeVisible();

    // 고객 화면 반영
    await logout(page);
    await login(page, custEmail);
    await page.goto("/mypage/orders");
    const order = page.locator("li", { hasText: orderNumber });
    await expect(order).toContainText("인쇄 작업 중");
    await expect(order).toContainText("300,000원");
    await expect(order.getByRole("link", { name: /배송 조회/ })).toBeVisible();
    await page.goto("/mypage/quotes");
    await expect(page.locator("li", { hasText: quoteNumber })).toContainText("주문 전환");
    await page.goto("/mypage/inquiries");
    await expect(page.locator("li", { hasText: subject })).toContainText("답변 완료");
    await page.goto("/mypage/designs");
    await expect(page.locator("li", { hasText: designNumber })).toContainText("최종 승인");
  });

  test("포트폴리오 등록 → 공개 페이지 즉시 반영 → 삭제 / 설정 변경 즉시 반영", async ({ page }) => {
    await adminLogin(page);
    const title = `E2E 포트폴리오 ${Date.now()}`;
    await page.goto("/admin/portfolio");
    await page.getByRole("button", { name: "+ 새 포트폴리오" }).click();
    await page.getByTestId("portfolio-file").setInputFiles(files.square);
    await expect(page.locator("form img")).toHaveAttribute("src", /storage\/public|townart-public/);
    await page.locator("#pf-title").fill(title);
    await page.locator("#pf-order").fill("-1");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.locator("li", { hasText: title })).toBeVisible();

    await page.goto("/portfolio");
    const img = page.getByRole("img", { name: title });
    await expect(img).toBeVisible();
    expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);

    await page.goto("/admin/portfolio");
    page.once("dialog", (d) => d.accept());
    await page.locator("li", { hasText: title }).getByRole("button", { name: "삭제" }).click();
    await expect(page.locator("li", { hasText: title })).toHaveCount(0);
    await page.goto("/portfolio");
    await expect(page.getByText(title)).toHaveCount(0);

    // 설정
    await page.goto("/admin/settings");
    await page.locator("#st-hours").fill("평일 09:00-18:00 (E2E)");
    await page.locator("#st-hours").locator("xpath=ancestor::form").getByRole("button", { name: "저장" }).click();
    await expect(page.getByRole("status")).toContainText("바로 반영");
    await page.goto("/contact");
    await expect(page.getByText("평일 09:00-18:00 (E2E)")).toBeVisible();
    // 잘못된 카카오 주소는 거부
    await page.goto("/admin/settings");
    await page.locator("#st-kakao").fill("javascript:alert(1)");
    await page.locator("#st-kakao").locator("xpath=ancestor::form").getByRole("button", { name: "저장" }).click();
    await expect(alertBox(page)).toContainText("https://");
  });
});
