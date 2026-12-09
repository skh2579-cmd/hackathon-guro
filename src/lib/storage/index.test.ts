import { describe, expect, it } from "vitest";
import { isServiceKeyFormat } from "./index";

describe("Supabase 서버 키 형식", () => {
  it("새 비밀 키·기존 service_role JWT 허용", () => {
    expect(isServiceKeyFormat("sb_secret_abcdefghijklmnop123")).toBe(true);
    expect(isServiceKeyFormat("eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig_nature-1")).toBe(true);
  });
  it.each(["https://abcd.supabase.co", "sb_publishable_abcdefghijk", "", "eyJonlyonepart"])("거부: %s", (k) => {
    expect(isServiceKeyFormat(k)).toBe(false);
  });
});
