import Image from "next/image";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SampleBadge } from "@/components/common/SampleBadge";
import { ABOUT_US } from "@/constants/business";
import { DTG_MACHINE } from "@/constants/company";

// 작업실 소개 (K 시안 "Our studio") — 왼쪽 사진, 오른쪽 회사소개
export function BrandIntro() {
  return (
    <section className="pt-4 pb-20 md:pb-24">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.125rem] bg-sand">
          <Image src="/images/sample/dtg-machine.svg" alt={`${DTG_MACHINE.maker} ${DTG_MACHINE.model} 장비 샘플 일러스트`} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
          <SampleBadge className="absolute bottom-4 left-4" />
        </div>
        <div className="flex flex-col gap-6">
          <p className="eyebrow">Our studio</p>
          <h2 className="font-display text-[2rem] leading-[1.4] tracking-[-0.03em] text-primary md:text-[2.5rem]">
            선명하게 찍고,
            <br />
            꼼꼼하게 확인합니다.
          </h2>
          <p className="text-[15px] leading-[1.9] text-sub md:text-base">{ABOUT_US}</p>
          <p className="text-[15px] leading-[1.9] text-sub md:text-base">
            {DTG_MACHINE.maker} {DTG_MACHINE.model} 장비로 사진과 그라데이션까지 색 제한 없이 인쇄하고, 인쇄가 끝난 옷은 한 장씩 검수한 뒤 출고합니다.
          </p>
          <div className="pt-2">
            <LinkButton href="/printing" variant="outline" arrow>
              PRINTING 자세히
            </LinkButton>
          </div>
        </div>
      </Container>
    </section>
  );
}
