import Link from "next/link";
import { notFound } from "next/navigation";

import {
  generateFlashcardsAction,
  generateQuizAction,
  generateStudyPlanAction,
  generateSummaryAction,
} from "@/actions/exams";
import { Badge } from "@/components/badge";
import { Card } from "@/components/card";
import { StatsCard } from "@/components/stats-card";
import { UploadWidget } from "@/components/upload-widget";
import { requireUser } from "@/lib/auth";
import { formatDate, formatRelativeDays } from "@/lib/dates";
import { getExamWorkspace } from "@/lib/queries";

export default async function ExamWorkspacePage({ params }: { params: Promise<{ examId: string }> }) {
  const user = await requireUser();
  const { examId } = await params;
  const exam = await getExamWorkspace(user.id, examId);

  if (!exam) {
    notFound();
  }

  return (
    <main className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Badge>{exam.subject}</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{exam.title}</h1>
          <p className="mt-2 text-slate-600">
            Exam on {formatDate(exam.examDate)} ({formatRelativeDays(exam.examDate)}) • Target {exam.targetScore ?? "—"}% • {exam.dailyStudyMinutes} min/day
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href={`/exams/${exam.id}/plan`} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
            View full plan
          </Link>
          <Link href={`/exams/${exam.id}/flashcards`} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
            Review flashcards
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard label="Documents" value={exam.documents.length} helper="Uploaded or pasted lecture materials" />
        <StatsCard label="Flashcards" value={exam.flashcards.length} helper="Latest generated cards" />
        <StatsCard label="Quizzes" value={exam.quizzes.length} helper="Practice sets ready to run" />
        <StatsCard
          label="Weakest topic"
          value={exam.topicProgress[0] ? `${Math.round(exam.topicProgress[0].accuracy * 100)}%` : "—"}
          helper={exam.topicProgress[0]?.topic ?? "Need quiz attempts first"}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Upload and process material</h2>
                <p className="text-sm text-slate-500">We extract text, split it into chunks, and index it for grounded generation.</p>
              </div>
            </div>
            <div className="mt-5">
              <UploadWidget examId={exam.id} />
            </div>
            <div className="mt-5 space-y-3">
              {exam.documents.map((document) => (
                <div key={document.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">{document.fileName}</p>
                      <p className="mt-1 text-sm text-slate-500">{document.fileType} • {document.sourceType.replace("_", " ")}</p>
                    </div>
                    <Badge className={document.processedStatus === "READY" ? "bg-emerald-50 text-emerald-700" : document.processedStatus === "FAILED" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}>
                      {document.processedStatus}
                    </Badge>
                  </div>
                  {document.processingError ? <p className="mt-2 text-sm text-rose-700">{document.processingError}</p> : null}
                </div>
              ))}
              {!exam.documents.length ? <p className="text-sm text-slate-500">No lecture material yet.</p> : null}
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">AI generation</h2>
                <p className="text-sm text-slate-500">Generate a fresh summary, cards, quiz, and the daily plan from your current materials.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <form action={generateSummaryAction} className="rounded-xl border border-slate-200 p-4">
                <input type="hidden" name="examId" value={exam.id} />
                <h3 className="font-semibold text-slate-900">Summary</h3>
                <p className="mt-1 text-sm text-slate-500">Generate a concise topic map and risky areas.</p>
                <button className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm text-white">Generate summary</button>
              </form>

              <form action={generateStudyPlanAction} className="rounded-xl border border-slate-200 p-4">
                <input type="hidden" name="examId" value={exam.id} />
                <h3 className="font-semibold text-slate-900">Study plan</h3>
                <p className="mt-1 text-sm text-slate-500">Build backward from the exam date with review spacing.</p>
                <button className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm text-white">Generate plan</button>
              </form>

              <form action={generateFlashcardsAction} className="rounded-xl border border-slate-200 p-4">
                <input type="hidden" name="examId" value={exam.id} />
                <input type="hidden" name="count" value="15" />
                <h3 className="font-semibold text-slate-900">Flashcards</h3>
                <p className="mt-1 text-sm text-slate-500">Create a fresh batch of source-linked review cards.</p>
                <button className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm text-white">Generate cards</button>
              </form>

              <form action={generateQuizAction} className="rounded-xl border border-slate-200 p-4">
                <input type="hidden" name="examId" value={exam.id} />
                <input type="hidden" name="title" value={`${exam.subject} Practice Quiz`} />
                <input type="hidden" name="questionCount" value="10" />
                <input type="hidden" name="mode" value="MIXED" />
                <h3 className="font-semibold text-slate-900">Quiz</h3>
                <p className="mt-1 text-sm text-slate-500">Create an explanation-rich practice quiz.</p>
                <button className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm text-white">Generate quiz</button>
              </form>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Latest summary</h2>
                <p className="text-sm text-slate-500">AI-generated and grounded in the uploaded material.</p>
              </div>
            </div>
            {exam.summaries[0] ? (
              <article className="prose-lite mt-5 whitespace-pre-wrap rounded-2xl bg-slate-50 p-4">
                {exam.summaries[0].content}
              </article>
            ) : (
              <p className="mt-5 text-sm text-slate-500">No summary yet. Generate one after uploading documents.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Upcoming tasks</h2>
                <p className="text-sm text-slate-500">The next items in your plan.</p>
              </div>
              <Link href={`/exams/${exam.id}/plan`} className="text-sm font-medium text-slate-900 underline">
                View all
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {exam.studyPlanTasks.length ? (
                exam.studyPlanTasks.map((task) => (
                  <div key={task.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-900">{task.title}</p>
                      <Badge className={task.status === "DONE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}>{task.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {formatDate(task.date)} • {task.estimatedMinutes} min {task.topic ? `• ${task.topic}` : ""}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No plan yet. Generate one above.</p>
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Recent quizzes</h2>
                <p className="text-sm text-slate-500">Open any quiz to submit answers and update mastery.</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {exam.quizzes.length ? (
                exam.quizzes.map((quiz) => {
                  const latestAttempt = quiz.attempts[0];
                  return (
                    <Link key={quiz.id} href={`/quizzes/${quiz.id}`} className="block rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                      <p className="font-medium text-slate-900">{quiz.title}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {quiz.mode.replace("_", " ")} • {quiz.questions.length} question preview
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {latestAttempt ? `Latest attempt score contribution: ${Number(latestAttempt.score) * 100}%` : "Not attempted yet"}
                      </p>
                    </Link>
                  );
                })
              ) : (
                <p className="text-sm text-slate-500">No quizzes yet.</p>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="text-xl font-semibold text-slate-900">Weak topics</h2>
            <p className="mt-1 text-sm text-slate-500">Low-performing topics trigger extra adaptive quiz tasks.</p>
            <div className="mt-4 space-y-3">
              {exam.topicProgress.length ? (
                exam.topicProgress.map((topic) => (
                  <div key={topic.id} className="rounded-xl border border-slate-200 p-4">
                    <p className="font-medium text-slate-900">{topic.topic}</p>
                    <p className="mt-1 text-sm text-slate-600">Accuracy {Math.round(topic.accuracy * 100)}% • Avg. score {Math.round(topic.averageScore * 100)}%</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No quiz attempts yet.</p>
              )}
            </div>
          </Card>
        </div>
      </section>
    </main>
  );
}
