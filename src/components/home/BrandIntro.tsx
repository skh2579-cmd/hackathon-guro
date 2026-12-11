import Image from "next/image";
import { Container } from "@/components/common/Container";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SectionHeading } from "@/components/common/SectionHeading";
import { SITE } from "@/constants/site";
import { ABOUT_US } from "@/constants/business";

export function BrandIntro() {
  return (
    <section className="py-20 md:py-32">
      <Container className="grid items-center gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <div className="relative order-2 mx-auto aspect-square w-full max-w-[460px] overflow-hidden rounded-full bg-secondary lg:order-1">
          <Image src="/images/sample/brand.svg" alt="티셔츠 인쇄 샘플 이미지" fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
          <SampleBadge className="absolute bottom-10 left-1/2 -translate-x-1/2" />
        </div>
        <div className="order-1 flex flex-col gap-10 lg:order-2">
          <SectionHeading
            en="One shirt or a thousand, printed with care."
            title={SITE.sloganKo}
            description={
              <>
                {ABOUT_US}
                <br />
                {`${SITE.nameKo}는 고객이 보내주신 완제품과 재단물 의류에 DTG 인쇄 작업을 진행하며, 1장부터 대량 주문까지 서울·경기 지역을 중심으로 대응합니다.`}
              </>
            }
          />
          <dl className="grid grid-cols-3 border-t border-primary/10 pt-8">
            {[
              ["DTG", "인쇄 방식"],
              ["1장부터", "최소 주문"],
              ["서울·경기", "주요 영업 지역"],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col gap-1.5">
                <dt className="order-2 text-xs text-sub md:text-sm">{label}</dt>
                <dd className="order-1 font-display text-2xl text-primary md:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}
