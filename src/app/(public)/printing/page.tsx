import type { Metadata } from "next";
import { PageHero } from "@/components/common/PageHero";
import { DtgSection } from "@/components/printing/DtgSection";
import { QuoteCta } from "@/components/home/QuoteCta";

export const metadata: Metadata = { title: "PRINTING" };

export default function PrintingPage() {
  return (
    <>
      <PageHero
        eyebrow="PRINTING"
        title="DTG PRINTING"
        description="판 없이 의류에 직접 인쇄하는 DTG 방식으로 세밀한 그래픽과 풍부한 컬러를 표현합니다."
      />
      <DtgSection />
      <QuoteCta />
    </>
  );
}
