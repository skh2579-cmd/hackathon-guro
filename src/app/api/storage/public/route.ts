// 로컬 디스크 저장소 전용 공개 파일 (개발 환경, portfolio/ 만). Supabase 사용 시에는 공개 버킷 URL 을 직접 사용.
import { connection } from "next/server";
import { isLocalStorageActive, readLocalFile } from "@/lib/storage";
import { getExtension } from "@/lib/validations/image-upload";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

export async function GET(request: Request) {
  await connection();
  if (!isLocalStorageActive("public")) return new Response("Not found", { status: 404 });
  const key = new URL(request.url).searchParams.get("key");
  if (!key || !key.startsWith("portfolio/")) return new Response("Not found", { status: 404 });
  try {
    const data = await readLocalFile(key);
    return new Response(data, { headers: { "Content-Type": TYPES[getExtension(key)] ?? "application/octet-stream", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
