import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/ComingSoon";

export const metadata: Metadata = { title: "DESIGN STUDIO" };

export default function Page() {
  return (
    <ComingSoon
      title="DESIGN STUDIO"
      description="티셔츠 앞면과 뒷면에 직접 이미지를 배치하고 미리보기할 수 있는 디자인 편집기입니다."
    />
  );
}
