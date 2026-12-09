import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "PROCESS" };

export default function Page() {
  return (
    <ComingSoon
      title="PROCESS"
      description="견적 문의부터 인쇄, 품질 검수, 출고까지의 제작 과정을 안내합니다."
    />
  );
}
