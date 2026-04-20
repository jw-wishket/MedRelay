import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import AcceptRejectButtons from "./AcceptRejectButtons";

export default async function InboxDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const profile = await requireRole("acceptor");
  const supabase = createClient();

  const { data: req } = await supabase
    .from("transfer_requests")
    .select("*")
    .eq("id", params.id)
    .maybeSingle();

  if (!req) notFound();

  // 우리 병원이 후보가 아니면 접근 차단
  const { data: candidate } = await supabase
    .from("transfer_candidates")
    .select("id, response, responded_at, response_note")
    .eq("request_id", params.id)
    .eq("partner_hospital_id", profile.hospital_id)
    .maybeSingle();

  if (!candidate) redirect("/inbox");

  // 열람 기록 (viewed 전환은 요청자 뷰에만 해당하지만, 감사 로그는 남김)
  await supabase.from("audit_logs").insert({
    user_id: profile.id,
    hospital_id: profile.hospital_id,
    action: "request.view",
    target_type: "transfer_request",
    target_id: params.id,
  });

  const closedByOthers =
    candidate.response === "pending" &&
    (req.status === "accepted" ||
      req.status === "completed" ||
      req.status === "cancelled" ||
      req.status === "rejected");

  return (
    <>
    <AppHeader />
    <main className="mx-auto max-w-3xl p-6">
      <header className="mb-6">
        <Link href="/inbox" className="text-sm text-slate-500 hover:text-slate-700">
          ← 인박스
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">요청 상세</h1>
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
        {closedByOthers && (
          <p className="mb-3 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
            다른 병원이 이미 응답해 마감되었습니다.
          </p>
        )}
        {candidate.response !== "pending" && (
          <p className="mb-3 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
            내 응답:{" "}
            <strong>
              {candidate.response === "accepted" ? "수용" : "불가"}
            </strong>
            {candidate.response_note &&
              ` — \u201C${candidate.response_note}\u201D`}
          </p>
        )}
        {candidate.response === "pending" && !closedByOthers && (
          <AcceptRejectButtons requestId={req.id} />
        )}
      </section>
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
