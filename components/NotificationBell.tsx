"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/format";

type Notification = {
  id: string;
  type: string;
  payload: { request_id?: string; accepted_by?: string };
  read_at: string | null;
  created_at: string;
};

const POLL_INTERVAL_MS = 5_000;

export default function NotificationBell({ userRole }: { userRole: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const supabaseRef = useRef(createClient());

  useEffect(() => {
    let alive = true;

    async function load() {
      const { data } = await supabaseRef.current
        .from("notifications")
        .select("id, type, payload, read_at, created_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (alive && data) setItems(data as Notification[]);
    }

    load();
    const t = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const unread = items.filter((n) => !n.read_at).length;

  async function markAllRead() {
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    if (ids.length === 0) return;
    await supabaseRef.current
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .in("id", ids);
    setItems((prev) =>
      prev.map((n) =>
        ids.includes(n.id) ? { ...n, read_at: new Date().toISOString() } : n
      )
    );
  }

  function hrefFor(n: Notification) {
    const id = n.payload?.request_id;
    if (!id) return "#";
    return userRole === "requester" ? `/requests/${id}` : `/inbox/${id}`;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        aria-label="알림"
      >
        <BellIcon />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-20 w-80 rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
            <span className="text-sm font-semibold">알림</span>
            <button
              onClick={markAllRead}
              disabled={unread === 0}
              className="text-xs text-slate-500 hover:text-slate-700 disabled:opacity-40"
            >
              모두 읽음
            </button>
          </div>
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {items.length === 0 ? (
              <li className="p-4 text-center text-xs text-slate-500">
                알림이 없습니다.
              </li>
            ) : (
              items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={hrefFor(n)}
                    onClick={() => setOpen(false)}
                    className={`block px-3 py-2.5 text-sm hover:bg-slate-50 ${
                      n.read_at ? "text-slate-500" : "text-slate-900"
                    }`}
                  >
                    <p className="font-medium">{labelFor(n.type)}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDateTime(n.created_at)}
                    </p>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function labelFor(type: string) {
  return (
    {
      "transfer_request.new": "새 회송 요청이 도착했습니다",
      "transfer_request.accepted": "회송 요청이 수용되었습니다",
    } as Record<string, string>
  )[type] ?? type;
}

function BellIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}
