// 로컬 디스크 저장소 전용 서명 URL 다운로드 (개발 환경). Supabase Storage 사용 시에는 404.
import { connection } from "next/server";
import { isLocalStorageActive, readLocalFile, verifyLocalRequest } from "@/lib/storage";

export async function GET(request: Request) {
  await connection(); // 요청마다 실행 (서명 검증)
  if (!isLocalStorageActive("private")) return new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!verifyLocalRequest("file", key, url.searchParams.get("expires"), url.searchParams.get("signature"))) {
    return new Response("Forbidden", { status: 403 });
  }
  try {
    const data = await readLocalFile(key!);
    return new Response(data, {
      headers: { "Content-Type": "application/octet-stream", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
