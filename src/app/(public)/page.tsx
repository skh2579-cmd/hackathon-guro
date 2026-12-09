import { Container } from "@/components/common/Container";
import { SITE } from "@/constants/site";

// HOME 임시 화면 — 전체 섹션(메인 비주얼, 서비스, 포트폴리오 등)은 PHASE 2에서 구현
// 버튼(견적 문의 / 포트폴리오 / 디자인 시작)은 해당 페이지가 완성되는 PHASE 2에서 추가
export default function Home() {
  return (
    <Container className="flex flex-1 flex-col justify-center gap-6 py-24 md:py-40">
      <p className="text-xs font-medium tracking-[0.3em] text-accent">
        {SITE.name} · {SITE.nameKo}
      </p>
      <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight text-primary md:text-7xl lg:text-8xl">
        {SITE.slogan}
      </h1>
      <p className="max-w-2xl text-base leading-relaxed text-sub md:text-xl">{SITE.mainCopy}</p>
    </Container>
  );
}
