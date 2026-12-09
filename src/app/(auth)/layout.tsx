import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/common/Container";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">
        <Container className="flex flex-1 justify-center py-16 md:py-24">
          <div className="w-full max-w-md">{children}</div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
