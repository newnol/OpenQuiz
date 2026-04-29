import Link from "next/link";

import { Card } from "@/components/card";
import { StatsCard } from "@/components/stats-card";
import { requireUser } from "@/lib/auth";
import { formatDate, formatRelativeDays } from "@/lib/dates";
import { getDashboardSnapshot } from "@/lib/queries";

export default async function DashboardPage() {
  const user = await requireUser();
  const snapshot = await getDashboardSnapshot(user.id);

  return (
    <main className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="mt-2 text-slate-600">Your upcoming exams, today’s workload, due flashcards, and weak areas.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard label="Exams" value={snapshot.stats.examCount} helper="Total active exam goals" />
        <StatsCard label="Today’s tasks" value={snapshot.stats.todayTasks} helper="Work scheduled for today" />
        <StatsCard label="Cards due" value={snapshot.stats.dueFlashcards} helper="Flashcards ready for review" />
        <StatsCard
          label="Weak topics"
          value={snapshot.stats.weakTopics.length}
          helper={snapshot.stats.weakTopics[0] ? `${snapshot.stats.weakTopics[0].topic} is lowest confidence` : "No quiz data yet"}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Your exams</h2>
              <p className="text-sm text-slate-500">Open a workspace to upload materials, generate AI practice, and track progress.</p>
            </div>
            <Link href="/exams/new" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white">
              New exam
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            {snapshot.exams.length ? (
              snapshot.exams.map((exam) => {
                const weak = exam.topicProgress[0];
                const nextTask = exam.studyPlanTasks[0];
                return (
                  <Link
                    key={exam.id}
                    href={`/exams/${exam.id}`}
                    className="block rounded-2xl border border-slate-200 p-4 hover:border-slate-300 hover:bg-slate-50"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">{exam.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {exam.subject} • {formatDate(exam.examDate)} ({formatRelativeDays(exam.examDate)})
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {exam.documents.length} documents
                      </span>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-slate-500">Daily minutes</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">{exam.dailyStudyMinutes} min</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-slate-500">Next task</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">{nextTask?.title ?? "Generate study plan"}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-slate-500">Weak topic</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {weak ? `${weak.topic} (${Math.round(weak.accuracy * 100)}%)` : "Need quiz data"}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                No exams yet. Create your first exam workspace to begin uploading material.
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="text-xl font-semibold text-slate-900">Weak-topic watchlist</h2>
          <p className="mt-1 text-sm text-slate-500">Updated from quiz attempts and used to create adaptive tasks.</p>
          <div className="mt-5 space-y-3">
            {snapshot.stats.weakTopics.length ? (
              snapshot.stats.weakTopics.map((topic) => (
                <div key={`${topic.examId}-${topic.topic}`} className="rounded-xl border border-slate-200 p-4">
                  <p className="font-medium text-slate-900">{topic.topic}</p>
                  <p className="mt-1 text-sm text-slate-600">Accuracy {Math.round(topic.accuracy * 100)}% • {topic.attempts} attempts</p>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                Take a quiz to start tracking weak topics.
              </p>
            )}
          </div>
        </Card>
      </section>
    </main>
  );
}
