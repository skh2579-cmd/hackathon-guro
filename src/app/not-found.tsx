import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";

export const metadata: Metadata = { title: "페이지를 찾을 수 없습니다" };

// 없는 주소 · notFound() 호출 시 표시 (404)
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">
        <Container className="flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center md:py-32">
          <p className="font-display text-6xl text-primary md:text-7xl">404</p>
          <h1 className="text-lg font-semibold text-primary">페이지를 찾을 수 없습니다</h1>
          <p className="max-w-md text-sm leading-[1.8] text-sub">주소가 바뀌었거나 삭제된 페이지입니다. 입력하신 주소를 다시 확인해 주세요.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <LinkButton href="/">홈으로</LinkButton>
            <LinkButton href="/quote" variant="outline">견적 문의하기</LinkButton>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
