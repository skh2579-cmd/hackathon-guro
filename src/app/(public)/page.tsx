import { Hero } from "@/components/home/Hero";
import { BrandIntro } from "@/components/home/BrandIntro";
import { ServiceSummary } from "@/components/home/ServiceSummary";
import { Strengths } from "@/components/home/Strengths";
import { PortfolioPreview } from "@/components/home/PortfolioPreview";
import { ProcessSummary } from "@/components/home/ProcessSummary";
import { QuoteCta } from "@/components/home/QuoteCta";

// spec §5.2 HOME 구성 순서 (헤더·푸터는 (public)/layout.tsx)
export default function Home() {
  return (
    <>
      <Hero />
      <BrandIntro />
      <ServiceSummary />
      <Strengths />
      <PortfolioPreview />
      <ProcessSummary />
      <QuoteCta />
    </>
  );
}
