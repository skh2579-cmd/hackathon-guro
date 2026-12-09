import Image from "next/image";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SITE } from "@/constants/site";

// 메인 비주얼 — 세리프 슬로건 + 아치형 이미지 (티셔츠 인쇄 영역처럼 틀에 담긴 그림)
export function Hero() {
  return (
    <section className="overflow-hidden">
      <Container className="grid items-center gap-12 pt-14 pb-20 md:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:pb-28">
        <div className="flex flex-col gap-8">
          <h1 className="font-display text-[3.25rem] leading-[1.02] text-primary sm:text-7xl xl:text-[6.5rem]">{SITE.sloganDisplay}</h1>
          <div className="flex max-w-md flex-col gap-3 border-t border-primary/10 pt-8">
            <p className="text-base font-semibold text-primary md:text-lg">{SITE.sloganKo}</p>
            <p className="text-[15px] leading-[1.8] text-sub md:text-base">{SITE.mainCopy}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/quote">견적 문의하기</LinkButton>
            <LinkButton href="/design-studio" variant="outline">
              디자인 시작하기
            </LinkButton>
            <LinkButton href="/portfolio" variant="outline">
              포트폴리오 보기
            </LinkButton>
          </div>
        </div>

        <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-t-full bg-secondary">
          <Image src="/images/sample/hero-portrait.svg" alt="흰색과 검정 티셔츠 인쇄 샘플 이미지" fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
          <SampleBadge className="absolute bottom-6 left-1/2 -translate-x-1/2" />
        </div>
      </Container>
    </section>
  );
}
