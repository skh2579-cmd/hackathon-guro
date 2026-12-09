import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { KakaoFloatingButton } from "@/components/common/KakaoButton";
import { getSiteSettings } from "@/services/cached";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
      <KakaoFloatingButton url={settings.kakaoChannelUrl} />
    </>
  );
}
