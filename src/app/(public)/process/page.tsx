import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { QuoteCta } from "@/components/home/QuoteCta";
import { PROCESS_STEPS } from "@/constants/company";

export const metadata: Metadata = { title: "PROCESS", description: "견적 요청부터 의류 입고, 인쇄, 검수, 출고까지 투앤아트 DTG 프린팅 작업 과정." };

export default function ProcessPage() {
  return (
    <>
      <PageHero title="Process" lead="제작 과정" description="견적 문의부터 출고까지, 투앤아트의 제작 과정을 안내합니다." />

      <section className="py-20 md:py-28">
        <Container>
          <ol className="flex flex-col">
            {PROCESS_STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid gap-4 border-t border-primary/10 py-8 last:border-b md:grid-cols-[96px_1fr_1.5fr] md:items-center md:gap-10 md:py-10"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/15 font-display text-xl text-primary" aria-label={`${i + 1}단계`}>{i + 1}</span>
                <h2 className="text-2xl font-semibold text-primary md:text-3xl">{step.title}</h2>
                <p className="text-sm leading-relaxed text-sub md:text-base">{step.description}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm text-sub">견적이 승인되어도 주문 확정 단계를 거친 뒤 인쇄 작업이 시작됩니다.</p>
        </Container>
      </section>

      <QuoteCta />
    </>
  );
}
