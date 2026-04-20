"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateBedsAction(input: {
  hospitalId: string;
  totalBeds: number;
  availableBeds: number;
}) {
  if (input.availableBeds > input.totalBeds) {
    return { error: "가용 병상은 전체 병상보다 클 수 없습니다." };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("hospitals")
    .update({
      total_beds: input.totalBeds,
      available_beds: input.availableBeds,
      beds_updated_at: new Date().toISOString(),
    })
    .eq("id", input.hospitalId);

  if (error) return { error: error.message };

  revalidatePath("/settings/beds");
  return { ok: true };
}
