import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "PORTFOLIO" };

export default function Page() {
  return (
    <ComingSoon
      title="PORTFOLIO"
      description="투앤아트의 실제 제작 사례를 작업 유형별로 소개합니다."
    />
  );
}
