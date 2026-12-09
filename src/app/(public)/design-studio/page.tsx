import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { DesignStudio } from "@/components/design-studio/DesignStudio";
import { isStorageAvailable } from "@/lib/storage";

export const metadata: Metadata = { title: "DESIGN STUDIO" };

export default function DesignStudioPage() {
  return (
    <>
      <PageHero
        eyebrow="DESIGN STUDIO"
        title="DESIGN STUDIO"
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
