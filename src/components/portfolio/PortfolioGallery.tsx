"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { SampleBadge } from "@/components/common/SampleBadge";
import type { PortfolioItem } from "@/constants/portfolio";

type PortfolioGalleryProps = {
  items: readonly PortfolioItem[];
  categories: readonly string[];
};

const ALL = "전체";

export function PortfolioGallery({ items, categories }: PortfolioGalleryProps) {
  const [category, setCategory] = useState<string>(ALL);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const filtered = category === ALL ? items : items.filter((item) => item.category === category);
  const current = openIndex !== null ? filtered[openIndex] : null;

  const close = () => setOpenIndex(null);
  const step = (dir: 1 | -1) =>
    setOpenIndex((i) => (i === null ? i : (i + dir + filtered.length) % filtered.length));

  // 확대 보기: ESC 닫기, 좌우 화살표 이동, 배경 스크롤 잠금
  useEffect(() => {
    if (openIndex === null) return;
    const count = filtered.length;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIndex(null);
      if (e.key === "ArrowRight") setOpenIndex((i) => (i === null ? i : (i + 1) % count));
      if (e.key === "ArrowLeft") setOpenIndex((i) => (i === null ? i : (i - 1 + count) % count));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openIndex, filtered.length]);

  return (
    <div className="flex flex-col gap-10">
      <div role="tablist" aria-label="작업 유형" className="flex flex-wrap gap-2">
        {[ALL, ...categories].map((c) => {
          const active = c === category;
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setCategory(c);
                setOpenIndex(null);
              }}
              className={`h-10 border px-5 text-sm transition-colors ${
                active ? "border-primary bg-primary text-secondary" : "border-line bg-secondary text-sub hover:border-primary hover:text-primary"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <p className="py-20 text-center text-sub">등록된 작업 사례가 없습니다.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setOpenIndex(i)}
                className="group flex w-full flex-col gap-3 text-left"
                aria-label={`${item.title} 크게 보기`}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] bg-secondary">
                  <Image
                    src={item.image}
                    unoptimized={item.image.startsWith("/api/")}
                    alt={item.title}
                    fill
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {item.isSample && <SampleBadge className="absolute bottom-4 left-4" />}
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-xs text-accent">{item.category}</p>
                  <p className="text-sm font-medium text-primary md:text-base">{item.title}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          className="fixed inset-0 z-50 flex flex-col bg-primary/95"
          onClick={close}
        >
          <div className="flex items-center justify-between px-5 py-4 text-secondary md:px-10">
            <p className="text-sm text-secondary/60">
              {(openIndex ?? 0) + 1} / {filtered.length}
            </p>
            <button type="button" onClick={close} className="rounded-full h-10 px-2 text-sm tracking-wider" aria-label="닫기">
              닫기 ✕
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-14 md:px-24" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-full max-h-[75vh] w-full max-w-3xl">
              <Image src={current.image} alt={current.title} fill sizes="100vw" className="object-contain" unoptimized={current.image.startsWith("/api/")} />
            </div>
            {filtered.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="이전 이미지"
                  className="absolute top-1/2 left-2 h-12 w-12 -translate-y-1/2 text-2xl text-secondary md:left-6"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="다음 이미지"
                  className="absolute top-1/2 right-2 h-12 w-12 -translate-y-1/2 text-2xl text-secondary md:right-6"
                >
                  →
                </button>
              </>
            )}
          </div>

          <div className="flex flex-col gap-1 px-5 py-6 text-secondary md:px-10" onClick={(e) => e.stopPropagation()}>
            <p className="flex items-center gap-3 text-xs text-accent">
              {current.category}
              {current.isSample && <SampleBadge />}
            </p>
            <p className="text-lg font-semibold">{current.title}</p>
            <p className="text-sm text-secondary/60">{current.description}</p>
          </div>
        </div>
      )}
    </div>
  );
}
