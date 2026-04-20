"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ACCOUNTS = [
  { email: "req@upper.test",       label: "김요청 · 서울상급종합병원",  role: "requester" },
  { email: "acc@gangnam.test",     label: "이강남 · 강남재활요양병원",  role: "acceptor"  },
  { email: "acc@eunpyeong.test",   label: "박은평 · 은평협력병원",      role: "acceptor"  },
  { email: "acc@suwon.test",       label: "최수원 · 수원재활병원",      role: "acceptor"  },
  { email: "acc@seongnam.test",    label: "정성남 · 성남요양병원",      role: "acceptor"  },
  { email: "acc@incheon.test",     label: "한인천 · 인천연계병원",      role: "acceptor"  },
];

const PASSWORD = "medrelay123";

export default function DevQuickLogin() {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function login(email: string) {
    setLoading(email);
    setErr("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: PASSWORD,
    });
    setLoading(null);
    if (error) {
      setErr(error.message);
      return;
    }
    router.refresh();
    router.push("/");
  }

  return (
    <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-4">
      <p className="mb-3 text-xs font-semibold text-amber-800">
        🔧 개발용 빠른 로그인 (localhost 전용)
      </p>
      <div className="grid gap-1.5">
        {ACCOUNTS.map((a) => (
          <button
            key={a.email}
            onClick={() => login(a.email)}
            disabled={loading !== null}
            className="flex items-center justify-between rounded border border-amber-300 bg-white px-3 py-2 text-left text-xs hover:bg-amber-100 disabled:opacity-60"
          >
            <span>
              <span className="font-medium">{a.label}</span>
              <span className="ml-2 text-amber-700">
                {a.role === "requester" ? "요청자" : "수용자"}
              </span>
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {loading === a.email ? "..." : a.email}
            </span>
          </button>
        ))}
      </div>
      {err && (
        <p className="mt-2 rounded bg-rose-100 p-2 text-xs text-rose-700">{err}</p>
      )}
    </div>
  );
}
