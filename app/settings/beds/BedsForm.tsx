"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateBedsAction } from "./actions";
import { formatDateTime } from "@/lib/format";

export default function BedsForm({
  hospitalId,
  totalBeds,
  availableBeds,
  updatedAt,
}: {
  hospitalId: string;
  totalBeds: number | null;
  availableBeds: number | null;
  updatedAt: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [total, setTotal] = useState(totalBeds ?? 0);
  const [avail, setAvail] = useState(availableBeds ?? 0);
  const [message, setMessage] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (avail > total) {
      setMessage("가용 병상은 전체 병상보다 클 수 없습니다.");
      return;
    }
    start(async () => {
      const res = await updateBedsAction({
        hospitalId,
        totalBeds: total,
        availableBeds: avail,
      });
      if (res?.error) {
        setMessage(res.error);
        return;
      }
      setMessage("저장되었습니다.");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="전체 병상">
          <input
            type="number"
            min={0}
            value={total}
            onChange={(e) => setTotal(Number(e.target.value))}
            className={inputCls}
          />
        </Field>
        <Field label="가용 병상">
          <input
            type="number"
            min={0}
            value={avail}
            onChange={(e) => setAvail(Number(e.target.value))}
            className={inputCls}
          />
        </Field>
      </div>

      <p className="text-xs text-slate-500">
        최근 업데이트:{" "}
        {updatedAt ? formatDateTime(updatedAt) : "기록 없음"}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "저장 중..." : "저장"}
      </button>

      {message && (
        <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-700">
          {message}
        </p>
      )}
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

const inputCls =
  "block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-600";
