import { requireRole } from "@/lib/auth/guards";
import TransferRequestForm from "@/components/forms/TransferRequestForm";
import AppHeader from "@/components/AppHeader";
import Link from "next/link";

export default async function NewRequestPage() {
  const profile = await requireRole("requester");

  return (
    <>
    <AppHeader />
    <main className="mx-auto max-w-2xl p-6">
      <header className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">새 회송 요청</h1>
          <p className="text-sm text-slate-500">
            {profile.name} · 환자 식별정보(이름·주민번호·차트번호)는 저장되지 않습니다.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="text-sm text-slate-500 underline underline-offset-2 hover:text-slate-700"
        >
          취소
        </Link>
      </header>

      <TransferRequestForm />
    </main>
    </>
  );
}
