import { ImageResponse } from "next/og";
import { SITE } from "@/constants/site";

// 카카오톡·SNS 등에 링크를 공유할 때 보이는 미리보기 이미지 (1200×630, 빌드 시 생성)
// 한글 글꼴 파일 없이 만들기 위해 영문만 사용
export const alt = `${SITE.name} — ${SITE.slogan}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#f5f2ec", color: "#22211e" }}>
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 6, color: "#6f6a60" }}>DTG APPAREL PRINTING · SEOUL</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 128, fontWeight: 700, letterSpacing: -2 }}>{SITE.name}</div>
          <div style={{ display: "flex", fontSize: 44, marginTop: 16 }}>{SITE.slogan}</div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#6f6a60" }}>From 1 piece · Online design preview · Quote request</div>
      </div>
    ),
    size,
  );
}
