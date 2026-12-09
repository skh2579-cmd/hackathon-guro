// 표시용 포맷 (한국 시간 기준)
const dateFmt = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });
const dateTimeFmt = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });
/** DB DATE 컬럼(시간 없음)은 UTC 자정으로 저장되므로 UTC 기준으로 표시 */
const dayFmt = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "UTC" });

export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
export const formatDateTime = (d: Date | string) => dateTimeFmt.format(new Date(d));
export const formatDay = (d: Date | string | null | undefined) => (d ? dayFmt.format(new Date(d)) : "-");
export const formatKRW = (n: number | null | undefined) => (n === null || n === undefined ? "-" : `${n.toLocaleString("ko-KR")}원`);
export const formatBytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
