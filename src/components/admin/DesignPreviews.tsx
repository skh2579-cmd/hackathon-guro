import { getStorage } from "@/lib/storage";

/** 디자인 앞·뒷면 미리보기 (비공개 파일 → 10분 서명 URL) */
export async function DesignPreviews({ frontPath, backPath }: { frontPath: string | null; backPath: string | null }) {
  const storage = getStorage();
  const [front, back] = await Promise.all([frontPath, backPath].map((p) => (p ? storage.createSignedUrl(p, 600).catch(() => null) : null)));
  return (
    <div className="grid max-w-md grid-cols-2 gap-2">
      {[
        ["앞면", front],
        ["뒷면", back],
      ].map(([label, url]) => (
        <figure key={label} className="flex flex-col gap-1">
          <div className="aspect-[6/7] bg-background">
            {url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`${label} 미리보기`} className="h-full w-full object-contain" />
            )}
          </div>
          <figcaption className="text-center text-xs text-sub">{label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
