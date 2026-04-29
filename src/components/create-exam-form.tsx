"use client";

import { useActionState } from "react";

import type { CreateExamState } from "@/actions/exams";

const initialState: CreateExamState = {};

type Props = {
  action: (state: CreateExamState, formData: FormData) => Promise<CreateExamState>;
};

export function CreateExamForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">Exam title</span>
          <input name="title" required placeholder="Biology Final" />
        </label>

        <label className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">Subject</span>
          <input name="subject" required placeholder="Biology" />
        </label>

        <label className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">Exam date</span>
          <input name="examDate" type="date" required />
        </label>

        <label className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">Target score</span>
          <input name="targetScore" type="number" min={1} max={100} placeholder="85" />
        </label>

        <label className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">Daily study minutes</span>
          <input name="dailyStudyMinutes" type="number" min={15} max={720} defaultValue={90} required />
        </label>

        <label className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">Timezone</span>
          <input name="timezone" defaultValue="Asia/Ho_Chi_Minh" required />
        </label>
      </div>

      {state.error ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p> : null}

      <button disabled={pending} className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60">
        {pending ? "Creating…" : "Create exam workspace"}
      </button>
    </form>
  );
}
