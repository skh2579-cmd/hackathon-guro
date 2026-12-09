"use client";
// 브라우저 → 저장소 직접 업로드: ① 업로드 주소 발급(서버) ② PUT 업로드 ③ 서버에서 실제 바이트 검증 후 DB 기록
import { finishUpload, startUpload } from "@/app/actions/uploads";
import type { AssetType } from "@/generated/prisma/enums";
import type { UploadPurpose } from "@/lib/validations/upload-policy";

export type UploadedAsset = { id: string; filePath: string; originalFilename: string };

export async function uploadFile(file: Blob, filename: string, purpose: UploadPurpose, assetType?: AssetType): Promise<UploadedAsset> {
  const contentType = file.type || "application/octet-stream";
  const start = await startUpload({ purpose, filename, size: file.size, contentType });
  if (!start.ok) throw new Error(start.error);
  const res = await fetch(start.data.upload.url, { method: start.data.upload.method, headers: start.data.upload.headers, body: file });
  if (!res.ok) throw new Error("파일을 업로드하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  const done = await finishUpload({ purpose, key: start.data.key, filename, assetType });
  if (!done.ok) throw new Error(done.error);
  return done.data;
}
