import { Container } from "@/components/common/Container";
import { SectionHeading } from "@/components/common/SectionHeading";
import { STRENGTHS } from "@/constants/company";
import { SITE } from "@/constants/site";

// 경쟁력 — 순서가 있는 내용이 아니므로 번호 없이, 가는 선으로 나눈 2열 목록
export function Strengths() {
  return (
    <section className="py-20 md:py-32">
      <Container className="grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
        <SectionHeading en="Why people print with us." title={`${SITE.nameKo}의 경쟁력`} className="lg:sticky lg:top-32 lg:self-start" />
        <ul className="grid border-t border-primary/10 sm:grid-cols-2 sm:gap-x-12">
          {STRENGTHS.map((item) => (
            <li key={item.title} className="flex flex-col gap-2 border-b border-primary/10 py-7">
              <h3 className="text-lg font-semibold text-primary">{item.title}</h3>
              <p className="text-sm leading-[1.8] text-sub md:text-[15px]">{item.description}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
