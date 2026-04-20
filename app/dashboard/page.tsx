import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import { formatDateTime } from "@/lib/format";

export default async function DashboardPage() {
  const profile = await requireRole("requester");
  const supabase = createClient();

  const { data: requests } = await supabase
    .from("transfer_requests")
    .select("id, status, primary_diagnosis, preferred_region, created_at")
    .eq("requester_hospital_id", profile.hospital_id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <>
    <AppHeader />
    <main className="mx-auto max-w-4xl p-6">
      <header className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">회송 요청</h1>
          <p className="text-sm text-slate-500">{profile.name} · 요청자</p>
        </div>
        <Link
          href="/requests/new"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + 새 요청
        </Link>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white">
        {!requests || requests.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm text-slate-500">
              아직 등록된 요청이 없습니다.
            </p>
            <Link
              href="/requests/new"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              첫 번째 회송 요청 만들기
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {requests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/requests/${r.id}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium">{r.primary_diagnosis}</p>
                    <p className="text-xs text-slate-500">
                      {r.preferred_region} · {formatDateTime(r.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, { label: string; cls: string }> = {
    pending:   { label: "대기",   cls: "bg-slate-100 text-slate-700" },
    viewed:    { label: "열람",   cls: "bg-sky-50 text-sky-700" },
    accepted:  { label: "수용됨", cls: "bg-emerald-50 text-emerald-700" },
    rejected:  { label: "거절됨", cls: "bg-rose-50 text-rose-700" },
    completed: { label: "완료",   cls: "bg-indigo-50 text-indigo-700" },
    cancelled: { label: "취소",   cls: "bg-slate-100 text-slate-500" },
  };
  const m = labels[status] ?? { label: status, cls: "bg-slate-100 text-slate-600" };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${m.cls}`}>
      {m.label}
    </span>
  );
}
