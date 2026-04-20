"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AdlLevel } from "@/lib/types";

export type CreateRequestState = { error?: string };

export async function createTransferRequestAction(
  _prev: CreateRequestState,
  formData: FormData
): Promise<CreateRequestState> {
  const consent = formData.get("consent");
  if (consent !== "on") {
    return { error: "민감정보 처리 동의에 체크해주세요." };
  }

  const payload = {
    p_age_group:         String(formData.get("age_group") ?? "").trim(),
    p_gender:            String(formData.get("gender") ?? "").trim(),
    p_primary_diagnosis: String(formData.get("primary_diagnosis") ?? "").trim(),
    p_adl_level:         String(formData.get("adl_level") ?? "independent") as AdlLevel,
    p_oxygen_required:   formData.get("oxygen_required") === "on",
    p_infection_status:  String(formData.get("infection_status") ?? "none").trim(),
    p_preferred_region:  String(formData.get("preferred_region") ?? "").trim(),
    p_notes:             String(formData.get("notes") ?? "").trim() || null,
  };

  if (!payload.p_age_group || !payload.p_gender || !payload.p_primary_diagnosis) {
    return { error: "연령대·성별·주진단은 필수입니다." };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("create_transfer_request", payload);

  if (error) {
    return { error: `요청 생성 실패: ${error.message}` };
  }

  redirect(`/requests/${data as string}`);
}
