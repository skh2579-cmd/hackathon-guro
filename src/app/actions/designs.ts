"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import { getStorage } from "@/lib/storage";
import { getDesignAssetUrls } from "@/services/assets";
import { deleteDesign, getDesign, listMyDesigns, saveDesign, type DesignInput } from "@/services/designs";
import type { SideDesign } from "@/types/design";

export type ServerDesignSummary = {
  id: string;
  designNumber: string;
  shirtColor: string;
  imageCount: number;
  updatedAt: string;
  previewUrl: string | null;
};

export async function saveDesignToServer(input: DesignInput, designId?: string): Promise<ActionResult<{ id: string; designNumber: string }>> {
  return runAction(async () => {
    const saved = await saveDesign(await getCurrentActor(), input, designId);
    revalidatePath("/mypage/designs");
    return { id: saved.id, designNumber: saved.designNumber };
  });
}

export async function listServerDesigns(): Promise<ActionResult<ServerDesignSummary[]>> {
  return runAction(async () => {
    const designs = await listMyDesigns(await getCurrentActor());
    const storage = getStorage();
    return Promise.all(
      designs.map(async (d) => ({
        id: d.id,
        designNumber: d.designNumber,
        shirtColor: d.shirtColor,
        imageCount: (d.frontDesignJson as SideDesign).images.length + (d.backDesignJson as SideDesign).images.length,
        updatedAt: d.updatedAt.toISOString(),
        previewUrl: d.frontPreviewPath ? await storage.createSignedUrl(d.frontPreviewPath, 600).catch(() => null) : null,
      })),
    );
  });
}

/** 편집기에서 서버 디자인 불러오기 — 디자인 JSON + 원본 이미지 서명 URL */
export async function loadServerDesign(id: string): Promise<
  ActionResult<{ id: string; designNumber: string; shirtType: string; shirtColor: string; status: string; front: SideDesign; back: SideDesign; assets: { id: string; url: string; originalFilename: string }[] }>
> {
  return runAction(async () => {
    const actor = await getCurrentActor();
    const d = await getDesign(actor, id);
    const assets = (await getDesignAssetUrls(actor, id)).filter((a) => a.assetType === "original");
    return {
      id: d.id,
      designNumber: d.designNumber,
      shirtType: d.shirtType,
      shirtColor: d.shirtColor,
      status: d.status,
      front: d.frontDesignJson as SideDesign,
      back: d.backDesignJson as SideDesign,
      assets: assets.map((a) => ({ id: a.id, url: a.url, originalFilename: a.originalFilename })),
    };
  });
}

export async function deleteServerDesign(id: string): Promise<ActionResult> {
  return runAction(async () => {
    await deleteDesign(await getCurrentActor(), id);
    revalidatePath("/mypage/designs");
    return undefined;
  });
}
