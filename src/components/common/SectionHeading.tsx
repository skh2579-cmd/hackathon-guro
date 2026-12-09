import type { ReactNode } from "react";

// 섹션 제목: 큰 영문 세리프 → 짧은 한글 문장 → 설명 (참고 디자인의 위계)
type SectionHeadingProps = {
  /** 영문 세리프 제목 (문장형 대소문자) */
  en: string;
  /** 한글 요지 한 줄 */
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
      <h2 className={`font-display text-4xl leading-[1.1] md:text-[3.25rem] ${strong}`}>{en}</h2>
      {(title || description) && (
        <div className="flex max-w-xl flex-col gap-3">
          {title && <p className={`text-base font-semibold md:text-lg ${strong}`}>{title}</p>}
          {description && <p className={`text-[15px] leading-[1.8] md:text-base ${muted}`}>{description}</p>}
        </div>
      )}
    </div>
  );
}
