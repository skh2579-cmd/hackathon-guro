import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { PortfolioGallery } from "@/components/portfolio/PortfolioGallery";
import { PORTFOLIO_CATEGORIES } from "@/constants/portfolio";
import { getPublicPortfolio } from "@/services/cached";

export const metadata: Metadata = { title: "PORTFOLIO", description: "투앤아트 DTG 의류 프린팅 작업 사례 — 단체티, 브랜드 굿즈, 소량 커스텀 티셔츠." };

export default async function PortfolioPage() {
  const items = await getPublicPortfolio();
  const hasSample = items.some((item) => item.isSample);
  return (
    <>
      <PageHero title="Portfolio" lead="제작 사례" description="투앤아트의 제작 사례를 작업 유형별로 확인해 보세요." />
      <section className="py-16 md:py-24">
        <Container className="flex flex-col gap-8">
          {hasSample && (
            <p className="border border-line bg-secondary px-5 py-4 text-sm text-sub">
              현재 표시된 이미지는 화면 테스트용 샘플이며 실제 고객 작업물이 아닙니다.
            </p>
          )}
          <PortfolioGallery items={items} categories={PORTFOLIO_CATEGORIES} />
        </Container>
      </section>
    </>
  );
}
