"use client";

import { useEffect } from "react";
import { PRINT_SIDES, type PrintSide } from "@/constants/design-studio";

type PreviewModalProps = {
  urls: Record<PrintSide, string | null>;
  onClose: () => void;
};

export function PreviewModal({ urls, onClose }: PreviewModalProps) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="디자인 미리보기" className="fixed inset-0 z-50 flex flex-col bg-primary/95" onClick={onClose}>
      <div className="flex items-center justify-between px-5 py-4 text-secondary md:px-10">
        <p className="font-display text-xl text-secondary">Preview</p>
        <button type="button" onClick={onClose} className="h-10 rounded-full border border-secondary/30 px-4 text-sm">
          닫기 ✕
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-y-auto px-5 pb-10 md:px-10" onClick={(e) => e.stopPropagation()}>
        <div className="grid w-full max-w-4xl gap-6 sm:grid-cols-2">
          {PRINT_SIDES.map((side) => (
            <figure key={side.id} className="flex flex-col gap-3">
              {urls[side.id] ? (
                // Blob object URL 이라 next/image 최적화 대상이 아님
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls[side.id]!} alt={`${side.labelKo} 미리보기`} className="w-full rounded-[1.5rem] bg-secondary" />
              ) : (
                <div className="flex aspect-[6/7] items-center justify-center bg-secondary/10 text-sm text-secondary/60">미리보기 없음</div>
              )}
              <figcaption className="text-center text-sm tracking-[0.2em] text-secondary">
                {side.label} · {side.labelKo}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
