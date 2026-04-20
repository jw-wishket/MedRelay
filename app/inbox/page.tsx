import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import { formatDateTime } from "@/lib/format";

type InboxRow = {
  id: string;
  response: string;
  created_at: string;
  transfer_requests: {
    id: string;
    status: string;
    primary_diagnosis: string;
    preferred_region: string;
    created_at: string;
    age_group: string;
    gender: string;
  };
};

export default async function InboxPage() {
  const profile = await requireRole("acceptor");
  const supabase = createClient();

  const { data: candidates } = await supabase
    .from("transfer_candidates")
    .select(
      `
        id,
        response,
        created_at,
        transfer_requests!inner (
          id, status, primary_diagnosis, preferred_region, created_at, age_group, gender
        )
      `
    )
    .eq("partner_hospital_id", profile.hospital_id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <>
    <AppHeader />
    <main className="mx-auto max-w-4xl p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">받은 요청</h1>
        <p className="text-sm text-slate-500">{profile.name} · 수용자</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white">
        {!candidates || candidates.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-500">
              아직 받은 요청이 없습니다.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              상급병원에서 회송 요청이 들어오면 여기에 표시됩니다.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {(candidates as unknown as InboxRow[]).map((c) => {
              const r = c.transfer_requests;
              return (
                <li key={c.id}>
                  <Link
                    href={`/inbox/${r.id}`}
                    className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-medium">{r.primary_diagnosis}</p>
                      <p className="text-xs text-slate-500">
                        {r.age_group} {r.gender} · {r.preferred_region} ·{" "}
                        {formatDateTime(r.created_at)}
                      </p>
                    </div>
                    <ResponseBadge response={c.response} status={r.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
    </>
  );
}

function ResponseBadge({
  response,
  status,
}: {
  response: string;
  status: string;
}) {
  // 자기 병원이 수용하지 않았는데 요청이 accepted면 "마감"으로 표시
  if (response === "pending" && (status === "accepted" || status === "rejected" || status === "completed" || status === "cancelled")) {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        마감
      </span>
    );
  }
  const m: Record<string, { label: string; cls: string }> = {
    pending:  { label: "신규",   cls: "bg-amber-50 text-amber-700" },
    accepted: { label: "수용",   cls: "bg-emerald-50 text-emerald-700" },
    rejected: { label: "거절",   cls: "bg-rose-50 text-rose-700" },
  };
  const mm = m[response] ?? { label: response, cls: "bg-slate-100 text-slate-600" };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${mm.cls}`}>
      {mm.label}
    </span>
  );
}
