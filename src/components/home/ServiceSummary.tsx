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
      <Container className="flex flex-col gap-14 md:gap-20">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="flex flex-col gap-8">
            <SectionHeading eyebrow="DTG PRINT" title="의류에 직접, 선명하게." description={DTG.summary} />
            <p className="text-sm text-sub">
              사용 장비 · {DTG_MACHINE.maker} <span className="font-semibold text-primary">{DTG_MACHINE.model}</span>
            </p>
            <div>
              <LinkButton href="/printing" variant="outline">
                DTG 인쇄 자세히 보기
              </LinkButton>
            </div>
          </div>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-background">
            <Image
              src="/images/sample/dtg-detail.svg"
              alt="DTG 인쇄 샘플 이미지"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <SampleBadge className="absolute top-4 left-4" />
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h3 className="text-xl font-semibold text-primary md:text-2xl">SERVICE</h3>
            <Link href="/service" className="text-sm text-sub transition-colors hover:text-primary">
              전체 서비스 보기 →
            </Link>
          </div>
          <ul className="grid grid-cols-2 border-t border-l border-line md:grid-cols-3">
            {SERVICES.map((service) => (
              <li key={service.title} className="border-r border-b border-line p-5 md:p-8">
                <p className="text-sm font-medium text-primary md:text-lg">{service.title}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
