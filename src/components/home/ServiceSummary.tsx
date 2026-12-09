import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SectionHeading } from "@/components/common/SectionHeading";
import { DTG, DTG_MACHINE, SERVICES } from "@/constants/company";

export function ServiceSummary() {
  return (
    <section className="bg-secondary py-20 md:py-32">
      <Container className="flex flex-col gap-20 md:gap-28">
        <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
          <div className="flex flex-col gap-8">
            <SectionHeading en="Printed straight onto the garment." title="DTG 인쇄" description={DTG.summary} />
            <p className="text-sm text-sub">
              사용 장비 {DTG_MACHINE.maker} <span className="font-semibold text-primary">{DTG_MACHINE.model}</span>
            </p>
            <div>
              <LinkButton href="/printing" variant="outline">
                DTG 인쇄 자세히 보기
              </LinkButton>
            </div>
          </div>
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[420px] overflow-hidden rounded-[999px] bg-background">
            <Image src="/images/sample/dtg-detail.svg" alt="DTG 인쇄 샘플 이미지" fill sizes="(min-width: 1024px) 35vw, 90vw" className="object-cover" />
            <SampleBadge className="absolute bottom-10 left-1/2 -translate-x-1/2" />
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h3 className="font-display text-3xl text-primary md:text-4xl">Services</h3>
            <Link href="/service" className="text-sm text-sub underline-offset-4 hover:text-primary hover:underline">
              전체 서비스 보기
            </Link>
          </div>
          <ul className="grid border-t border-primary/10 md:grid-cols-2 md:gap-x-16">
            {SERVICES.map((service) => (
              <li key={service.title} className="flex flex-col gap-1 border-b border-primary/10 py-6">
                <p className="text-base font-semibold text-primary md:text-lg">{service.title}</p>
                <p className="text-sm leading-relaxed text-sub">{service.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
