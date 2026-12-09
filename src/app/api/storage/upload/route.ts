// 로컬 디스크 저장소 전용 업로드 (개발 환경). Supabase Storage 사용 시에는 404.
import { isLocalStorageActive, verifyLocalRequest, writeLocalFile } from "@/lib/storage";
import { UPLOAD_LIMITS } from "@/constants/design-studio";

export async function PUT(request: Request) {
  if (!isLocalStorageActive("private")) return new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!verifyLocalRequest("upload", key, url.searchParams.get("expires"), url.searchParams.get("signature"))) {
    return new Response("Forbidden", { status: 403 });
  }
  const data = new Uint8Array(await request.arrayBuffer());
  if (data.length === 0 || data.length > UPLOAD_LIMITS.maxBytes) return new Response("Payload too large", { status: 413 });
  try {
    await writeLocalFile(key!, data);
  } catch {
    return new Response("Conflict", { status: 409 });
  }
  return new Response(null, { status: 200 });
}
