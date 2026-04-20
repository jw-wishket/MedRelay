"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeRequestAction, cancelRequestAction } from "./actions";

export default function RequesterActions({
  requestId,
  status,
}: {
  requestId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const canComplete = status === "accepted";
  const canCancel = status === "pending" || status === "viewed";

  if (!canComplete && !canCancel) return null;

  return (
    <section className="mt-6 flex gap-2">
      {canComplete && (
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await completeRequestAction(requestId);
              if (res?.error) alert(res.error);
              else router.refresh();
            })
          }
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          {pending ? "처리 중..." : "완료 처리"}
        </button>
      )}
      {canCancel && (
        <button
          disabled={pending}
          onClick={() => {
            if (!confirm("이 요청을 취소하시겠습니까?")) return;
            start(async () => {
              const res = await cancelRequestAction(requestId);
              if (res?.error) alert(res.error);
              else router.refresh();
            });
          }}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          요청 취소
        </button>
      )}
    </section>
  );
}
