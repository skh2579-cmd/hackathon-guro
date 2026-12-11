import { CAPACITY } from "@/constants/company";
import { PRINT_GUIDE } from "@/constants/guide";

const num = (s: string) => s.replace(/[^0-9,]/g, "");

// 숫자 띠 (K 시안) — 가는 선 사이 큰 세리프 숫자
const ITEMS = [
  { value: "1", label: "최소 주문 (장)" },
  { value: num(CAPACITY.white), label: "흰색 의류 / 일" },
  { value: num(CAPACITY.colored), label: "유색 의류 / 일" },
  { value: PRINT_GUIDE.maxSize.replace(/\s|mm/g, ""), label: "최대 인쇄 (mm)" },
];

export function NumbersBand() {
  return (
    <section className="border-y border-primary/10 bg-cream">
      <dl className="mx-auto grid w-full max-w-[1440px] grid-cols-2 lg:grid-cols-4">
        {ITEMS.map((item) => (
          <div key={item.label} className="flex flex-col items-center gap-2 py-10 md:py-12">
            <dd className="order-1 font-display text-4xl text-primary md:text-[3.375rem]">{item.value}</dd>
            <dt className="order-2 text-[11px] tracking-[0.2em] text-sub">{item.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
