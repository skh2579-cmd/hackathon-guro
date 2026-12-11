import type { Metadata } from "next";
import { Geist, Geist_Mono, Gilda_Display, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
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

const description = `DTG 의류 프린팅 전문 ${SITE.nameKo}(${SITE.name}). 티셔츠 1장부터 소량·대량 인쇄, 온라인 디자인 미리보기와 견적 요청. 서울·경기 지역.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    template: `%s | ${SITE.name}`,
    default: `${SITE.name} ${SITE.nameKo} — ${SITE.slogan}`,
  },
  description,
  keywords: ["DTG", "DTG 프린팅", "티셔츠 인쇄", "티셔츠 프린팅", "의류 인쇄", "소량 인쇄", "단체티", "커스텀 티셔츠", "투앤아트", SITE.name],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: `${SITE.name} ${SITE.nameKo}`,
    title: `${SITE.name} ${SITE.nameKo} — ${SITE.slogan}`,
    description,
  },
  // 네이버 서치어드바이저 · 구글 서치콘솔 소유 확인 코드 (등록 후 환경변수에 입력)
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NAVER_SITE_VERIFICATION ? { "naver-site-verification": process.env.NAVER_SITE_VERIFICATION } : undefined,
  },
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
