import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { PageHero } from "@/components/common/PageHero";
import { SectionHeading } from "@/components/common/SectionHeading";
import { InquiryForm } from "@/components/quote/InquiryForm";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

export const metadata: Metadata = { title: "CONTACT", description: "투앤아트 연락처·주소·운영시간 안내. 전화, 이메일, 카카오톡으로 DTG 의류 프린팅 상담이 가능합니다." };

type Row = { label: string; value: string; href?: string; external?: boolean };

export default async function ContactPage() {
  const contact = await getSiteSettings();
  // 확인된 정보만 표시 (spec §5.7) — null 항목은 숨김
  const rows: Row[] = [];
  if (contact.phone) rows.push({ label: "전화", value: contact.phone, href: telHref(contact.phone) });
  if (contact.email) rows.push({ label: "이메일", value: contact.email, href: `mailto:${contact.email}` });
  if (contact.kakaoChannelUrl)
    rows.push({ label: "카카오톡", value: "카카오톡 채널", href: contact.kakaoChannelUrl, external: true });
  if (contact.address) rows.push({ label: "주소", value: contact.address });
  if (contact.businessHours) rows.push({ label: "운영시간", value: contact.businessHours });

  return (
    <>
      <PageHero title="Contact" lead="인쇄 문의와 견적 상담" description="아래 연락처로 편하게 문의해 주세요. 견적은 온라인으로도 요청할 수 있습니다." />

      <section className="py-20 md:py-28">
        <Container className="grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <dl className="flex flex-col">
            {rows.map((row) => (
              <div key={row.label} className="grid gap-2 border-t border-primary/10 py-7 last:border-b md:grid-cols-[140px_1fr] md:items-center md:py-9">
                <dt className="text-sm text-sub">{row.label}</dt>
                <dd className="text-xl font-medium break-all text-primary md:text-2xl">
                  {row.href ? (
                    <a
                      href={row.href}
                      {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="underline-offset-4 hover:underline"
                    >
                      {row.value}
                    </a>
                  ) : (
                    row.value
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-6 self-start rounded-[1.5rem] bg-cream p-8 shadow-card md:p-12">
            <p className="font-display text-3xl leading-tight text-primary md:text-4xl">Get a quote online.</p>
            <p className="text-[15px] leading-[1.8] text-sub">의류 종류와 수량, 인쇄 위치를 알려주시면 확인 후 견적을 안내해 드립니다.</p>
            <LinkButton href="/quote" className="self-start">
              견적 문의하기
            </LinkButton>
          </div>
        </Container>
      </section>

      <section className="bg-secondary py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <SectionHeading en="Ask us anything." title="문의하기" description="인쇄 가능 여부, 일정, 주문·배송 등 궁금한 점을 남겨주세요. 회원으로 로그인하면 마이페이지에서 처리 상태를 확인할 수 있습니다." />
          <Suspense fallback={null}>
            <InquiryForm />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
