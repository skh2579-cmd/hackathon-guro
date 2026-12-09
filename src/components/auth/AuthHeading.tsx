// 로그인·가입 화면 제목: 영문 세리프 + 한글 제목
export function AuthHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="mb-10 flex flex-col gap-3">
      <p className="font-display text-4xl text-primary md:text-5xl">{eyebrow}</p>
      <h1 className="text-lg font-semibold text-primary">{title}</h1>
      {description && <p className="text-sm leading-[1.8] text-sub">{description}</p>}
    </div>
  );
}
