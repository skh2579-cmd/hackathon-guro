import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/common/Container";
import { SampleBadge } from "@/components/common/SampleBadge";
import { getPublicPortfolio } from "@/services/cached";

// 최근 작업 (K 시안) — 사진 위, 제목·분류가 한 줄로 붙은 카드 3개
export async function PortfolioPreview() {
  const all = await getPublicPortfolio();
  const items = all.slice(0, 3);
  const hasSample = items.some((item) => item.isSample);
  return (
    <section className="py-16 md:py-20">
      <Container className="flex flex-col gap-7">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xs font-medium tracking-[0.18em] text-primary">RECENT WORK</h2>
          <Link href="/portfolio" className="inline-flex items-center gap-3 text-xs tracking-[0.16em] text-primary hover:text-sub">
            VIEW ALL <span className="arrow" aria-hidden />
          </Link>
        </div>

        {items.length === 0 ? (
          <p className="text-sub">등록된 작업 사례가 없습니다.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {items.map((item) => (
              <li key={item.id} className="overflow-hidden rounded-[1.125rem] bg-secondary shadow-card">
                <div className="relative aspect-[5/4] bg-sand">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    unoptimized={item.image.startsWith("/api/")}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 hover:scale-[1.03]"
                  />
                  {item.isSample && <SampleBadge className="absolute bottom-4 left-4" />}
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-4">
                  <p className="text-[15px] font-semibold text-primary">{item.title}</p>
                  <p className="shrink-0 text-[13px] text-sub">{item.category}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {hasSample && <p className="text-xs text-sub">현재 표시된 이미지는 테스트용 샘플이며 실제 고객 작업물이 아닙니다.</p>}
      </Container>
    </section>
  );
}
