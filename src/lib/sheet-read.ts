import "server-only";
// 표 파일 읽기 (.xlsx 첫 번째 시트, .csv) → 글자 2차원 배열
// 택배사 결과 파일에서 송장번호를 가져오는 용도. 외부 패키지 없이 ZIP(STORE/DEFLATE) + XML 을 직접 읽는다.
import { inflateRawSync } from "node:zlib";

const utf8 = new TextDecoder("utf-8");

export class SheetReadError extends Error {}

// ---- ZIP ----

function unzip(buf: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  // 끝에서 EOCD(0x06054b50) 찾기 (주석이 있을 수 있어 뒤에서부터)
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new SheetReadError("엑셀(.xlsx) 파일이 아니거나 손상되었습니다.");
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const files = new Map<string, Uint8Array>();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new SheetReadError("엑셀 파일 구조를 읽을 수 없습니다.");
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    const name = utf8.decode(buf.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const start = localOffset + 30 + localNameLen + localExtraLen;
    const raw = buf.subarray(start, start + compSize);
    if (method === 0) files.set(name, raw);
    else if (method === 8) files.set(name, new Uint8Array(inflateRawSync(raw)));
    // 그 밖의 압축 방식은 xlsx 에서 쓰이지 않음 — 건너뜀
  }
  return files;
}

// ---- XML (필요한 부분만) ----

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");

/** <t> 안의 글자를 모두 이어 붙임 (서식이 섞인 글자 <r><t>..</t></r> 포함) */
const textOf = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join("");

function colIndex(ref: string): number {
  const letters = ref.replace(/[^A-Z]/gi, "").toUpperCase();
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function firstSheetPath(files: Map<string, Uint8Array>): string {
  const workbook = files.get("xl/workbook.xml");
  const rels = files.get("xl/_rels/workbook.xml.rels");
  if (workbook && rels) {
    const rid = utf8.decode(workbook).match(/<sheet\b[^>]*\br:id="([^"]+)"/)?.[1];
    const target = rid && utf8.decode(rels).match(new RegExp(`<Relationship\\b[^>]*Id="${rid}"[^>]*Target="([^"]+)"`))?.[1];
    if (target) return target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
  }
  return "xl/worksheets/sheet1.xml";
}

export function readXlsx(buf: Uint8Array): string[][] {
  const files = unzip(buf);
  const sheet = files.get(firstSheetPath(files));
  if (!sheet) throw new SheetReadError("엑셀 파일에서 시트를 찾을 수 없습니다.");
  const sharedXml = files.get("xl/sharedStrings.xml");
  const shared = sharedXml ? [...utf8.decode(sharedXml).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1])) : [];

  const rows: string[][] = [];
  for (const rowMatch of utf8.decode(sheet).matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const rowNum = Number(rowMatch[1].match(/\br="(\d+)"/)?.[1] ?? rows.length + 1);
    const row: string[] = [];
    let next = 0;
    for (const c of rowMatch[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const body = c[2] ?? "";
      const ref = attrs.match(/\br="([A-Z]+)\d+"/i)?.[1];
      const idx = ref ? colIndex(ref) : next;
      next = idx + 1;
      const type = attrs.match(/\bt="([^"]+)"/)?.[1];
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let value = "";
      if (type === "s") value = shared[Number(v)] ?? "";
      else if (type === "inlineStr") value = textOf(body);
      else if (v !== undefined) value = unescapeXml(v);
      row[idx] = value;
    }
    rows[rowNum - 1] = Array.from(row, (x) => x ?? "");
  }
  return Array.from(rows, (r) => r ?? []);
}

// ---- CSV ----

/** UTF-8 이 아니면 EUC-KR(한국 엑셀·택배 프로그램 기본)로 읽는다 */
function decodeText(buf: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("euc-kr").decode(buf);
  }
}

export function readCsv(buf: Uint8Array): string[][] {
  const text = decodeText(buf);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** 파일 이름으로 형식을 골라 읽기. .xls(옛 엑셀 형식)는 지원하지 않음 */
export function readSheet(filename: string, buf: Uint8Array): string[][] {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) return readCsv(buf);
  if (lower.endsWith(".xlsx")) return readXlsx(buf);
  if (lower.endsWith(".xls")) throw new SheetReadError("옛 엑셀 형식(.xls)은 읽을 수 없습니다. 엑셀에서 '다른 이름으로 저장 → Excel 통합 문서(.xlsx)'로 저장한 뒤 올려 주세요.");
  throw new SheetReadError(".xlsx 또는 .csv 파일을 올려 주세요.");
}
