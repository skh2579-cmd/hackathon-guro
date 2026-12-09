import "server-only";
// 파일 저장소 (spec §11.4 비공개 저장소 + 서명된 URL)
// - Supabase Storage: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY 가 있으면 사용 (운영)
// - 로컬 디스크(.storage/): 키가 없는 개발 환경에서만 사용
// 파일은 브라우저 → 저장소로 직접 업로드한다 (서버 요청 크기 제한 회피). 업로드 후 서버가 실제 바이트를 검증한다.
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { assertValidStorageKey, createSignature, verifySignature } from "./signing";

export type UploadTarget = { url: string; method: "PUT"; headers: Record<string, string> };

export interface StorageDriver {
  readonly kind: "supabase" | "local";
  /** 브라우저가 파일을 직접 올릴 수 있는 1회용 업로드 주소 */
  createUploadTarget(key: string, contentType: string): Promise<UploadTarget>;
  /** 파일 크기 (없으면 null) */
  size(key: string): Promise<number | null>;
  /** 파일 앞부분 바이트 (형식 검증용) */
  readHeader(key: string, length?: number): Promise<Uint8Array | null>;
  delete(keys: string[]): Promise<void>;
  /** 만료 시간이 있는 서명된 다운로드 URL */
  createSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
}

const DEFAULT_EXPIRES = 60 * 10;
const UPLOAD_EXPIRES = 60 * 30;

function signingSecret(): string {
  const secret = process.env.STORAGE_SIGNING_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("STORAGE_SIGNING_SECRET 이 설정되지 않았습니다.");
  return secret;
}

// ───────────────────────── Supabase Storage ─────────────────────────

function createSupabaseStorage(baseUrl: string, serviceKey: string, bucket: string): StorageDriver {
  const api = `${baseUrl.replace(/\/$/, "")}/storage/v1`;
  // 새 형식 비밀 키(sb_secret_)는 apikey 헤더만, 기존 JWT service_role 키는 Authorization 도 함께
  const auth: Record<string, string> = serviceKey.startsWith("sb_secret_") ? { apikey: serviceKey } : { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey };
  const path = (key: string) => {
    assertValidStorageKey(key);
    return `${encodeURIComponent(bucket)}/${key.split("/").map(encodeURIComponent).join("/")}`;
  };
  const fail = async (res: Response, action: string) => {
    throw new Error(`Storage ${action} 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  };

  return {
    kind: "supabase",
    async createUploadTarget(key, contentType) {
      const res = await fetch(`${api}/object/upload/sign/${path(key)}`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: "{}" });
      if (!res.ok) await fail(res, "업로드 주소 생성");
      const { url } = (await res.json()) as { url: string };
      return { url: `${api}${url}`, method: "PUT", headers: { "Content-Type": contentType, "x-upsert": "false" } };
    },
    async size(key) {
      const res = await fetch(`${api}/object/${path(key)}`, { method: "HEAD", headers: auth });
      if (res.status === 404 || res.status === 400) return null;
      if (!res.ok) await fail(res, "조회");
      const len = Number(res.headers.get("content-length"));
      return Number.isFinite(len) ? len : null;
    },
    async readHeader(key, length = 16) {
      const res = await fetch(`${api}/object/${path(key)}`, { headers: { ...auth, Range: `bytes=0-${length - 1}` } });
      if (res.status === 404 || res.status === 400) return null;
      if (!res.ok) await fail(res, "읽기");
      // Range 를 무시하는 경우에도 앞부분만 읽고 연결 종료
      const reader = res.body!.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (total < length) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        total += value.length;
      }
      await reader.cancel().catch(() => {});
      const out = new Uint8Array(Math.min(total, length));
      let offset = 0;
      for (const c of chunks) {
        out.set(c.subarray(0, out.length - offset), offset);
        offset += c.length;
        if (offset >= out.length) break;
      }
      return out;
    },
    async delete(keys) {
      if (keys.length === 0) return;
      keys.forEach(assertValidStorageKey);
      const res = await fetch(`${api}/object/${encodeURIComponent(bucket)}`, {
        method: "DELETE",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: keys }),
      });
      if (!res.ok) await fail(res, "삭제");
    },
    async createSignedUrl(key, expiresInSeconds = DEFAULT_EXPIRES) {
      const res = await fetch(`${api}/object/sign/${path(key)}`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn: expiresInSeconds }),
      });
      if (!res.ok) await fail(res, "서명 URL 생성");
      const { signedURL } = (await res.json()) as { signedURL: string };
      return `${api}${signedURL}`;
    },
  };
}

// ───────────────────────── 로컬 디스크 (개발용) ─────────────────────────

export const LOCAL_STORAGE_ROOT = resolve(/*turbopackIgnore: true*/ process.cwd(), ".storage");

export function localPathOf(key: string, root = LOCAL_STORAGE_ROOT) {
  assertValidStorageKey(key);
  const full = resolve(/*turbopackIgnore: true*/ join(root, key));
  if (!full.startsWith(root + sep)) throw new Error("잘못된 파일 경로입니다.");
  return full;
}

function signedLocalUrl(route: "upload" | "file", key: string, expiresInSeconds: number) {
  const { expires, signature } = createSignature(signingSecret(), `${route}/${key}`, Date.now() + expiresInSeconds * 1000);
  const q = new URLSearchParams({ key, expires: String(expires), signature });
  return `/api/storage/${route}?${q}`;
}

/** 로컬 업로드·다운로드 Route Handler 의 서명 검증 */
export function verifyLocalRequest(route: "upload" | "file", key: string | null, expires: string | null, signature: string | null) {
  if (!key || !expires || !signature) return false;
  return verifySignature(signingSecret(), `${route}/${key}`, Number(expires), signature);
}

export function createLocalStorage(root = LOCAL_STORAGE_ROOT): StorageDriver {
  return {
    kind: "local",
    async createUploadTarget(key, contentType) {
      return { url: signedLocalUrl("upload", key, UPLOAD_EXPIRES), method: "PUT", headers: { "Content-Type": contentType } };
    },
    async size(key) {
      try {
        return (await stat(localPathOf(key, root))).size;
      } catch {
        return null;
      }
    },
    async readHeader(key, length = 16) {
      try {
        return new Uint8Array(await readFile(localPathOf(key, root))).slice(0, length);
      } catch {
        return null;
      }
    },
    async delete(keys) {
      await Promise.all(keys.map((k) => rm(localPathOf(k, root), { force: true })));
    },
    async createSignedUrl(key, expiresInSeconds = DEFAULT_EXPIRES) {
      return signedLocalUrl("file", key, expiresInSeconds);
    },
  };
}

export async function writeLocalFile(key: string, data: Uint8Array) {
  const full = localPathOf(key);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data, { flag: "wx" }); // 덮어쓰기 금지
}

export async function readLocalFile(key: string) {
  return new Uint8Array(await readFile(localPathOf(key)));
}

// ───────────────────────── 선택 ─────────────────────────

/** 서버 전용 키 형식: 새 비밀 키(sb_secret_…) 또는 기존 service_role JWT(eyJ…) */
export function isServiceKeyFormat(key: string): boolean {
  return /^sb_secret_[A-Za-z0-9_-]{10,}$/.test(key) || /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key);
}

let warned = false;
function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "townart-private";
  if (!url || !key) return null;
  if (!isServiceKeyFormat(key)) {
    if (!warned) console.warn("[storage] SUPABASE_SERVICE_ROLE_KEY 형식이 올바르지 않습니다 (sb_secret_… 또는 service_role JWT 필요). Supabase Storage 를 사용하지 않습니다.");
    warned = true;
    return null;
  }
  return { url, key, bucket };
}

/** 업로드 가능 여부 — 운영에서 Supabase 키가 없으면 업로드 UI 를 숨긴다 */
export function isStorageAvailable(): boolean {
  return Boolean(supabaseConfig()) || process.env.NODE_ENV !== "production";
}

let driver: StorageDriver | null = null;
export function getStorage(): StorageDriver {
  if (driver) return driver;
  const sb = supabaseConfig();
  if (sb) driver = createSupabaseStorage(sb.url, sb.key, sb.bucket);
  else if (process.env.NODE_ENV !== "production") driver = createLocalStorage();
  else throw new Error("파일 저장소가 설정되지 않았습니다.");
  return driver;
}
