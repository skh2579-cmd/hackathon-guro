import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { DesignStudio } from "@/components/design-studio/DesignStudio";
import { isStorageAvailable } from "@/lib/storage";

export const metadata: Metadata = { title: "DESIGN STUDIO", description: "티셔츠에 이미지를 직접 올려 위치·크기를 조정하고 앞·뒷면 인쇄 결과를 미리 확인하는 온라인 디자인 편집기." };

export default function DesignStudioPage() {
  return (
    <>
      <PageHero
        title="Design studio"
        lead="티셔츠에 직접 디자인해 보세요"
        description="티셔츠 앞면과 뒷면에 원하는 이미지를 올리고, 위치와 크기를 직접 조절해 보세요."
      />
      <section className="py-12 md:py-20">
        <Container>
          <DesignStudio uploadsEnabled={isStorageAvailable()} />
        </Container>
      </section>
    </>
  );
}
