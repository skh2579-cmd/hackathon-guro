import Image from "next/image";
import { Container } from "@/components/common/Container";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SectionHeading } from "@/components/common/SectionHeading";
import { CAPACITY, DTG, DTG_MACHINE } from "@/constants/company";

export function DtgSection() {
  return (
    <>
      <section className="py-20 md:py-28">
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <SectionHeading eyebrow="DTG PRINT" title="Direct To Garment" description={DTG.summary} />
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary">
            <Image
              src="/images/sample/dtg-detail.svg"
              alt="DTG 인쇄 샘플 이미지"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <SampleBadge className="absolute top-4 left-4" />
          </div>
        </Container>
      </section>

      <section className="bg-secondary py-20 md:py-28">
        <Container className="flex flex-col gap-12">
          <SectionHeading eyebrow="FEATURES" title="DTG 인쇄의 특징" />
          <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {DTG.features.map((f, i) => (
              <li key={f.title} className="flex flex-col gap-4 bg-secondary p-7 md:p-9">
                <span className="text-sm font-medium tracking-widest text-accent">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-lg font-semibold text-primary md:text-xl">{f.title}</h3>
                <p className="text-sm leading-relaxed text-sub md:text-base">{f.description}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative order-2 aspect-[4/3] w-full overflow-hidden bg-secondary lg:order-1">
            <Image
              src="/images/sample/dtg-machine.svg"
              alt={`${DTG_MACHINE.maker} ${DTG_MACHINE.model} 장비 샘플 일러스트`}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <SampleBadge className="absolute top-4 left-4" />
          </div>
          <div className="order-1 flex flex-col gap-8 lg:order-2">
            <SectionHeading
              eyebrow="EQUIPMENT"
              title={DTG_MACHINE.model}
              description={`${DTG_MACHINE.maker}에서 개발한 DTG 프린터 ${DTG_MACHINE.model}로 인쇄 작업을 진행합니다.`}
            />
            <dl className="grid grid-cols-2 border-t border-line pt-8">
              <div className="flex flex-col gap-2">
                <dt className="order-2 text-xs text-sub md:text-sm">흰색 의류 · 일일 생산</dt>
                <dd className="order-1 text-2xl font-semibold text-primary md:text-3xl">{CAPACITY.white}</dd>
              </div>
              <div className="flex flex-col gap-2">
                <dt className="order-2 text-xs text-sub md:text-sm">유색 의류 · 일일 생산</dt>
                <dd className="order-1 text-2xl font-semibold text-primary md:text-3xl">{CAPACITY.colored}</dd>
              </div>
            </dl>
          </div>
        </Container>
      </section>

      <section className="bg-primary py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <SectionHeading eyebrow="BEST FOR" title="이런 작업에 적합합니다" tone="light" />
          <ul className="flex flex-col">
            {DTG.suitableFor.map((item) => (
              <li key={item} className="flex items-center gap-4 border-b border-secondary/15 py-5 text-base text-secondary md:text-lg">
                <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container>
          <div className="border border-line bg-secondary p-6 md:p-10">
            <p className="mb-2 text-sm font-semibold text-primary">안내</p>
            <p className="text-sm leading-relaxed text-sub md:text-base">{DTG.notice}</p>
          </div>
        </Container>
      </section>
    </>
  );
}
