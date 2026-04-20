import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import NotificationBell from "./NotificationBell";

export default async function AppHeader() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("name, role, hospital_id, hospitals(name)")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  const role = profile.role as string;
  const hospitalName = (profile.hospitals as unknown as { name: string } | null)?.name;
  const home = role === "requester" ? "/dashboard" : "/inbox";

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-4">
          <Link href={home} className="text-sm font-semibold tracking-tight">
            MedRelay
          </Link>
          <nav className="hidden gap-3 text-sm text-slate-600 sm:flex">
            {role === "requester" ? (
              <>
                <Link href="/dashboard" className="hover:text-slate-900">
                  대시보드
                </Link>
                <Link href="/requests/new" className="hover:text-slate-900">
                  새 요청
                </Link>
              </>
            ) : (
              <>
                <Link href="/inbox" className="hover:text-slate-900">
                  인박스
                </Link>
                <Link href="/settings/beds" className="hover:text-slate-900">
                  병상 관리
                </Link>
              </>
            )}
            <Link href="/audit" className="hover:text-slate-900">
              감사 로그
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right text-xs text-slate-500 sm:block">
            <div className="font-medium text-slate-700">{profile.name}</div>
            <div>
              {hospitalName}
              {" · "}
              {role === "requester" ? "요청자" : "수용자"}
            </div>
          </div>
          <NotificationBell userRole={role} />
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="text-xs text-slate-500 hover:text-slate-700"
            >
              로그아웃
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
