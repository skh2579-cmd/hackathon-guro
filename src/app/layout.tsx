import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_KR, Young_Serif } from "next/font/google";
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

// 영문 제목용 부드러운 세리프 (참고 디자인: 세리프 영문 헤드라인)
const display = Young_Serif({
  variable: "--font-young-serif",
  subsets: ["latin"],
  weight: "400",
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
      className={`${geistSans.variable} ${geistMono.variable} ${notoKr.variable} ${display.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
