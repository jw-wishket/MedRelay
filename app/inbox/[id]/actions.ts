"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function acceptAction(requestId: string, note: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("accept_transfer_request", {
    p_request_id: requestId,
    p_note: note || null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/inbox/${requestId}`);
  revalidatePath("/inbox");
  return { ok: true };
}

export async function rejectAction(requestId: string, note: string) {
  const supabase = createClient();
  const { error } = await supabase.rpc("reject_transfer_request", {
    p_request_id: requestId,
    p_note: note || null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/inbox/${requestId}`);
  revalidatePath("/inbox");
  return { ok: true };
}
