// spec §6.10 실제 인쇄 관련 주의사항
const CHECK_ITEMS = ["원본 이미지 해상도", "실제 인쇄 크기", "DPI", "색상 모드", "투명 배경", "인쇄 위치", "실제 의류 크기"];

export function PrintNotice() {
  return (
    <div className="rounded-[1.5rem] border border-primary/10 bg-secondary p-5 md:p-6">
      <p className="mb-2 text-sm font-semibold text-primary">미리보기 안내</p>
      <p className="text-sm leading-relaxed text-sub">
        화면에 보이는 미리보기는 실제 인쇄 결과물과 동일하다고 보장할 수 없습니다. 아래 항목은 실제 제작 전에 별도로 확인해
        안내해 드립니다.
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {CHECK_ITEMS.map((item) => (
          <li key={item} className="rounded-full bg-background px-3 py-1 text-xs text-sub">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
