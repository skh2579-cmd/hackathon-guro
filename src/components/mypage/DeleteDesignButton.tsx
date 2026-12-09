"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteServerDesign } from "@/app/actions/designs";

export function DeleteDesignButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        if (!window.confirm("디자인을 삭제할까요? 되돌릴 수 없습니다.")) return;
        setPending(true);
        const res = await deleteServerDesign(id);
        setPending(false);
        if (!res.ok) return window.alert(res.error);
        router.refresh();
      }}
      className="text-xs text-sub hover:text-primary disabled:opacity-40"
    >
      삭제
    </button>
  );
}
