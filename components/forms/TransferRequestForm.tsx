"use client";

import { useFormState, useFormStatus } from "react-dom";
import {
  createTransferRequestAction,
  type CreateRequestState,
} from "@/app/requests/new/actions";

const REGIONS = ["서울", "경기남부", "경기북부", "인천", "기타"] as const;
const INFECTION = ["none", "MRSA", "VRE", "CRE", "CRAB", "C.diff"] as const;

export default function TransferRequestForm() {
  const [state, formAction] = useFormState<CreateRequestState, FormData>(
    createTransferRequestAction,
    {}
  );

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="연령대 (예: 70대)" required>
          <input
            name="age_group"
            required
            className={inputCls}
            placeholder="70대"
          />
        </Field>
        <Field label="성별" required>
          <select name="gender" required className={inputCls} defaultValue="">
            <option value="" disabled>
              선택
            </option>
            <option value="남">남</option>
            <option value="여">여</option>
          </select>
        </Field>
      </div>

      <Field label="주진단 (간단히)" required>
        <input
          name="primary_diagnosis"
          required
          className={inputCls}
          placeholder="뇌경색 후유증, 폐렴 회복기 등"
          maxLength={120}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="일상생활 수행 (ADL)" required>
          <select
            name="adl_level"
            required
            className={inputCls}
            defaultValue="partial"
          >
            <option value="independent">독립</option>
            <option value="partial">부분 보조</option>
            <option value="total">전적 보조</option>
          </select>
        </Field>
        <Field label="감염 상태">
          <select
            name="infection_status"
            className={inputCls}
            defaultValue="none"
          >
            {INFECTION.map((i) => (
              <option key={i} value={i}>
                {i === "none" ? "없음" : i}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 items-end">
        <Field label="선호 지역" required>
          <select
            name="preferred_region"
            required
            className={inputCls}
            defaultValue=""
          >
            <option value="" disabled>
              선택
            </option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" name="oxygen_required" className="h-4 w-4" />
          <span>산소 필요</span>
        </label>
      </div>

      <Field label="특이사항 (선택)">
        <textarea
          name="notes"
          rows={3}
          className={inputCls}
          placeholder="영양, 약물, 간병인 동반 여부 등"
          maxLength={500}
        />
      </Field>

      <label className="flex items-start gap-2 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-0.5 h-4 w-4"
        />
        <span>
          민감정보(진단·감염 상태) 처리에 동의합니다. 환자 식별정보(이름·주민번호·차트번호)는 입력하지 않았음을 확인합니다.
        </span>
      </label>

      {state.error && (
        <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "전송 중..." : "회송 요청 등록"}
    </button>
  );
}

const inputCls =
  "block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-600";
