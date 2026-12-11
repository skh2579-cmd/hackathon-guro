import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

// 하위 페이지 하단 견적 안내 (K 시안 톤) — 짙은 크림 띠, 세리프 제목
export async function QuoteCta() {
  const contact = await getSiteSettings();
  return (
    <section className="border-t border-primary/10 bg-cream">
      <Container className="flex flex-col gap-10 py-16 md:py-20 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-5">
          <p className="eyebrow">Ready when your design is</p>
          <h2 className="font-display text-[2rem] leading-[1.4] tracking-[-0.03em] text-primary md:text-[2.5rem]">디자인이 준비되셨나요?</h2>
          {contact.phone && (
            <p className="text-sm text-sub md:text-base">
              전화 상담{" "}
              <a href={telHref(contact.phone)} className="font-medium text-primary underline-offset-4 hover:underline">
                {contact.phone}
              </a>
            </p>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/quote" arrow>
            견적 문의하기
          </LinkButton>
          <LinkButton href="/contact" variant="outline">
            연락처 보기
          </LinkButton>
        </div>
      </Container>
    </section>
  );
}
