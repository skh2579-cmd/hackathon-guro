"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import { updateMyProfile } from "@/services/profile";

export async function saveProfile(input: { name: string; phone: string; companyName: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateMyProfile(await getCurrentActor(), input);
    revalidatePath("/mypage", "layout");
    return undefined;
  });
}
