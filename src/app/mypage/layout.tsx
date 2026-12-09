import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/common/Container";
import { MypageNav } from "@/components/mypage/MypageNav";

export const metadata: Metadata = { title: { template: "%s | 마이페이지 | TOWNART", default: "마이페이지 | TOWNART" }, robots: { index: false } };

export default function MypageLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">
        <Container className="grid grid-cols-[minmax(0,1fr)] gap-8 py-12 md:py-16 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
          <aside className="flex min-w-0 flex-col gap-6">
            <p className="text-xs font-medium tracking-[0.3em] text-accent">MY PAGE</p>
            <MypageNav />
          </aside>
          <div className="min-w-0">{children}</div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
