import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

// 견적 안내 — 화면 전체 검은 띠 대신 둥근 샌드 톤 패널
export async function QuoteCta() {
  const contact = await getSiteSettings();
  return (
    <section className="py-16 md:py-24">
      <Container>
        <div className="flex flex-col gap-10 rounded-[2.5rem] bg-accent/15 px-8 py-14 md:px-16 md:py-20 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-5">
            <h2 className="font-display text-4xl leading-[1.1] text-primary md:text-[3.25rem]">Ready when your design is.</h2>
            <p className="text-base font-semibold text-primary md:text-lg">디자인이 준비되셨다면 지금 견적을 받아보세요.</p>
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
            <LinkButton href="/quote">견적 문의하기</LinkButton>
            <LinkButton href="/contact" variant="outline">
              연락처 보기
            </LinkButton>
          </div>
        </div>
      </Container>
    </section>
  );
}
