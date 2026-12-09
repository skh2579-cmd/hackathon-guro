import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { SectionHeading } from "@/components/common/SectionHeading";
import { QuoteCta } from "@/components/home/QuoteCta";
import { BUSINESS_FLOW, SERVICES } from "@/constants/company";

export const metadata: Metadata = { title: "SERVICE" };

export default function ServicePage() {
  return (
    <>
      <PageHero
        eyebrow="SERVICE"
        title="SERVICE"
        description="1장부터 대량 주문까지, 개인부터 기업·브랜드까지 의류 프린팅을 진행합니다."
      />

      <section className="py-20 md:py-28">
        <Container className="flex flex-col gap-12">
          <SectionHeading eyebrow="WHAT WE DO" title="서비스 항목" />
          <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-4 bg-background p-7 md:p-10">
                <span className="text-sm font-medium tracking-widest text-accent">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-xl font-semibold text-primary md:text-2xl">{s.title}</h3>
                <p className="text-sm leading-relaxed text-sub md:text-base">{s.description}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-secondary py-20 md:py-28">
        <Container className="flex flex-col gap-12">
          <SectionHeading
            eyebrow="HOW IT WORKS"
            title="고객 의류에 인쇄만 진행합니다"
            description="투앤아트는 의류를 판매하지 않습니다. 고객이 완제품 의류 또는 재단물을 보내주시면 인쇄 작업을 진행한 뒤 출고합니다."
          />
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BUSINESS_FLOW.map((f) => (
              <li key={f.step} className="flex flex-col gap-3 border-t border-primary pt-6">
                <span className="text-xs font-medium tracking-widest text-accent">{f.step}</span>
                <h3 className="text-lg font-semibold text-primary">{f.title}</h3>
                <p className="text-sm leading-relaxed text-sub">{f.description}</p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-sub">최소 주문 수량 1장 · 주요 영업 지역 서울 및 경기</p>
        </Container>
      </section>

      <QuoteCta />
    </>
  );
}
