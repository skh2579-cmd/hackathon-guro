import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildXlsx, crc32 } from "./xlsx";

const dec = new TextDecoder();

describe("엑셀(.xlsx) 만들기", () => {
  it("CRC32 표준값", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("ZIP 구조와 시트 내용 (앞자리 0 유지, 특수문자 처리)", () => {
    const file = buildXlsx("로젠택배", [
      ["주문번호", "받는 분", "전화번호", "우편번호", "주소"],
      ["TO-000001", "홍길동 & <테스트>", "010-1234-5678", "02719", '서울 성북구 정릉로 307 "B201"'],
    ]);
    // 확인용 파일 저장 (XLSX_OUT=경로 로 실행할 때만)
    if (process.env.XLSX_OUT) writeFileSync(process.env.XLSX_OUT, file);

    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50); // 첫 파일 머리
    expect(view.getUint32(file.length - 22, true)).toBe(0x06054b50); // ZIP 끝 표시
    expect(view.getUint16(file.length - 22 + 10, true)).toBe(6); // 파일 6개

    const text = dec.decode(file); // 압축하지 않으므로 XML 이 그대로 들어 있다
    expect(text).toContain('<c r="D2" t="inlineStr"><is><t xml:space="preserve">02719</t></is></c>');
    expect(text).toContain("010-1234-5678");
    expect(text).toContain("홍길동 &amp; &lt;테스트&gt;");
    expect(text).toContain("&quot;B201&quot;");
    expect(text).toContain('<sheet name="로젠택배"');
  });
});
