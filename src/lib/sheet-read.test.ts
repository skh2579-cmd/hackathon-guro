import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { crc32, buildXlsx } from "./xlsx";
import { readCsv, readSheet, readXlsx, SheetReadError } from "./sheet-read";

const enc = new TextEncoder();

/** 엑셀이 실제로 저장하는 방식(DEFLATE 압축 + 공유 문자열)으로 만든 테스트 파일 */
function deflatedXlsx(files: Record<string, string>): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = enc.encode(text);
    const comp = new Uint8Array(deflateRawSync(raw));
    const nameBytes = enc.encode(name);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(8, 8, true);
    local.setUint32(14, crc32(raw), true);
    local.setUint32(18, comp.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, nameBytes.length, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, comp);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(10, 8, true);
    dir.setUint32(16, crc32(raw), true);
    dir.setUint32(20, comp.length, true);
    dir.setUint32(24, raw.length, true);
    dir.setUint16(28, nameBytes.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), nameBytes);
    offset += 30 + nameBytes.length + comp.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, Object.keys(files).length, true);
  end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((n, c) => n + c.length, 0));
  let p = 0;
  for (const c of all) {
    out.set(c, p);
    p += c.length;
  }
  return out;
}

describe("표 파일 읽기", () => {
  it("우리가 만든 .xlsx 를 그대로 다시 읽음", () => {
    const rows = [
      ["주문번호", "받는 분", "우편번호"],
      ["TO-000001", "홍길동 & <주>", "02719"],
    ];
    expect(readXlsx(buildXlsx("시트", rows))).toEqual(rows);
  });

  it("엑셀 저장 형식: 압축 + 공유 문자열 + 숫자 칸 + 빈 칸 + 다른 시트 경로", () => {
    const file = deflatedXlsx({
      "xl/workbook.xml": `<workbook xmlns:r="r"><sheets><sheet name="결과" sheetId="1" r:id="rId7"/></sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId7" Type="worksheet" Target="worksheets/data.xml"/></Relationships>`,
      "xl/sharedStrings.xml": `<sst><si><t>운송장번호</t></si><si><t>수하인명</t></si><si><r><t>홍</t></r><r><t>길동</t></r></si></sst>`,
      "xl/worksheets/data.xml": `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="3"><c r="A3"><v>123456789012</v></c><c r="C3" t="s"><v>2</v></c></row></sheetData></worksheet>`,
    });
    expect(readXlsx(file)).toEqual([["운송장번호", "", "수하인명"], [], ["123456789012", "", "홍길동"]]);
  });

  it("CSV: 따옴표·쉼표·줄바꿈, UTF-8(BOM)과 EUC-KR", () => {
    expect(readCsv(enc.encode('﻿송장,이름\r\n"123,456","a ""b"""\n'))).toEqual([
      ["송장", "이름"],
      ["123,456", 'a "b"'],
    ]);
    // "홍길동" 을 EUC-KR 로 저장한 파일 (한국 엑셀 기본 CSV)
    const eucKr = new Uint8Array([0xc8, 0xab, 0xb1, 0xe6, 0xb5, 0xbf, 0x2c, 0x31]);
    expect(readCsv(eucKr)).toEqual([["홍길동", "1"]]);
  });

  it("형식 안내: .xls·기타 파일·손상된 파일", () => {
    expect(() => readSheet("결과.xls", new Uint8Array(10))).toThrow(".xlsx");
    expect(() => readSheet("결과.pdf", new Uint8Array(10))).toThrow(SheetReadError);
    expect(() => readSheet("결과.xlsx", enc.encode("not a zip"))).toThrow(SheetReadError);
  });
});
