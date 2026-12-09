import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { QuoteCta } from "@/components/home/QuoteCta";
import { PROCESS_STEPS } from "@/constants/company";

export const metadata: Metadata = { title: "PROCESS" };

export default function ProcessPage() {
  return (
    <>
      <PageHero eyebrow="PROCESS" title="PROCESS" description="견적 문의부터 출고까지, 투앤아트의 제작 과정을 안내합니다." />

      <section className="py-20 md:py-28">
        <Container>
          <ol className="flex flex-col">
            {PROCESS_STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid gap-3 border-t border-line py-8 last:border-b md:grid-cols-[180px_1fr_1.5fr] md:items-center md:gap-10 md:py-10"
              >
                <span className="text-sm font-medium tracking-widest text-accent">STEP {String(i + 1).padStart(2, "0")}</span>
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
