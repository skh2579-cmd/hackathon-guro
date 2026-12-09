import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { PageHero } from "@/components/common/PageHero";
import { SectionHeading } from "@/components/common/SectionHeading";
import { InquiryForm } from "@/components/quote/InquiryForm";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

export const metadata: Metadata = { title: "CONTACT" };

type Row = { label: string; value: string; href?: string; external?: boolean };

export default async function ContactPage() {
  const contact = await getSiteSettings();
  // 확인된 정보만 표시 (spec §5.7) — null 항목은 숨김
  const rows: Row[] = [];
  if (contact.phone) rows.push({ label: "PHONE", value: contact.phone, href: telHref(contact.phone) });
  if (contact.email) rows.push({ label: "EMAIL", value: contact.email, href: `mailto:${contact.email}` });
  if (contact.kakaoChannelUrl)
    rows.push({ label: "KAKAO", value: "카카오톡 채널", href: contact.kakaoChannelUrl, external: true });
  if (contact.address) rows.push({ label: "ADDRESS", value: contact.address });
  if (contact.businessHours) rows.push({ label: "HOURS", value: contact.businessHours });

  return (
    <>
      <PageHero eyebrow="CONTACT" title="CONTACT" description="인쇄 문의와 견적 상담은 아래 연락처로 문의해 주세요." />

      <section className="py-20 md:py-28">
        <Container className="grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <dl className="flex flex-col">
            {rows.map((row) => (
              <div key={row.label} className="grid gap-2 border-t border-line py-7 last:border-b md:grid-cols-[160px_1fr] md:items-center md:py-9">
                <dt className="text-xs font-medium tracking-[0.3em] text-accent">{row.label}</dt>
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

          <div className="flex flex-col gap-6 self-start bg-primary p-8 md:p-12">
            <p className="text-xs font-medium tracking-[0.3em] text-accent">ONLINE QUOTE</p>
            <p className="text-2xl font-semibold leading-snug text-secondary md:text-3xl">
              온라인으로
              <br />
              견적을 요청하세요.
            </p>
            <LinkButton href="/quote" variant="light" className="self-start">
              견적 문의하기
            </LinkButton>
          </div>
        </Container>
      </section>

      <section className="border-t border-line bg-secondary/50 py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <SectionHeading eyebrow="INQUIRY" title="문의하기" description="인쇄 가능 여부, 일정, 주문·배송 등 궁금한 점을 남겨주세요. 회원으로 로그인하면 마이페이지에서 처리 상태를 확인할 수 있습니다." />
          <Suspense fallback={null}>
            <InquiryForm />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
