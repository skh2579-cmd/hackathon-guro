import Link from "next/link";
import { Container } from "@/components/common/Container";

// 서비스 4가지 (K 시안) — 살짝 떠 보이는 번호 칸 + 제목 + 설명 + LEARN MORE
const ITEMS = [
  { title: "소량 프린팅", description: "판 제작비 없이 1장부터. 샘플과 선물, 개인 커스텀에 맞습니다." },
  { title: "단체·행사복", description: "동호회, 학교, 회사 행사. 수량과 날짜에 맞춰 생산합니다." },
  { title: "기업 의류", description: "로고 유니폼과 프로모션 의류를 같은 품질로 인쇄합니다." },
  { title: "브랜드 생산", description: "시즌 제품과 굿즈. 완제품·재단물에 인쇄만 진행합니다." },
];

export function ServicesGrid() {
  return (
    <section className="py-20 md:py-24">
      <Container className="flex flex-col gap-11">
        <p className="eyebrow">Services</p>
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {ITEMS.map((item, i) => (
            <li key={item.title} className="flex flex-col">
              <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-[0.875rem] bg-background font-display text-lg text-primary shadow-soft" aria-hidden>
                {i + 1}
              </span>
              <h3 className="mb-3 text-[15px] font-semibold tracking-[0.04em] text-primary">{item.title}</h3>
              <p className="text-[14.5px] leading-[1.8] text-sub">{item.description}</p>
              <Link href="/service" className="mt-4 inline-flex items-center gap-3 text-xs tracking-[0.16em] text-primary hover:text-sub">
                LEARN MORE <span className="arrow" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
