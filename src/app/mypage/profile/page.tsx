import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm } from "@/components/mypage/ProfileForm";
import { ListSkeleton, MypageTitle } from "@/components/mypage/ui";
import { requireLogin } from "@/lib/auth/guard";
import { getMyProfile } from "@/services/profile";

export const metadata: Metadata = { title: "내 정보" };

async function Content() {
  const actor = await requireLogin("/mypage/profile");
  const p = await getMyProfile(actor);
  return <ProfileForm email={p.email} initial={{ name: p.name, phone: p.phone ?? "", companyName: p.customer?.companyName ?? "" }} />;
}

export default function ProfilePage() {
  return (
    <>
      <MypageTitle title="내 정보" />
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
