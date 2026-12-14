"use client";
// 송장번호 일괄 입력 — 파일 올리기 → 미리보기 → 저장(+ 출고 완료, 출고 안내 메일)

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminApplyTracking, adminPreviewTracking, type TrackingApplyResult } from "@/app/actions/admin";
import { FormMessage } from "@/components/common/form";
import type { TrackingMatch } from "@/lib/tracking-match";

const MAX_BYTES = 950 * 1024;

export function TrackingImport({ mailReady }: { mailReady: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<TrackingMatch[] | null>(null);
  const [markShipped, setMarkShipped] = useState(true);
  const [sendEmail, setSendEmail] = useState(mailReady);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<TrackingApplyResult | null>(null);

  const matched = preview?.filter((m) => m.result === "matched") ?? [];

  const onPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDone(null);
    if (!file) return setError("파일을 골라 주세요.");
    if (file.size > MAX_BYTES) return setError("파일이 너무 큽니다. (최대 950KB) 송장번호·받는 분·전화번호 열만 남겨 저장해 주세요.");
    setPending(true);
    const data = new FormData();
    data.set("file", file);
    const res = await adminPreviewTracking(data);
    setPending(false);
    if (!res.ok) return setError(res.error);
    setPreview(res.data);
  };

  const onApply = async () => {
    if (!matched.length) return;
    const what = markShipped ? `송장번호를 입력하고 출고 완료로 바꿉니다${sendEmail ? " (출고 안내 메일 발송)" : ""}` : "송장번호를 입력합니다";
    if (!window.confirm(`${matched.length}건의 ${what}. 진행할까요?`)) return;
    setPending(true);
    setError(null);
    const res = await adminApplyTracking(
      matched.map((m) => ({ orderId: m.orderId!, trackingNumber: m.trackingNumber })),
      { markShipped, sendEmail: markShipped && sendEmail },
    );
    setPending(false);
    if (!res.ok) return setError(res.error);
    setDone(res.data);
    setPreview(null);
    setFile(null);
    router.refresh();
  };

  if (done) {
    const ok = done.filter((r) => r.ok);
    const failed = done.filter((r) => !r.ok);
    const mailed = done.filter((r) => r.mailedTo);
    const mailFailed = done.filter((r) => r.mailError);
    return (
      <div className="flex flex-col gap-4">
        <FormMessage type={failed.length ? "error" : "success"}>
          {`송장번호 ${ok.length}건 입력 완료${ok.some((r) => r.shipped) ? ` · 출고 완료 ${ok.filter((r) => r.shipped).length}건` : ""}${mailed.length ? ` · 출고 안내 메일 ${mailed.length}건` : ""}${failed.length ? ` · 실패 ${failed.length}건` : ""}`}
        </FormMessage>
        {(failed.length > 0 || mailFailed.length > 0) && (
          <ul className="flex flex-col gap-1 text-sm">
            {failed.map((r, i) => (
              <li key={`f${i}`} className="text-red-700">
                {r.orderNumber ?? "-"}: {r.error}
              </li>
            ))}
            {mailFailed.map((r, i) => (
              <li key={`m${i}`} className="text-red-700">
                {r.orderNumber}: 메일 못 보냄 — {r.mailError}
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={() => setDone(null)} className="h-11 border border-primary px-5 text-sm font-medium text-primary hover:bg-primary hover:text-secondary">
            다른 파일 올리기
          </button>
          <Link href="/admin/orders?status=shipped" className="inline-flex h-11 items-center bg-primary px-5 text-sm font-medium text-secondary hover:opacity-80">
            출고 완료 주문 보기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onPreview} className="flex flex-col gap-3">
        <label htmlFor="ti-file" className="text-sm font-medium text-primary">
          택배사 결과 파일 (.xlsx 또는 .csv)
        </label>
        <input
          id="ti-file"
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setPreview(null);
          }}
          className="block w-full max-w-xl border border-dashed border-line bg-secondary px-4 py-4 text-sm text-sub file:mr-4 file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:text-secondary"
        />
        <p className="text-xs leading-relaxed text-sub">
          머리글(첫 줄)에 &lsquo;송장&rsquo;이 들어간 열(예: 운송장번호)이 있어야 합니다. 주문번호(TO-…)가 있으면 그것으로, 없으면 받는 분 이름 + 전화번호로 주문을 찾습니다. 옛 엑셀 형식(.xls)은
          엑셀에서 .xlsx 로 다시 저장해 올려 주세요.
        </p>
        <div>
          <button type="submit" disabled={pending || !file} className="h-11 bg-primary px-5 text-sm font-medium text-secondary hover:opacity-80 disabled:opacity-40">
            {pending && !preview ? "읽는 중…" : "미리보기"}
          </button>
        </div>
      </form>

      {error && <FormMessage type="error">{error}</FormMessage>}

      {preview && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-primary">
            파일 {preview.length}줄 중 <strong>입력할 송장 {matched.length}건</strong>
            {preview.some((m) => m.result === "same") && <span className="text-sub"> · 이미 같은 번호 {preview.filter((m) => m.result === "same").length}건</span>}
            {preview.some((m) => m.result === "skip") && <span className="text-red-700"> · 연결 못 함 {preview.filter((m) => m.result === "skip").length}건</span>}
          </p>
          <div className="max-h-[480px] overflow-auto border border-line">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-secondary text-xs text-sub">
                <tr>
                  <th className="px-3 py-2 font-medium">줄</th>
                  <th className="px-3 py-2 font-medium">송장번호</th>
                  <th className="px-3 py-2 font-medium">받는 분</th>
                  <th className="px-3 py-2 font-medium">주문</th>
                  <th className="px-3 py-2 font-medium">결과</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((m) => (
                  <tr key={m.line} className="border-t border-line">
                    <td className="px-3 py-2 text-sub">{m.line}</td>
                    <td className="px-3 py-2 font-mono text-xs">{m.trackingNumber}</td>
                    <td className="px-3 py-2">{m.recipient || "-"}</td>
                    <td className="px-3 py-2">{m.orderNumber ?? "-"}</td>
                    <td className={`px-3 py-2 text-xs ${m.result === "skip" ? "text-red-700" : m.result === "same" ? "text-sub" : "text-primary"}`}>
                      {m.result === "matched" ? "입력" : m.result === "same" ? "그대로" : "건너뜀"}
                      {m.note && <span className="block text-sub">{m.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2.5">
            <label htmlFor="ti-ship" className="flex cursor-pointer items-center gap-2.5 text-sm text-primary">
              <input id="ti-ship" type="checkbox" checked={markShipped} onChange={(e) => setMarkShipped(e.target.checked)} className="h-4 w-4 accent-[#22211e]" />
              입력하면서 주문 상태를 &lsquo;출고 완료&rsquo;로 바꾸기
            </label>
            {markShipped && (
              <label htmlFor="ti-mail" className="flex cursor-pointer items-center gap-2.5 text-sm text-primary">
                <input id="ti-mail" type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="h-4 w-4 accent-[#22211e]" disabled={!mailReady} />
                고객에게 출고 안내 메일 보내기 (송장번호·배송 조회 링크){!mailReady && <span className="text-xs text-sub"> — 메일 설정이 없어 보낼 수 없습니다</span>}
              </label>
            )}
          </div>
          <div>
            <button type="button" onClick={() => void onApply()} disabled={pending || matched.length === 0} className="h-11 bg-primary px-5 text-sm font-medium text-secondary hover:opacity-80 disabled:opacity-40">
              {pending ? "처리 중…" : `송장번호 ${matched.length}건 입력`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
