import type { ReactNode } from "react";

// 섹션 제목 (K 시안): 가는 선이 붙은 작은 영문 라벨 → 한글 세리프 제목 → 설명
// title 이 없으면 영문(en)을 세리프 제목으로 쓴다.
type SectionHeadingProps = {
  /** 영문 — title 이 있으면 작은 라벨, 없으면 제목 */
  en: string;
  /** 한글 제목 */
  title?: ReactNode;
  description?: ReactNode;
  tone?: "dark" | "light";
  className?: string;
};

export function SectionHeading({ en, title, description, tone = "dark", className = "" }: SectionHeadingProps) {
  const strong = tone === "dark" ? "text-primary" : "text-secondary";
  const muted = tone === "dark" ? "text-sub" : "text-secondary/60";
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {title ? (
        <>
          <p className={`eyebrow ${tone === "light" ? "!text-secondary/60" : ""}`}>{en.replace(/\.$/, "")}</p>
          <h2 className={`font-display text-[2rem] leading-[1.35] tracking-[-0.02em] md:text-[2.625rem] ${strong}`}>{title}</h2>
        </>
      ) : (
        <h2 className={`font-display text-4xl leading-[1.15] md:text-5xl ${strong}`}>{en}</h2>
      )}
      {description && <p className={`max-w-xl text-[15px] leading-[1.85] md:text-base ${muted}`}>{description}</p>}
    </div>
  );
}
