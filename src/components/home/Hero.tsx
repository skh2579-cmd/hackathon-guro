import Image from "next/image";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SITE } from "@/constants/site";

// 메인 첫 화면 (K 시안) — 왼쪽 세리프 문구, 오른쪽 큰 사진
export function Hero() {
  return (
    <section className="border-b border-primary/10">
      <div className="mx-auto grid w-full max-w-[1440px] lg:min-h-[640px] lg:grid-cols-[1fr_1.15fr]">
        <Container className="flex flex-col justify-center gap-8 py-16 md:py-24 lg:max-w-none lg:pr-12">
          <p className="eyebrow">{SITE.slogan.replace(/\.$/, "")}</p>
          <h1 className="font-display text-primary">
            <span className="block text-5xl leading-[1.1] md:text-[4.375rem]">
              Printed with
              <br />
              <em className="text-accent">intention.</em>
            </span>
            <span className="mt-4 block text-[2.25rem] leading-[1.4] tracking-[-0.03em] md:text-[3.25rem]">한 장도 정성껏.</span>
          </h1>
          <p className="max-w-[440px] text-[15px] leading-[1.85] text-sub md:text-base">
            {SITE.nameKo}는 DTG 전문 의류 프린팅 스튜디오입니다. 보내주신 옷에, 보내주신 디자인을 판 없이 원단 위에 바로 인쇄합니다.
          </p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/quote" arrow>
              견적 문의하기
            </LinkButton>
            <LinkButton href="/portfolio" variant="outline">
              작업 사례 보기
            </LinkButton>
          </div>
        </Container>

        <div className="relative min-h-[420px] bg-sand md:min-h-[520px]">
          <Image src="/images/sample/hero-portrait.svg" alt="흰색과 검정 티셔츠 인쇄 샘플 이미지" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
          <SampleBadge className="absolute bottom-6 left-6" />
        </div>
      </div>
    </section>
  );
}
