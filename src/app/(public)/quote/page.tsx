import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/common/Container";
import { PageHero } from "@/components/common/PageHero";
import { QuoteForm, type DesignOption, type QuotePrefill } from "@/components/quote/QuoteForm";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { getCurrentActor } from "@/lib/auth/server";
import { isStorageAvailable } from "@/lib/storage";
import { getSiteSettings } from "@/services/cached";
import { listMyDesigns } from "@/services/designs";
import { getMyProfile } from "@/services/profile";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "QUOTE", description: "DTG 의류 프린팅 온라인 견적 요청. 의류 종류·수량·인쇄 위치를 입력하고 디자인 파일을 첨부하세요." };

const dateFmt = new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeZone: "Asia/Seoul" });

async function QuoteFormSection({ searchParams }: { searchParams: Promise<{ design?: string }> }) {
  const [{ design }, actor, settings] = await Promise.all([searchParams, getCurrentActor(), getSiteSettings()]);
  let prefill: QuotePrefill | null = null;
  let designs: DesignOption[] = [];
  if (actor) {
    const [profile, myDesigns, customer] = await Promise.all([
      getMyProfile(actor),
      listMyDesigns(actor),
      getDb().customer.findUnique({ where: { userId: actor.userId }, select: { companyName: true, contactName: true, phone: true, email: true } }),
    ]);
    prefill = {
      companyName: customer?.companyName ?? profile.customer?.companyName ?? "",
      contactName: customer?.contactName ?? profile.name,
      phone: customer?.phone ?? profile.phone ?? "",
      email: customer?.email ?? profile.email,
    };
    designs = myDesigns.map((d) => ({
      id: d.id,
      label: `${d.designNumber} · ${SHIRT_COLORS.find((c) => c.id === d.shirtColor)?.label ?? d.shirtColor} · ${dateFmt.format(d.updatedAt)}`,
    }));
  }
  return (
    <QuoteForm
      loggedIn={!!actor}
      prefill={prefill}
      designs={designs}
      initialDesignId={typeof design === "string" ? design : ""}
      uploadsEnabled={isStorageAvailable()}
      kakaoUrl={settings.kakaoChannelUrl}
      pickupAddress={settings.address}
    />
  );
}

export default function QuotePage({ searchParams }: PageProps<"/quote">) {
  return (
    <>
      <PageHero title="Quote" lead="온라인 견적 문의" description="의류 종류와 수량, 인쇄 위치를 알려주시면 확인 후 견적을 안내해 드립니다. 1장부터 문의할 수 있습니다." />
      <section className="py-16 md:py-24">
        <Container>
          <div className="mx-auto max-w-3xl">
          <Suspense fallback={<p className="text-sm text-sub">양식을 불러오는 중…</p>}>
            <QuoteFormSection searchParams={searchParams as Promise<{ design?: string }>} />
          </Suspense>
          </div>
        </Container>
      </section>
    </>
  );
}
