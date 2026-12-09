import { Container } from "@/components/common/Container";
import { SectionHeading } from "@/components/common/SectionHeading";
import { STRENGTHS } from "@/constants/company";
import { SITE } from "@/constants/site";

export function Strengths() {
  return (
    <section className="bg-primary py-20 md:py-32">
      <Container className="flex flex-col gap-14">
        <SectionHeading eyebrow="WHY TOWNART" title={`${SITE.nameKo}의 경쟁력`} tone="light" />
        <ol className="grid gap-px bg-secondary/15 sm:grid-cols-2 lg:grid-cols-3">
          {STRENGTHS.map((item, i) => (
            <li key={item.title} className="flex flex-col gap-4 bg-primary p-7 md:p-10">
              <span className="text-sm font-medium tracking-widest text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="flex flex-wrap items-center gap-2 text-xl font-semibold text-secondary md:text-2xl">
                {item.title}
                {item.comingSoon && (
                  <span className="border border-accent px-2 py-0.5 text-[11px] font-medium tracking-wider text-accent">
                    준비 중
                  </span>
                )}
              </h3>
              <p className="text-sm leading-relaxed text-secondary/60 md:text-base">{item.description}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
