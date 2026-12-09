export function AuthHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="mb-10 flex flex-col gap-3">
      <p className="text-xs font-medium tracking-[0.3em] text-accent">{eyebrow}</p>
      <h1 className="text-3xl font-semibold tracking-tight text-primary md:text-4xl">{title}</h1>
      {description && <p className="text-sm leading-relaxed text-sub">{description}</p>}
    </div>
  );
}
