import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import Link from "next/link";
import { formatDateTime } from "@/lib/format";

type AuditRow = {
  id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  created_at: string;
  users: { name: string; email: string } | null;
};

export default async function AuditPage() {
  const profile = await requireUser();
  const supabase = createClient();

  const { data } = await supabase
    .from("audit_logs")
    .select(
      "id, action, target_type, target_id, created_at, users(name, email)"
    )
    .eq("hospital_id", profile.hospital_id)
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = (data ?? []) as unknown as AuditRow[];

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-4xl p-6">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold">감사 로그</h1>
          <p className="text-sm text-slate-500">
            본 병원에서 발생한 민감정보 접근·상태 변경 기록입니다.
          </p>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              아직 기록이 없습니다.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th className="px-4 py-3">시각</th>
                  <th className="px-4 py-3">사용자</th>
                  <th className="px-4 py-3">액션</th>
                  <th className="px-4 py-3">대상</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(r.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.users?.name ?? "—"}</div>
                      <div className="text-xs text-slate-500">
                        {r.users?.email ?? ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <ActionBadge action={r.action} />
                    </td>
                    <td className="px-4 py-3">
                      {r.target_type === "transfer_request" && r.target_id ? (
                        <Link
                          href={
                            profile.role === "requester"
                              ? `/requests/${r.target_id}`
                              : `/inbox/${r.target_id}`
                          }
                          className="text-xs text-slate-700 underline underline-offset-2 hover:text-slate-900"
                        >
                          요청 {r.target_id.slice(0, 8)}
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </>
  );
}

function ActionBadge({ action }: { action: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    "request.create":   { label: "요청 생성", cls: "bg-sky-50 text-sky-700" },
    "request.view":     { label: "요청 열람", cls: "bg-slate-100 text-slate-600" },
    "request.accept":   { label: "수용",     cls: "bg-emerald-50 text-emerald-700" },
    "request.reject":   { label: "거절",     cls: "bg-rose-50 text-rose-700" },
    "request.complete": { label: "완료",     cls: "bg-indigo-50 text-indigo-700" },
    "request.cancel":   { label: "취소",     cls: "bg-slate-100 text-slate-500" },
  };
  const m = map[action] ?? { label: action, cls: "bg-slate-100 text-slate-600" };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${m.cls}`}>
      {m.label}
    </span>
  );
}
