import type { ReactNode } from "react";
import { Container } from "./Container";

// 하위 페이지 상단 (K 시안): 작은 영문 라벨 → 한글 세리프 제목 → 설명, 아래 가는 선
type PageHeroProps = {
  /** 영문 페이지 이름 (라벨) */
  title: string;
  /** 한글 제목 — 없으면 영문 이름을 제목으로 */
  lead?: string;
  description?: ReactNode;
};

export function PageHero({ title, lead, description }: PageHeroProps) {
  return (
    <section className="border-b border-primary/10">
      <Container className="flex flex-col gap-6 pt-16 pb-14 md:pt-24 md:pb-20">
        {lead && <p className="eyebrow">{title}</p>}
        <h1 className="font-display text-[2.5rem] leading-[1.25] tracking-[-0.02em] text-primary md:text-6xl">{lead ?? title}</h1>
        {description && <p className="max-w-2xl text-[15px] leading-[1.85] text-sub md:text-base">{description}</p>}
      </Container>
    </section>
  );
}
