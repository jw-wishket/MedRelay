import { requireRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import AppHeader from "@/components/AppHeader";
import BedsForm from "./BedsForm";

export default async function BedsSettingsPage() {
  const profile = await requireRole("acceptor");
  const supabase = createClient();

  const { data: hospital } = await supabase
    .from("hospitals")
    .select("id, name, total_beds, available_beds, beds_updated_at")
    .eq("id", profile.hospital_id)
    .maybeSingle();

  if (!hospital) {
    return (
      <>
        <AppHeader />
        <main className="mx-auto max-w-xl p-6">
          <p className="text-sm text-slate-500">병원 정보를 찾을 수 없습니다.</p>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-xl p-6">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold">병상 관리</h1>
          <p className="text-sm text-slate-500">{hospital.name}</p>
        </header>

        <BedsForm
          hospitalId={hospital.id}
          totalBeds={hospital.total_beds}
          availableBeds={hospital.available_beds}
          updatedAt={hospital.beds_updated_at}
        />

        <p className="mt-4 text-xs text-slate-400">
          수용 요청 응답 속도가 가용 병상 신뢰도를 대체합니다. 가용 병상은 참고 정보로만
          사용되며, 요청 매칭에는 영향을 주지 않습니다.
        </p>
      </main>
    </>
  );
}
