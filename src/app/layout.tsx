import type { Metadata } from "next";
import { Geist, Geist_Mono, Gilda_Display, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { SITE } from "@/constants/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Geist 에는 한글 글리프가 없으므로 한글은 Noto Sans KR 로 대체
const notoKr = Noto_Sans_KR({
  variable: "--font-noto-kr",
  subsets: ["latin"],
  preload: false,
});

// 제목용 세리프 — 영문 Gilda Display + 한글 Noto Serif KR (K 시안: 크림 톤 아틀리에)
const display = Gilda_Display({
  variable: "--font-gilda",
  subsets: ["latin"],
  weight: "400",
});

const serifKr = Noto_Serif_KR({
  variable: "--font-serif-kr",
  subsets: ["latin"],
  weight: ["400", "500"],
  preload: false,
});

export const metadata: Metadata = {
  title: {
    template: `%s | ${SITE.name}`,
    default: `${SITE.name} ${SITE.nameKo} — ${SITE.slogan}`,
  },
  description: `${SITE.sloganKo} ${SITE.mainCopy}`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} ${notoKr.variable} ${display.variable} ${serifKr.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
