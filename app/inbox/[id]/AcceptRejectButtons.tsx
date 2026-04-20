"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { acceptAction, rejectAction } from "./actions";

export default function AcceptRejectButtons({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");

  function onAccept() {
    start(async () => {
      const res = await acceptAction(requestId, note);
      if (res?.error) alert(res.error);
      else router.refresh();
    });
  }

  function onReject() {
    if (!confirm("이 요청을 거절하시겠습니까?")) return;
    start(async () => {
      const res = await rejectAction(requestId, note);
      if (res?.error) alert(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-xs text-slate-500">메모 (선택)</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="예) 병실 301호 배정 가능, 도착 예정 시각 등"
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-600"
          maxLength={200}
        />
      </label>
      <div className="flex gap-2">
        <button
          onClick={onAccept}
          disabled={pending}
          className="flex-1 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          {pending ? "처리 중..." : "수용"}
        </button>
        <button
          onClick={onReject}
          disabled={pending}
          className="flex-1 rounded-md border border-rose-300 bg-white px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
        >
          불가
        </button>
      </div>
    </div>
  );
}
