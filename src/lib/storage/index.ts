import "server-only";
// 파일 저장소 (spec §11.4 비공개 저장소). PHASE 4: 로컬 디스크. 운영 저장소(Cloudflare R2)는 PHASE 5 에서 같은 인터페이스로 추가.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { assertValidStorageKey, createSignature, verifySignature } from "./signing";

export interface StorageDriver {
  put(key: string, data: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
  /** 만료 시간이 있는 서명된 URL (공개 링크 아님) */
  createSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
}

const DEFAULT_EXPIRES = 60 * 10;

function signingSecret(): string {
  const secret = process.env.STORAGE_SIGNING_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("STORAGE_SIGNING_SECRET 이 설정되지 않았습니다.");
  return secret;
}

/** 로컬 디스크 저장소 — 프로젝트의 .storage/ (git 제외). 개발 전용 */
export function createLocalStorage(root = resolve(process.cwd(), ".storage")): StorageDriver {
  const pathOf = (key: string) => {
    assertValidStorageKey(key);
    const full = resolve(join(root, key));
    if (!full.startsWith(root + sep)) throw new Error("잘못된 파일 경로입니다.");
    return full;
  };
  return {
    async put(key, data) {
      const full = pathOf(key);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, data);
    },
    async get(key) {
      try {
        return new Uint8Array(await readFile(pathOf(key)));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw e;
      }
    },
    async delete(key) {
      await rm(pathOf(key), { force: true });
    },
    async createSignedUrl(key, expiresInSeconds = DEFAULT_EXPIRES) {
      const { expires, signature } = createSignature(signingSecret(), key, Date.now() + expiresInSeconds * 1000);
      // 파일 제공 Route Handler(/api/files)는 서버 업로드가 시작되는 PHASE 5 에서 추가
      return `/api/files/${key}?expires=${expires}&signature=${signature}`;
    },
  };
}

export function verifySignedRequest(key: string, expires: string | null, signature: string | null): boolean {
  if (!expires || !signature) return false;
  return verifySignature(signingSecret(), key, Number(expires), signature);
}

let driver: StorageDriver | null = null;
export function getStorage(): StorageDriver {
  driver ??= createLocalStorage();
  return driver;
}
