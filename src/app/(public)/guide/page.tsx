import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { SectionHeading } from "@/components/common/SectionHeading";
import { QuoteCta } from "@/components/home/QuoteCta";
import { PRINT_GUIDE, USAGE_GUIDE } from "@/constants/guide";
import { getSiteSettings } from "@/services/cached";

export const metadata: Metadata = { title: "이용안내", description: "DTG 인쇄 주문 방법, 인쇄 가능 크기(최대 370×470mm), 파일 준비, 배송·교환 안내." };

export default async function GuidePage() {
  const contact = await getSiteSettings();
  return (
    <>
      <PageHero title="Guide" lead="이용안내" description="주문 순서, 인쇄 파일 준비 방법과 결제·배송·교환·환불 안내입니다." />

      <section className="py-16 md:py-24">
        <Container className="flex flex-col gap-14">
          <SectionHeading en="How to order." title="주문 순서" />
          <ol className="grid gap-4 md:grid-cols-3">
            {PRINT_GUIDE.orderSteps.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-3 rounded-3xl bg-secondary p-8">
                <span className="font-display text-3xl text-primary">0{i + 1}</span>
                <h3 className="text-lg font-semibold text-primary">{step.title}</h3>
                <p className="text-sm leading-relaxed text-sub">{step.description}</p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-sub">
            인쇄 파일 보내실 곳{" "}
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="font-semibold text-primary underline">
                {contact.email}
              </a>
            )}{" "}
            · {PRINT_GUIDE.fileNote}
          </p>
        </Container>
      </section>

      <section className="border-t border-primary/10 py-16 md:py-24">
        <Container className="grid gap-14 lg:grid-cols-2">
          <div className="flex flex-col gap-8">
            <SectionHeading en="Print area." title="인쇄 가능 크기" />
            <dl className="grid grid-cols-2 gap-4">
              {PRINT_GUIDE.sides.map((side) => (
                <div key={side} className="flex flex-col gap-2 rounded-3xl border border-primary/10 p-6">
                  <dt className="text-sm text-sub">{side} 인쇄 최대</dt>
                  <dd className="font-display text-2xl text-primary">{PRINT_GUIDE.maxSize}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-sub">{PRINT_GUIDE.doubleSidedExtra}</p>
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-semibold text-primary">인쇄 가능 파일</h3>
              {PRINT_GUIDE.fileTypes.map((f) => (
                <div key={f.label} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="mr-2 text-sub">{f.label}</span>
                  {f.types.map((t) => (
                    <span key={t} className="rounded-full bg-secondary px-3 py-1 font-medium text-primary">
                      {t}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <h3 className="text-base font-semibold text-primary">파일 준비 시 주의사항</h3>
            <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm leading-relaxed text-sub">
              {PRINT_GUIDE.cautions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section className="border-t border-primary/10 py-16 md:py-24">
        <Container className="grid gap-12 md:grid-cols-2">
          {USAGE_GUIDE.map((section) => (
            <div key={section.title} className="flex flex-col gap-4">
              <h2 className="text-lg font-semibold text-primary md:text-xl">{section.title}</h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-sub">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </Container>
      </section>

      <QuoteCta />
    </>
  );
}
