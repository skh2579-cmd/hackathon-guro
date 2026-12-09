import { defineConfig, devices } from "@playwright/test";

// 배포 사이트 읽기 전용 점검: npm run test:smoke  (데이터를 쓰지 않는다)
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: /prod-smoke\.spec\.ts/,
  workers: 1,
  timeout: 60_000,
  reporter: [["list"]],
  use: {
    baseURL: process.env.SMOKE_BASE_URL ?? "https://hackathon-guro-alpha.vercel.app",
    channel: "msedge",
    locale: "ko-KR",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Edge"], viewport: { width: 1440, height: 1000 } } },
    { name: "mobile", use: { ...devices["Desktop Edge"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
});
