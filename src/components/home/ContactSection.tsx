import { Suspense } from "react";
import { LinkButton } from "@/components/common/LinkButton";
import { InquiryForm } from "@/components/quote/InquiryForm";
import { CUSTOMER_CENTER } from "@/constants/business";
import { telHref } from "@/constants/contact";
import { SITE } from "@/constants/site";
import { getSiteSettings } from "@/services/cached";

// 메인 하단 문의 (K 시안) — 제목 | 문의 폼 | 연락처
export async function ContactSection() {
  const contact = await getSiteSettings();
  return (
    <section className="border-t border-primary/10">
      <div className="mx-auto grid w-full max-w-[1440px] lg:grid-cols-[1fr_1.4fr_1fr]">
        <div className="flex flex-col gap-5 px-5 py-14 md:px-10 lg:px-14 lg:py-16">
          <h2 className="font-display text-[2rem] leading-[1.4] tracking-[-0.03em] text-primary md:text-[2.5rem]">
            디자인이
            <br />
            준비되셨나요?
          </h2>
          <p className="text-sm leading-[1.8] text-sub">
            내용을 남겨주시면 확인 후 연락드립니다.
            <br />
            수량과 의류 종류가 정해졌다면 견적 문의가 더 빠릅니다.
          </p>
          <div>
            <LinkButton href="/quote" variant="outline" arrow>
              견적 문의
            </LinkButton>
          </div>
        </div>

        <div className="border-primary/10 px-5 py-14 md:px-10 lg:border-l lg:px-14 lg:py-16">
          <Suspense fallback={null}>
            <InquiryForm />
          </Suspense>
        </div>

        <div className="flex flex-col gap-6 bg-cream px-5 py-14 md:px-10 lg:border-l lg:border-primary/10 lg:px-14 lg:py-16">
          <p className="flex flex-col leading-none text-primary">
            <span className="font-display text-[1.375rem] tracking-[0.2em]">{SITE.name}</span>
            <span className="mt-1.5 text-[9px] font-medium tracking-[0.42em] text-sub">PRINT STUDIO</span>
          </p>
          <ul className="flex flex-col gap-1 text-sm leading-[1.9] text-sub">
            {contact.address && <li>{contact.address}</li>}
            <li>
              <a href={telHref(CUSTOMER_CENTER.phone)} className="text-primary hover:underline">
                {CUSTOMER_CENTER.phone}
              </a>
              {contact.phone && (
                <>
                  {" · "}
                  <a href={telHref(contact.phone)} className="hover:underline">
                    {contact.phone}
                  </a>
                </>
              )}
            </li>
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className="hover:underline">
                  {contact.email}
                </a>
              </li>
            )}
            {CUSTOMER_CENTER.hours.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
