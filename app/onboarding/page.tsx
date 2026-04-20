import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function OnboardingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    redirect(profile.role === "requester" ? "/dashboard" : "/inbox");
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">계정 등록 중</h1>
        <p className="mt-2 text-sm text-slate-600">
          관리자에게 본 계정({user.email})을 병원에 연결해달라고 요청해주세요.
          연결이 완료되면 자동으로 대시보드로 이동합니다.
        </p>
        <form action="/auth/signout" method="post" className="mt-6">
          <button
            type="submit"
            className="text-sm text-slate-500 underline underline-offset-2 hover:text-slate-700"
          >
            로그아웃
          </button>
        </form>
      </div>
    </main>
  );
}
