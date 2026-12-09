// 디자인 저장소 — PHASE 3: 브라우저 IndexedDB (같은 브라우저에서만 유지).
// PHASE 4 에서 같은 DesignRepository 인터페이스로 DB/서버 저장소를 구현해 교체한다.
// 원본 이미지 / 앞·뒷면 미리보기 / 디자인 JSON 을 분리 저장한다 (spec §6.9).

import { parseDesignData } from "@/lib/design-studio/serialize";
import type { DesignAsset, DesignData, SavedDesign } from "@/types/design";

export interface DesignRepository {
  list(): Promise<SavedDesign[]>;
  get(designId: string): Promise<SavedDesign | null>;
  /** 디자인 JSON + 미리보기 + 사용된 원본 이미지를 저장. 기존 레코드면 created_at 유지 */
  save(input: { design: DesignData; assets: DesignAsset[]; frontPreview: Blob | null; backPreview: Blob | null }): Promise<SavedDesign>;
  remove(designId: string): Promise<void>;
  getAssets(ids: string[]): Promise<DesignAsset[]>;
}

const DB_NAME = "townart-design-studio";
const DB_VERSION = 1;
const DESIGNS = "designs";
const ASSETS = "assets";

type DesignRecord = SavedDesign & { id: string; asset_ids: string[] };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("이 브라우저에서는 디자인 저장을 사용할 수 없습니다."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DESIGNS)) db.createObjectStore(DESIGNS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(ASSETS)) db.createObjectStore(ASSETS, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("저장소를 열 수 없습니다."));
  });
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("저장이 취소되었습니다."));
  });
}

function toSaved(record: DesignRecord): SavedDesign | null {
  const design = parseDesignData(record.design);
  if (!design) return null; // 손상된 레코드는 불러오지 않음
  return {
    design,
    front_preview: record.front_preview ?? null,
    back_preview: record.back_preview ?? null,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

function usedAssetIds(design: DesignData): string[] {
  return [...new Set([...design.front.images, ...design.back.images].map((i) => i.asset_id))];
}

export const localDesignRepository: DesignRepository = {
  async list() {
    const db = await openDb();
    const records = await request(db.transaction(DESIGNS).objectStore(DESIGNS).getAll() as IDBRequest<DesignRecord[]>);
    db.close();
    return records
      .map(toSaved)
      .filter((d): d is SavedDesign => d !== null)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  async get(designId) {
    const db = await openDb();
    const record = await request(db.transaction(DESIGNS).objectStore(DESIGNS).get(designId) as IDBRequest<DesignRecord | undefined>);
    db.close();
    return record ? toSaved(record) : null;
  },

  async save({ design, assets, frontPreview, backPreview }) {
    const db = await openDb();
    const tx = db.transaction([DESIGNS, ASSETS], "readwrite");
    const designs = tx.objectStore(DESIGNS);
    const assetStore = tx.objectStore(ASSETS);

    const prev = (await request(designs.get(design.design_id) as IDBRequest<DesignRecord | undefined>)) ?? null;
    const now = new Date().toISOString();
    const assetIds = usedAssetIds(design);
    const record: DesignRecord = {
      id: design.design_id,
      design,
      asset_ids: assetIds,
      front_preview: frontPreview,
      back_preview: backPreview,
      created_at: prev?.created_at ?? now,
      updated_at: now,
    };
    designs.put(record);
    for (const asset of assets) {
      if (assetIds.includes(asset.id)) assetStore.put(asset);
    }
    // 이전 버전에서만 쓰이던 원본 이미지는 정리
    for (const oldId of prev?.asset_ids ?? []) {
      if (!assetIds.includes(oldId)) assetStore.delete(oldId);
    }
    await done(tx);
    db.close();
    return toSaved(record)!;
  },

  async remove(designId) {
    const db = await openDb();
    const tx = db.transaction([DESIGNS, ASSETS], "readwrite");
    const designs = tx.objectStore(DESIGNS);
    const record = await request(designs.get(designId) as IDBRequest<DesignRecord | undefined>);
    designs.delete(designId);
    for (const id of record?.asset_ids ?? []) tx.objectStore(ASSETS).delete(id);
    await done(tx);
    db.close();
  },

  async getAssets(ids) {
    const db = await openDb();
    const store = db.transaction(ASSETS).objectStore(ASSETS);
    const results = await Promise.all(ids.map((id) => request(store.get(id) as IDBRequest<DesignAsset | undefined>)));
    db.close();
    return results.filter((a): a is DesignAsset => a !== undefined);
  },
};
