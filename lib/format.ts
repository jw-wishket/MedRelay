// 서버/클라이언트 locale 불일치로 인한 hydration 오류를 막기 위해
// 명시적 옵션 기반 포맷터 사용. ko-KR로 고정된 ISO-like 문자열 반환.
const FORMATTER = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Seoul",
});

export function formatDateTime(input: string | Date): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return FORMATTER.format(d).replace(/\./g, ".").trim();
}
