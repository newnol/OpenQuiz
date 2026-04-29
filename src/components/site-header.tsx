import Link from "next/link";

import { signOutAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="mb-10 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
      <div>
        <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
          StudyPilot AI
        </Link>
        <p className="text-sm text-slate-500">Grounded study plans, flashcards, quizzes, and adaptive review.</p>
      </div>

      <nav className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        {user ? (
          <>
            <Link href="/dashboard" className="rounded-md px-3 py-2 hover:bg-slate-100">
              Dashboard
            </Link>
            <Link href="/exams/new" className="rounded-md px-3 py-2 hover:bg-slate-100">
              New exam
            </Link>
            <span className="rounded-md bg-slate-100 px-3 py-2">{user.name || user.email}</span>
            <form action={signOutAction}>
              <button className="rounded-md border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-100" type="submit">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/sign-in" className="rounded-md px-3 py-2 hover:bg-slate-100">
              Sign in
            </Link>
            <Link href="/sign-up" className="rounded-md bg-slate-900 px-4 py-2 text-white">
              Start free
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
