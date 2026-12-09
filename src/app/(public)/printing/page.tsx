import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "PRINTING" };

export default function Page() {
  return (
    <ComingSoon
      title="PRINTING"
      description="DTG 인쇄 방식과 장비, 적합한 작업 유형을 소개합니다."
    />
  );
}
