import type { Metadata } from "next";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { PageHero } from "@/components/common/PageHero";
import { CONTACT, telHref } from "@/constants/contact";

export const metadata: Metadata = { title: "CONTACT" };

type Row = { label: string; value: string; href?: string; external?: boolean };

export default function ContactPage() {
  // 확인된 정보만 표시 (spec §5.7) — null 항목은 숨김
  const rows: Row[] = [];
  if (CONTACT.phone) rows.push({ label: "PHONE", value: CONTACT.phone, href: telHref(CONTACT.phone) });
  if (CONTACT.email) rows.push({ label: "EMAIL", value: CONTACT.email, href: `mailto:${CONTACT.email}` });
  if (CONTACT.kakaoChannelUrl)
    rows.push({ label: "KAKAO", value: "카카오톡 채널", href: CONTACT.kakaoChannelUrl, external: true });
  if (CONTACT.address) rows.push({ label: "ADDRESS", value: CONTACT.address });
  if (CONTACT.businessHours) rows.push({ label: "HOURS", value: CONTACT.businessHours });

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
    </>
  );
}
