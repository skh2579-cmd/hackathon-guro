import Image from "next/image";
import { Container } from "@/components/common/Container";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SectionHeading } from "@/components/common/SectionHeading";
import { CAPACITY, DTG, DTG_MACHINE } from "@/constants/company";

export function DtgSection() {
  return (
    <>
      <section className="pb-20 md:pb-28">
        <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
          <SectionHeading en="Direct to garment." title="의류에 직접 인쇄하는 DTG" description={DTG.summary} />
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-t-full bg-secondary">
            <Image src="/images/sample/dtg-detail.svg" alt="DTG 인쇄 샘플 이미지" fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
            <SampleBadge className="absolute bottom-6 left-1/2 -translate-x-1/2" />
          </div>
        </Container>
      </section>

      <section className="bg-secondary py-20 md:py-28">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <SectionHeading en="Fine detail, full color." title="DTG 인쇄의 특징" />
          <ul className="grid border-t border-primary/10 sm:grid-cols-2 sm:gap-x-12">
            {DTG.features.map((f) => (
              <li key={f.title} className="flex flex-col gap-2 border-b border-primary/10 py-7">
                <h3 className="text-lg font-semibold text-primary">{f.title}</h3>
                <p className="text-[15px] leading-[1.8] text-sub">{f.description}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container className="grid items-center gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
          <div className="relative order-2 mx-auto aspect-square w-full max-w-[440px] overflow-hidden rounded-full bg-secondary lg:order-1">
            <Image src="/images/sample/dtg-machine.svg" alt={`${DTG_MACHINE.maker} ${DTG_MACHINE.model} 장비 샘플 일러스트`} fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
            <SampleBadge className="absolute bottom-10 left-1/2 -translate-x-1/2" />
          </div>
          <div className="order-1 flex flex-col gap-10 lg:order-2">
            <SectionHeading
              en={`Printed on the ${DTG_MACHINE.model.charAt(0)}${DTG_MACHINE.model.slice(1).toLowerCase()}.`}
              title={`${DTG_MACHINE.maker} ${DTG_MACHINE.model}`}
              description={`${DTG_MACHINE.maker}에서 개발한 DTG 프린터 ${DTG_MACHINE.model}로 인쇄 작업을 진행합니다.`}
            />
            <dl className="grid grid-cols-2 border-t border-primary/10 pt-8">
              <div className="flex flex-col gap-1.5">
                <dt className="order-2 text-xs text-sub md:text-sm">흰색 의류 하루 생산</dt>
                <dd className="order-1 font-display text-3xl text-primary md:text-4xl">{CAPACITY.white}</dd>
              </div>
              <div className="flex flex-col gap-1.5">
                <dt className="order-2 text-xs text-sub md:text-sm">유색 의류 하루 생산</dt>
                <dd className="order-1 font-display text-3xl text-primary md:text-4xl">{CAPACITY.colored}</dd>
              </div>
            </dl>
          </div>
        </Container>
      </section>

      <section className="bg-secondary py-20 md:py-28">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <SectionHeading en="What DTG is best for." title="이런 작업에 적합합니다" />
          <ul className="flex flex-col border-t border-primary/10">
            {DTG.suitableFor.map((item) => (
              <li key={item} className="flex items-center gap-4 border-b border-primary/10 py-5 text-base text-primary md:text-lg">
                <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container>
          <div className="rounded-[1.5rem] border border-primary/10 bg-secondary p-6 md:p-10">
            <p className="mb-2 text-sm font-semibold text-primary">안내</p>
            <p className="text-[15px] leading-[1.8] text-sub">{DTG.notice}</p>
          </div>
        </Container>
      </section>
    </>
  );
}
