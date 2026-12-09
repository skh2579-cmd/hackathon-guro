import { defineConfig, devices } from "@playwright/test";

// E2E 테스트 — scripts/e2e.mjs 가 임시 스키마·테스트 서버를 준비한 뒤 실행한다 (npm run test:e2e).
// 브라우저는 PC 에 설치된 Microsoft Edge 를 사용 (별도 다운로드 없음).
export default defineConfig({
  testDir: "tests/e2e",
  testIgnore: /prod-smoke/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3100",
    channel: "msedge",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Edge"], viewport: { width: 1440, height: 1000 } } },
    {
      name: "mobile",
      use: { ...devices["Desktop Edge"], viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
  ],
});
