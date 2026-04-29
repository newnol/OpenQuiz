"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { AuthFormState } from "@/actions/auth";

const initialState: AuthFormState = {};

type Props = {
  mode: "sign-in" | "sign-up";
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
};

export function AuthForm({ mode, action }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const isSignUp = mode === "sign-up";

  return (
    <form action={formAction} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      {isSignUp ? (
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Name</span>
          <input name="name" required placeholder="Ada Lovelace" />
        </label>
      ) : null}

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">Email</span>
        <input name="email" type="email" required placeholder="you@example.com" />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">Password</span>
        <input name="password" type="password" required minLength={8} placeholder="Minimum 8 characters" />
      </label>

      {state.error ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p> : null}

      <button disabled={pending} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60">
        {pending ? "Working…" : isSignUp ? "Create account" : "Sign in"}
      </button>

      <p className="text-sm text-slate-500">
        {isSignUp ? "Already have an account?" : "Need an account?"} {" "}
        <Link className="font-medium text-slate-900 underline" href={isSignUp ? "/sign-in" : "/sign-up"}>
          {isSignUp ? "Sign in" : "Create one"}
        </Link>
      </p>
    </form>
  );
}
