import Link from "next/link";

import { Badge } from "@/components/badge";
import { Card } from "@/components/card";

const featureCards = [
  {
    title: "Grounded generation",
    body: "Every flashcard and quiz question is tied back to uploaded source chunks so students can trust the material.",
  },
  {
    title: "Backward planning",
    body: "The app builds daily work from the exam date, available minutes, and weak-topic signals.",
  },
  {
    title: "Adaptive review",
    body: "Quiz performance feeds future review tasks so hard topics show up more often and mastered topics back off.",
  },
];

export default function HomePage() {
  return (
    <main className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-8 py-12 text-white shadow-card">
        <Badge className="bg-white/10 text-white">Production-ready starter</Badge>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
              Upload lecture materials and turn them into a real exam-prep system.
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-slate-300">
              StudyPilot AI generates grounded summaries, flashcards, quizzes, and a day-by-day study plan that adapts when the student struggles.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/sign-up" className="rounded-md bg-white px-5 py-3 font-medium text-slate-950">
                Create account
              </Link>
              <Link href="/sign-in" className="rounded-md border border-white/20 px-5 py-3 font-medium text-white">
                Sign in
              </Link>
            </div>
          </div>

          <Card className="bg-white/5 p-6 text-white ring-1 ring-white/10">
            <p className="text-sm uppercase tracking-wide text-slate-300">What ships in this build</p>
            <ul className="mt-4 space-y-3 text-sm text-slate-100">
              <li>• Email/password auth with secure sessions</li>
              <li>• PDF, DOCX, PPTX, TXT, Markdown, and pasted-notes ingestion</li>
              <li>• Prisma + PostgreSQL schema with pgvector integration</li>
              <li>• OpenAI-backed summaries, flashcards, quizzes, and study plans</li>
              <li>• Adaptive task creation from weak quiz topics</li>
            </ul>
          </Card>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {featureCards.map((item) => (
          <Card key={item.title}>
            <h2 className="text-lg font-semibold text-slate-900">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
          </Card>
        ))}
      </section>
    </main>
  );
}
