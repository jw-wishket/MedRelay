import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AppUser, UserRole } from "@/lib/types";

// 로그인 필수. 프로필이 없으면 /onboarding으로 보냄.
export async function requireUser(): Promise<AppUser> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("id, hospital_id, role, name, email, phone")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  return profile as AppUser;
}

// 역할 제한 가드. 기대하지 않은 역할이면 각자의 홈으로 보냄.
export async function requireRole(role: UserRole): Promise<AppUser> {
  const profile = await requireUser();
  if (profile.role !== role) {
    redirect(profile.role === "requester" ? "/dashboard" : "/inbox");
  }
  return profile;
}
