"use server";

import type { AssetType } from "@/generated/prisma/enums";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import type { UploadTarget } from "@/lib/storage";
import type { UploadPurpose } from "@/lib/validations/upload-policy";
import { confirmUpload, requestUpload } from "@/services/assets";

export async function startUpload(input: { purpose: UploadPurpose; filename: string; size: number; contentType: string }): Promise<ActionResult<{ key: string; upload: UploadTarget }>> {
  return runAction(async () => requestUpload(await getCurrentActor(), input));
}

export async function finishUpload(input: { purpose: UploadPurpose; key: string; filename: string; assetType?: AssetType }): Promise<ActionResult<{ id: string; filePath: string; originalFilename: string }>> {
  return runAction(async () => {
    const asset = await confirmUpload(await getCurrentActor(), input);
    return { id: asset.id, filePath: asset.filePath, originalFilename: asset.originalFilename };
  });
}
