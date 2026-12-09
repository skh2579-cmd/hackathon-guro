import type { ReactNode } from "react";
import { Container } from "./Container";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  description?: ReactNode;
};

// 하위 페이지 상단 타이틀 영역
export function PageHero({ eyebrow, title, description }: PageHeroProps) {
  return (
    <section className="border-b border-line bg-secondary">
      <Container className="flex flex-col gap-5 py-16 md:py-24 lg:py-28">
        <p className="text-xs font-medium tracking-[0.3em] text-accent">{eyebrow}</p>
        <h1 className="text-4xl font-semibold tracking-tight text-primary md:text-6xl lg:text-7xl">{title}</h1>
        {description && <p className="max-w-2xl text-base leading-relaxed text-sub md:text-lg">{description}</p>}
      </Container>
    </section>
  );
}
