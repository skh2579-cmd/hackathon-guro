import Link from "next/link";
import { Container } from "./Container";

type ComingSoonProps = {
  title: string;
  description: string;
};

// 아직 구현되지 않은 페이지 안내. 가짜 콘텐츠 대신 준비 중임을 명확히 표시한다 (spec §18).
export function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <Container className="flex flex-1 flex-col items-start justify-center gap-6 py-24 md:py-32">
      <p className="text-xs font-medium tracking-[0.3em] text-accent">COMING SOON</p>
      <h1 className="text-4xl font-semibold tracking-tight text-primary md:text-6xl">
        {title}
      </h1>
      <p className="max-w-xl text-base leading-relaxed text-sub md:text-lg">{description}</p>
      <p className="text-sm text-sub">이 페이지는 현재 준비 중입니다.</p>
      <Link
        href="/"
        className="mt-4 border-b border-primary pb-1 text-sm font-medium text-primary transition-opacity hover:opacity-60"
      >
        홈으로 돌아가기
      </Link>
    </Container>
  );
}
