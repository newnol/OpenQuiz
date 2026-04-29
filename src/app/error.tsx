"use client";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl space-y-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-rose-500">Something went wrong</p>
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">The app hit an unexpected error.</h1>
      <p className="text-slate-600">{error.message}</p>
      <button onClick={() => reset()} className="inline-flex rounded-md bg-slate-900 px-4 py-2 text-white">
        Try again
      </button>
    </main>
  );
}
