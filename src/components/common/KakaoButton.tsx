// 카카오톡 상담 버튼 (spec §7.1). 채널 주소는 관리자 설정(site_settings.kakao_channel_url) — 없으면 숨김
export function KakaoFloatingButton({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="카카오톡 상담 (새 창)"
      className="fixed right-5 bottom-5 z-20 flex h-14 items-center gap-2 rounded-full bg-[#FEE500] px-5 text-sm font-semibold text-[#191919] shadow-lg transition-transform hover:scale-105 md:right-8 md:bottom-8"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.4.3.7.6.5l4.3-2.8c.5.1.9.1 1.4.1 5.5 0 10-3.6 10-8S17.5 3 12 3z" />
      </svg>
      카카오톡 상담
    </a>
  );
}

export function KakaoLinkButton({ url, className = "" }: { url: string | null; className?: string }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#FEE500] px-6 text-sm font-semibold text-[#191919] transition-opacity hover:opacity-85 ${className}`}
    >
      카카오톡으로 상담하기
    </a>
  );
}
