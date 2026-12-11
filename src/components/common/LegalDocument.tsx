// 약관 원문(줄 단위 텍스트)을 읽기 좋게 표시한다.
// "제N조" · "■" · "부 칙" 으로 시작하는 줄은 소제목으로 처리한다.
const HEADING = /^(제\s?\d+\s?조|■|부\s?칙)/;

export function LegalDocument({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="flex max-w-3xl flex-col text-sm leading-[1.9] text-sub md:text-[15px]">
      {lines.map((line, i) => {
        const t = line.trim();
        if (!t) return <div key={i} className="h-3" aria-hidden />;
        if (HEADING.test(t)) {
          return (
            <h2 key={i} className="mt-8 mb-2 text-base font-semibold text-primary first:mt-0 md:text-lg">
              {t.replace(/^■\s*/, "")}
            </h2>
          );
        }
        return (
          <p key={i} className="whitespace-pre-wrap">
            {line}
          </p>
        );
      })}
    </div>
  );
}
