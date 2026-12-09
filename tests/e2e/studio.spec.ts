// spec §15 PHASE 7: 이미지 업로드 · 디자인 편집 · 디자인 저장 / spec §17 디자인 편집기
import { AREA, canvasBox, drag, expect, files, insideArea, localDesigns, signup, test, alertBox } from "./helpers";

test.describe("DESIGN STUDIO", () => {
  test("비회원: 업로드 검증 → 이동·회전·영역 제한 → 저장 → 새로고침 후 동일하게 복원", async ({ page }) => {
    await page.goto("/design-studio");
    const save = page.getByRole("button", { name: "디자인 저장" });
    await expect(save).toBeEnabled();

    // 위장 파일 차단
    await page.locator("#design-upload").setInputFiles(files.fakePng);
    await expect(alertBox(page)).toContainText("형식이 올바르지 않습니다");

    // 앞면: 업로드 후 영역 밖(오른쪽 아래 끝)으로 드래그 → 경계에서 멈춤
    await page.locator("#design-upload").setInputFiles(files.wide);
    await expect(page.getByRole("status")).toContainText("추가했습니다");
    let c = await canvasBox(page);
    await drag(page, { x: c.x + 300 * c.zoom, y: c.y + 0.46 * 700 * c.zoom }, { x: c.x + c.width - 4, y: c.y + c.height - 4 });

    // 뒷면 + Black: 업로드 후 회전 핸들 드래그
    await page.getByRole("tab", { name: /BACK/ }).click();
    await expect(page.getByRole("tab", { name: /BACK/ })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: "Black" }).click();
    await page.locator("#design-upload").setInputFiles(files.square);
    await expect(page.getByRole("status")).toContainText("추가했습니다");
    c = await canvasBox(page);
    const side = 400 * Math.min((216 * 0.7) / 400, (350 * 0.7) / 400); // 영역 70% 크기로 배치
    const cx = c.x + 300 * c.zoom;
    const handleY = c.y + 315 * c.zoom - (side / 2) * c.zoom - 40;
    await drag(page, { x: cx, y: handleY }, { x: cx + 80, y: handleY + 30 }, 10);

    await save.click();
    await expect(page.getByRole("status")).toContainText("이 브라우저에 저장했습니다");
    const [saved] = await localDesigns(page);
    const front = saved.design.front.images[0] as { x: number; y: number; width: number; height: number; rotation: number };
    const back = saved.design.back.images[0] as { x: number; y: number; width: number; height: number; rotation: number };
    expect(saved.design.shirt_color).toBe("black");
    expect(insideArea(front, AREA.front), "앞면 이미지가 인쇄 영역 안").toBe(true);
    expect(front.x).toBeGreaterThan(0.5); // 오른쪽 경계까지 이동
    expect(back.rotation).toBeGreaterThan(1); // 회전됨
    expect(insideArea(back, AREA.back), "회전한 뒷면 이미지도 영역 안").toBe(true);

    // 미리보기: 앞·뒷면 2장
    await page.getByRole("button", { name: "미리보기" }).click();
    await expect(page.getByRole("dialog").locator("img")).toHaveCount(2);
    await page.keyboard.press("Escape");

    // 새로고침 → 불러오기 → 다시 저장 → JSON 동일 (PHASE 3 완료 기준)
    const before = JSON.stringify(saved.design);
    await page.reload();
    await page.getByRole("button", { name: "불러오기" }).click();
    await expect(page.getByRole("status")).toContainText("불러왔습니다");
    await page.getByRole("button", { name: "변경 내용 저장" }).click();
    await expect(page.getByRole("status")).toContainText("저장했습니다");
    const [again] = await localDesigns(page);
    expect(JSON.stringify(again.design)).toBe(before);

    // 삭제 (확인창 승인)
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "삭제", exact: true }).click();
    await expect(page.getByText("저장된 디자인이 없습니다")).toBeVisible();
  });

  test("회원: 내 계정에 저장 → 번호 발급 → 다른 기기(브라우저 저장소 없음)에서 불러오기", async ({ page }) => {
    await signup(page, "디자인회원");
    await page.goto("/design-studio");
    await expect(page.getByRole("button", { name: "내 계정에 저장" })).toBeEnabled();
    await page.locator("#design-upload").setInputFiles(files.wide);
    await expect(page.getByRole("status")).toContainText("추가했습니다");
    await page.getByRole("button", { name: "내 계정에 저장" }).click();
    await expect(page.getByRole("status")).toContainText(/TA-\d{6}.*내 계정에 저장했습니다/);
    const number = (await page.getByRole("status").textContent())!.match(/TA-\d{6}/)![0];
    const href = await page.getByRole("link", { name: "이 디자인으로 견적 문의" }).getAttribute("href");
    const designId = href!.split("design=")[1];

    // 마이페이지 디자인 내역 + 미리보기 이미지
    await page.goto("/mypage/designs");
    await expect(page.getByText(number)).toBeVisible();
    const preview = page.getByRole("img", { name: "앞면 미리보기" }).first();
    await expect(preview).toBeVisible();
    expect(await preview.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);

    // 브라우저 저장소를 비운 뒤 서버에서 불러오기
    await page.evaluate(() => indexedDB.deleteDatabase("townart-design-studio"));
    await page.goto(`/design-studio?design=${designId}`);
    await expect(page.getByRole("status")).toContainText(`${number} 디자인을 불러왔습니다`);
  });
});
