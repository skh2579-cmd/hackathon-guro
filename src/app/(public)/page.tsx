import { Hero } from "@/components/home/Hero";
import { PortfolioPreview } from "@/components/home/PortfolioPreview";
import { BrandIntro } from "@/components/home/BrandIntro";
import { NumbersBand } from "@/components/home/NumbersBand";
import { ServicesGrid } from "@/components/home/ServicesGrid";
import { ContactSection } from "@/components/home/ContactSection";

// HOME (K 시안 구성) — 첫 화면 → 최근 작업 → 작업실 소개 → 숫자 띠 → 서비스 → 문의 (헤더·푸터는 (public)/layout.tsx)
export default function Home() {
  return (
    <>
      <Hero />
      <PortfolioPreview />
      <BrandIntro />
      <NumbersBand />
      <ServicesGrid />
      <ContactSection />
    </>
  );
}
