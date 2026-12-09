import Image from "next/image";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SITE } from "@/constants/site";

export function Hero() {
  return (
    <section className="bg-secondary">
      <Container className="grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-28">
        <div className="flex flex-col gap-7">
          <p className="text-xs font-medium tracking-[0.3em] text-accent">
            DTG PRINTING · {SITE.nameKo}
          </p>
          <h1 className="text-5xl font-semibold leading-[1.02] tracking-tight text-primary sm:text-6xl xl:text-8xl">
            YOUR DESIGN,
            <br />
            OUR PRINT.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-sub md:text-xl">{SITE.mainCopy}</p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
            <LinkButton href="/quote">견적 문의하기</LinkButton>
            <LinkButton href="/portfolio" variant="outline">
              포트폴리오 보기
            </LinkButton>
            <LinkButton href="/design-studio" variant="outline">
              디자인 시작하기
            </LinkButton>
          </div>
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden bg-background">
          <Image
            src="/images/sample/hero.svg"
            alt="흰색과 검정 티셔츠 인쇄 샘플 이미지"
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <SampleBadge className="absolute top-4 left-4" />
        </div>
      </Container>
    </section>
  );
}
