import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import RequesterActions from "./RequesterActions";
import { formatDateTime } from "@/lib/format";

type Candidate = {
  id: string;
  response: string;
  responded_at: string | null;
  response_note: string | null;
  partner_hospital_id: string;
  hospitals: { name: string; region: string | null } | null;
};

export default async function RequestDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const profile = await requireUser();
  const supabase = createClient();

  const { data: req } = await supabase
    .from("transfer_requests")
    .select("*")
    .eq("id", params.id)
    .maybeSingle();

  if (!req) notFound();

  // 요청자 병원이 아니면 협력병원의 인박스 뷰로 보냄
  if (req.requester_hospital_id !== profile.hospital_id) {
    redirect(`/inbox/${params.id}`);
  }

  const { data: candidates } = await supabase
    .from("transfer_candidates")
    .select(
      "id, response, responded_at, response_note, partner_hospital_id, hospitals!transfer_candidates_partner_hospital_id_fkey(name, region)"
    )
    .eq("request_id", params.id)
    .order("created_at", { ascending: true });

  const rows = (candidates ?? []) as unknown as Candidate[];

  return (
    <>
    <AppHeader />
    <main className="mx-auto max-w-3xl p-6">
      <header className="mb-6">
        <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-700">
          ← 대시보드
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">요청 상세</h1>
        <StatusBadge status={req.status} />
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-500">환자 정보</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <Row label="연령" value={req.age_group} />
          <Row label="성별" value={req.gender} />
          <Row label="주진단" value={req.primary_diagnosis} span />
          <Row label="ADL" value={adlLabel(req.adl_level)} />
          <Row label="산소" value={req.oxygen_required ? "필요" : "불필요"} />
          <Row label="감염" value={req.infection_status} />
          <Row label="선호 지역" value={req.preferred_region} />
          {req.notes && <Row label="특이사항" value={req.notes} span />}
        </dl>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-500">
          후보 협력병원 ({rows.length})
        </h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {rows.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">{c.hospitals?.name ?? "—"}</p>
                <p className="text-xs text-slate-500">
                  {c.hospitals?.region ?? ""}
                  {c.responded_at && ` · ${formatDateTime(c.responded_at)}`}
                </p>
                {c.response_note && (
                  <p className="mt-1 text-xs text-slate-600">
                    &ldquo;{c.response_note}&rdquo;
                  </p>
                )}
              </div>
              <CandidateBadge response={c.response} />
            </li>
          ))}
        </ul>
      </section>

      <RequesterActions requestId={req.id} status={req.status} />
    </main>
    </>
  );
}

function Row({
  label,
  value,
  span,
}: {
  label: string;
  value: string;
  span?: boolean;
}) {
  return (
    <div className={span ? "col-span-2" : ""}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function adlLabel(v: string) {
  return { independent: "독립", partial: "부분 보조", total: "전적 보조" }[v] ?? v;
}

function StatusBadge({ status }: { status: string }) {
  const m: Record<string, { label: string; cls: string }> = {
    pending:   { label: "대기 중",   cls: "bg-slate-100 text-slate-700" },
    viewed:    { label: "열람됨",    cls: "bg-sky-50 text-sky-700" },
    accepted:  { label: "수용됨",    cls: "bg-emerald-50 text-emerald-700" },
    rejected:  { label: "전원 거절", cls: "bg-rose-50 text-rose-700" },
    completed: { label: "완료",      cls: "bg-indigo-50 text-indigo-700" },
    cancelled: { label: "취소",      cls: "bg-slate-100 text-slate-500" },
  };
  const x = m[status] ?? { label: status, cls: "bg-slate-100 text-slate-600" };
  return (
    <span
      className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${x.cls}`}
    >
      {x.label}
    </span>
  );
}

function CandidateBadge({ response }: { response: string }) {
  const m: Record<string, { label: string; cls: string }> = {
    pending:  { label: "응답 대기", cls: "bg-slate-100 text-slate-600" },
    accepted: { label: "수용",      cls: "bg-emerald-50 text-emerald-700" },
    rejected: { label: "불가",      cls: "bg-rose-50 text-rose-700" },
  };
  const x = m[response] ?? { label: response, cls: "bg-slate-100 text-slate-600" };
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${x.cls}`}
    >
      {x.label}
    </span>
  );
}
