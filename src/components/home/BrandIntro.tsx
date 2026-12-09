import Image from "next/image";
import { Container } from "@/components/common/Container";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SectionHeading } from "@/components/common/SectionHeading";
import { SITE } from "@/constants/site";

export function BrandIntro() {
  return (
    <section className="py-20 md:py-32">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="relative order-2 aspect-[4/3] w-full overflow-hidden bg-secondary lg:order-1">
          <Image
            src="/images/sample/brand.svg"
            alt="티셔츠 인쇄 샘플 이미지"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <SampleBadge className="absolute top-4 left-4" />
        </div>

        <div className="order-1 flex flex-col gap-8 lg:order-2">
          <SectionHeading
            eyebrow="ABOUT"
            title={SITE.sloganKo}
            description={`${SITE.nameKo}(${SITE.name})는 DTG 전문 의류 프린팅 업체입니다. 고객이 보내주신 완제품과 재단물 의류에 인쇄 작업을 진행하며, 1장부터 대량 주문까지 서울·경기 지역을 중심으로 대응합니다.`}
          />
          <dl className="grid grid-cols-3 border-t border-line pt-8">
            {[
              ["DTG", "인쇄 방식"],
              ["1장~", "최소 주문"],
              ["서울·경기", "주요 영업 지역"],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col gap-2">
                <dt className="order-2 text-xs text-sub md:text-sm">{label}</dt>
                <dd className="order-1 text-xl font-semibold text-primary md:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}
