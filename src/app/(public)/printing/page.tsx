import type { Metadata } from "next";
import { PageHero } from "@/components/common/PageHero";
import { DtgSection } from "@/components/printing/DtgSection";
import { QuoteCta } from "@/components/home/QuoteCta";

export const metadata: Metadata = { title: "PRINTING", description: "DTG(Direct To Garment) 프린팅 소개 — 1장부터 가능한 고해상도 풀컬러 의류 인쇄." };

export default function PrintingPage() {
  return (
    <>
      <PageHero
        title="Printing"
        lead="DTG 인쇄"
        description="판 없이 의류에 직접 인쇄하는 DTG 방식으로 세밀한 그래픽과 풍부한 컬러를 표현합니다."
      />
      <DtgSection />
      <QuoteCta />
    </>
  );
}
