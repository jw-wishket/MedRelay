"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function completeRequestAction(requestId: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("complete_transfer_request", {
    p_request_id: requestId,
  });
  if (error) return { error: error.message };
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function cancelRequestAction(requestId: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("cancel_transfer_request", {
    p_request_id: requestId,
  });
  if (error) return { error: error.message };
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
