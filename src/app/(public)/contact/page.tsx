import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "CONTACT" };

export default function Page() {
  return (
    <ComingSoon
      title="CONTACT"
      description="전화, 이메일, 카카오톡 채널 등 투앤아트 상담 채널을 안내합니다."
    />
  );
}
