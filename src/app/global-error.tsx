"use client"; // 루트 레이아웃까지 실패했을 때 — 전역 스타일 없이 자체 문서를 그린다

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f2ec", color: "#22211e", fontFamily: "sans-serif", textAlign: "center" }}>
        <title>오류 | TWO&ART</title>
        <div style={{ padding: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>일시적인 오류가 발생했습니다</h1>
          <p style={{ fontSize: 14, color: "#6f6a60", lineHeight: 1.8 }}>잠시 후 다시 시도해 주세요.</p>
          <button type="button" onClick={() => retry()} style={{ marginTop: 16, height: 48, padding: "0 28px", borderRadius: 999, border: 0, background: "#22211e", color: "#fbf9f5", fontSize: 14, cursor: "pointer" }}>
            다시 시도
          </button>
        </div>
      </body>
    </html>
  );
}
