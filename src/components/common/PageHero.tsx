import type { ReactNode } from "react";
import { Container } from "./Container";

// 하위 페이지 상단: 영문 세리프 제목 + 화면을 가로지르는 가는 선 + 한글 설명
type PageHeroProps = {
  title: string;
  lead?: string;
  description?: ReactNode;
};

export function PageHero({ title, lead, description }: PageHeroProps) {
  return (
    <section className="pt-16 md:pt-24">
      <Container>
        <h1 className="font-display text-5xl leading-none text-primary md:text-7xl lg:text-[5.5rem]">{title}</h1>
      </Container>
      <div className="mt-10 border-t border-primary/10 md:mt-14" />
      {(lead || description) && (
        <Container className="flex flex-col gap-3 py-10 md:py-12">
          {lead && <p className="text-base font-semibold text-primary md:text-lg">{lead}</p>}
          {description && <p className="max-w-2xl text-[15px] leading-[1.8] text-sub md:text-base">{description}</p>}
        </Container>
      )}
    </section>
  );
}
