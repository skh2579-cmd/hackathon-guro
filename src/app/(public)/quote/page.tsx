import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "QUOTE" };

export default function Page() {
  return (
    <ComingSoon
      title="QUOTE"
      description="의류 종류, 수량, 인쇄 위치를 입력하고 온라인으로 견적을 요청할 수 있습니다."
    />
  );
}
