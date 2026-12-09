import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "SERVICE" };

export default function Page() {
  return (
    <ComingSoon
      title="SERVICE"
      description="소량부터 대량, 단체복·기업·브랜드 의류까지. 고객이 보내주신 의류에 인쇄 작업을 진행합니다."
    />
  );
}
