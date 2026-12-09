import Image from "next/image";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SampleBadge } from "@/components/common/SampleBadge";
import { SectionHeading } from "@/components/common/SectionHeading";
import { getPublicPortfolio } from "@/services/cached";

export async function PortfolioPreview() {
  const all = await getPublicPortfolio();
  const items = all.slice(0, 4);
  const hasSample = items.some((item) => item.isSample);
  return (
    <section className="py-20 md:py-32">
      <Container className="flex flex-col gap-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            eyebrow="PORTFOLIO"
            title="작업 포트폴리오"
            description={hasSample ? "현재 표시된 이미지는 테스트용 샘플이며 실제 고객 작업물이 아닙니다." : undefined}
          />
          <LinkButton href="/portfolio" variant="outline" className="self-start md:self-auto">
            포트폴리오 보기
          </LinkButton>
        </div>

        {items.length === 0 ? (
          <p className="text-sub">등록된 작업 사례가 없습니다.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">
            {items.map((item) => (
              <li key={item.id} className="flex flex-col gap-3">
                <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
                  <Image
                    src={item.image}
                    unoptimized={item.image.startsWith("/api/")}
                    alt={item.title}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-cover transition-transform duration-500 hover:scale-105"
                  />
                  {item.isSample && <SampleBadge className="absolute top-3 left-3" />}
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-xs text-accent">{item.category}</p>
                  <p className="text-sm font-medium text-primary md:text-base">{item.title}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}
