import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { SectionHeading } from "@/components/common/SectionHeading";
import { QuoteCta } from "@/components/home/QuoteCta";
import { BUSINESS_FLOW, SERVICES } from "@/constants/company";

export const metadata: Metadata = { title: "SERVICE", description: "투앤아트 서비스 안내 — 고객 의류 DTG 인쇄, 소량·대량 생산, 서울·경기 지역 대응." };

export default function ServicePage() {
  return (
    <>
      <PageHero
        title="Service"
        lead="서비스 안내"
        description="1장부터 대량 주문까지, 개인부터 기업·브랜드까지 의류 프린팅을 진행합니다."
      />

      <section className="py-20 md:py-28">
        <Container className="flex flex-col gap-12">
          <SectionHeading en="What we print." title="서비스 항목" />
          <ul className="grid border-t border-primary/10 md:grid-cols-2 md:gap-x-16">
            {SERVICES.map((s) => (
              <li key={s.title} className="flex flex-col gap-2 border-b border-primary/10 py-8">
                <h3 className="text-xl font-semibold text-primary">{s.title}</h3>
                <p className="text-[15px] leading-[1.8] text-sub">{s.description}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-secondary py-20 md:py-28">
        <Container className="flex flex-col gap-12">
          <SectionHeading
            en="You bring the shirts, we print."
            title="고객 의류에 인쇄만 진행합니다"
            description="투앤아트는 의류를 판매하지 않습니다. 고객이 완제품 의류 또는 재단물을 보내주시면 인쇄 작업을 진행한 뒤 출고합니다."
          />
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BUSINESS_FLOW.map((f) => (
              <li key={f.step} className="flex flex-col gap-3 rounded-[1.5rem] bg-background p-7">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 font-display text-primary">{Number(f.step)}</span>
                <h3 className="text-lg font-semibold text-primary">{f.title}</h3>
                <p className="text-sm leading-relaxed text-sub">{f.description}</p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-sub">최소 주문 수량은 1장이며, 서울과 경기 지역을 중심으로 작업합니다.</p>
        </Container>
      </section>

      <QuoteCta />
    </>
  );
}
