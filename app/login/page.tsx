import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LoginForm from "./LoginForm";
import DevQuickLogin from "./DevQuickLogin";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { message?: string; error?: string };
}) {
  // 이미 로그인된 사용자는 역할별 홈으로
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profile) {
      redirect(profile.role === "requester" ? "/dashboard" : "/inbox");
    }
  }
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">MedRelay</h1>
          <p className="mt-1 text-sm text-slate-500">
            상급병원 ↔ 협력병원 환자 회송 플랫폼
          </p>
        </div>

        <LoginForm />

        {process.env.NODE_ENV !== "production" && <DevQuickLogin />}

        {searchParams.message && (
          <p className="mt-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
            {searchParams.message}
          </p>
        )}
        {searchParams.error && (
          <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700">
            {searchParams.error}
          </p>
        )}

        <p className="mt-6 text-xs text-slate-400">
          로그인 시{" "}
          <Link href="/terms" className="underline underline-offset-2">
            이용약관
          </Link>
          과{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            개인정보 처리방침
          </Link>
          에 동의하는 것으로 간주됩니다.
        </p>
      </div>
    </main>
  );
}
