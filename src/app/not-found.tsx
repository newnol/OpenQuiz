import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl space-y-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">404</p>
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">Page not found</h1>
      <p className="text-slate-600">The page you requested does not exist or you may not have access to it.</p>
      <Link href="/dashboard" className="inline-flex rounded-md bg-slate-900 px-4 py-2 text-white">
        Go to dashboard
      </Link>
    </main>
  );
}
