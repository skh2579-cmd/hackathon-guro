// E2E 공통 도우미 — 테스트 파일·회원 가입/로그인·콘솔 오류 감시·캔버스 조작
import { test as base, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ───────── 테스트 파일 ─────────
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf: Buffer) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w: number, h: number, [r, g, b]: number[]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = y * (w * 3 + 1) + 1 + x * 3;
      const edge = x < 8 || y < 8 || x > w - 9 || y > h - 9;
      raw[o] = edge ? 17 : r;
      raw[o + 1] = edge ? 17 : g;
      raw[o + 2] = edge ? 17 : b;
    }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const DIR = join(tmpdir(), "townart-e2e-files");
mkdirSync(DIR, { recursive: true });
export const files = {
  wide: join(DIR, "wide.png"), // 800x500
  square: join(DIR, "square.png"), // 400x400
  pdf: join(DIR, "design.pdf"),
  fakePng: join(DIR, "fake.png"),
  fakePdf: join(DIR, "fake.pdf"),
};
writeFileSync(files.wide, png(800, 500, [216, 100, 58]));
writeFileSync(files.square, png(400, 400, [43, 76, 126]));
writeFileSync(files.pdf, "%PDF-1.4\n% e2e design file\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
writeFileSync(files.fakePng, "<svg onload=alert(1)></svg>");
writeFileSync(files.fakePdf, "<html><script>alert(1)</script></html>");

export const PASSWORD = "testpass1234";
export const uniq = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@test.local`;

// ───────── 콘솔 오류 감시 (모든 테스트 자동 적용) ─────────
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        const t = m.text();
        // 의도된 응답: 401/403/404(차단), 422(중복 가입 거부), 429(시도 제한)
        if (/Failed to load resource: the server responded with a status of (401|403|404|422|429)/.test(t)) return;
        errors.push(t);
      });
      await use(errors);
      expect(errors, "브라우저 콘솔 오류").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** 화면의 오류 메시지 (Next 의 경로 안내 요소 #__next-route-announcer__ 제외) */
export const alertBox = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');

/** 페이지 전체가 화면보다 넓어지지 않는지 (표는 내부 스크롤 허용) */
export async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `가로 넘침: ${page.url()}`).toBeLessThanOrEqual(1);
}

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 800;

// ───────── 회원 ─────────
export async function signup(page: Page, name: string, email = uniq("user")) {
  await page.goto("/signup");
  await page.locator("#signup-name").fill(name);
  await page.locator("#signup-email").fill(email);
  await page.locator("#signup-phone").fill("010-1234-5678");
  await page.locator("#signup-password").fill(PASSWORD);
  await page.locator("#signup-confirm").fill(PASSWORD);
  await page.locator("#signup-consent").check();
  await page.getByRole("button", { name: "회원가입" }).click();
  await expect(page).toHaveURL(/\/mypage$/);
  await expect(page.getByText("안녕하세요")).toBeVisible();
  return email;
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.locator("form").getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/mypage$/);
}

export async function logout(page: Page) {
  await page.context().clearCookies();
}

export async function adminLogin(page: Page) {
  await page.goto("/admin/login");
  await page.locator("#admin-email").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.locator("#admin-password").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "관리자 로그인" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("전체 고객")).toBeVisible();
}

/** select 요소 값 변경 (React 제어 컴포넌트) */
export const choose = (page: Page, selector: string, value: string) => page.locator(selector).selectOption(value);

// ───────── 캔버스 (Fabric) ─────────
export async function canvasBox(page: Page) {
  const canvas = page.locator("canvas.upper-canvas");
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  return { ...box, zoom: box.width / 600 };
}

/** 드래그 — 모바일 프로젝트는 터치 이벤트로 */
export async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, steps = 12) {
  if (isMobile(page)) {
    const cdp = await page.context().newCDPSession(page);
    const tp = (x: number, y: number) => [{ x, y, id: 1, radiusX: 1, radiusY: 1, force: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(from.x, from.y) });
    for (let i = 1; i <= steps; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps) });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps });
    await page.mouse.up();
  }
  await page.waitForTimeout(200);
}

/** 브라우저(IndexedDB)에 저장된 디자인 목록 */
export async function localDesigns(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ design: { front: { images: Record<string, number | string | null>[] }; back: { images: Record<string, number | string | null>[] }; shirt_color: string } }[]>((resolve, reject) => {
        const r = indexedDB.open("townart-design-studio");
        r.onsuccess = () => {
          const q = r.result.transaction("designs").objectStore("designs").getAll();
          q.onsuccess = () => resolve(q.result);
          q.onerror = () => reject(q.error);
        };
        r.onerror = () => reject(r.error);
      }),
  );
}

/** 이미지가 인쇄 가능 영역 안에 있는지 (정규화 좌표, 회전 반영) */
export function insideArea(img: { x: number; y: number; width: number; height: number; rotation: number }, area: { l: number; t: number; w: number; h: number }) {
  const W = 600;
  const H = 700;
  const rad = (img.rotation * Math.PI) / 180;
  const w = img.width * W;
  const h = img.height * H;
  const bw = w * Math.abs(Math.cos(rad)) + h * Math.abs(Math.sin(rad));
  const bh = w * Math.abs(Math.sin(rad)) + h * Math.abs(Math.cos(rad));
  const cx = img.x * W;
  const cy = img.y * H;
  const e = 1;
  return cx - bw / 2 >= area.l * W - e && cx + bw / 2 <= (area.l + area.w) * W + e && cy - bh / 2 >= area.t * H - e && cy + bh / 2 <= (area.t + area.h) * H + e;
}
export const AREA = { front: { l: 0.32, t: 0.24, w: 0.36, h: 0.44 }, back: { l: 0.32, t: 0.2, w: 0.36, h: 0.5 } };
