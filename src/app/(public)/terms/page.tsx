import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { LegalDocument } from "@/components/common/LegalDocument";
import { PageHero } from "@/components/common/PageHero";
import { TERMS_OF_SERVICE } from "@/content/legal/terms";

export const metadata: Metadata = { title: "이용약관" };

export default function TermsPage() {
  return (
    <>
      <PageHero title="Terms" lead="이용약관" />
      <section className="pb-24 md:pb-32">
        <Container>
          <LegalDocument text={TERMS_OF_SERVICE} />
        </Container>
      </section>
    </>
  );
}
