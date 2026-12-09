import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

export async function QuoteCta() {
  const contact = await getSiteSettings();
  return (
    <section className="bg-primary">
      <Container className="flex flex-col gap-10 py-20 md:py-28 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-5">
          <p className="text-xs font-medium tracking-[0.3em] text-accent">GET A QUOTE</p>
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-secondary md:text-5xl">
            디자인이 준비되셨나요?
            <br />
            지금 견적을 받아보세요.
          </h2>
          {contact.phone && (
            <p className="text-sm text-secondary/60 md:text-base">
              전화 상담{" "}
              <a href={telHref(contact.phone)} className="font-medium text-secondary underline-offset-4 hover:underline">
                {contact.phone}
              </a>
            </p>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/quote" variant="light">
            견적 문의하기
          </LinkButton>
          <LinkButton href="/contact" variant="outline-light">
            연락처 보기
          </LinkButton>
        </div>
      </Container>
    </section>
  );
}
