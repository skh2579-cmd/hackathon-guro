import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { LegalDocument } from "@/components/common/LegalDocument";
import { PageHero } from "@/components/common/PageHero";
import { PRIVACY_POLICY } from "@/content/legal/privacy";

export const metadata: Metadata = { title: "개인정보처리방침" };

export default function PrivacyPage() {
  return (
    <>
      <PageHero title="Privacy" lead="개인정보처리방침" />
      <section className="pb-24 md:pb-32">
        <Container>
          <LegalDocument text={PRIVACY_POLICY} />
        </Container>
      </section>
    </>
  );
}
