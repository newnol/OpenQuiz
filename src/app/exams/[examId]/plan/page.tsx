import { notFound } from "next/navigation";

import { toggleTaskStatusAction } from "@/actions/exams";
import { Card } from "@/components/card";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { getExamStudyPlan } from "@/lib/queries";

export default async function ExamPlanPage({ params }: { params: Promise<{ examId: string }> }) {
  const user = await requireUser();
  const { examId } = await params;
  const exam = await getExamStudyPlan(user.id, examId);

  if (!exam) {
    notFound();
  }

  const grouped = exam.studyPlanTasks.reduce<Record<string, typeof exam.studyPlanTasks>>((acc, task) => {
    const key = task.date.toISOString().slice(0, 10);
    acc[key] ??= [];
    acc[key].push(task);
    return acc;
  }, {});

  return (
    <main className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{exam.title} study plan</h1>
        <p className="mt-2 text-slate-600">Toggle tasks complete as the student works through the schedule.</p>
      </section>

      {Object.entries(grouped).length ? (
        Object.entries(grouped).map(([date, tasks]) => (
          <Card key={date}>
            <h2 className="text-xl font-semibold text-slate-900">{formatDate(date)}</h2>
            <div className="mt-4 space-y-3">
              {tasks.map((task) => (
                <div key={task.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{task.title}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {task.taskType} • {task.estimatedMinutes} min {task.topic ? `• ${task.topic}` : ""}
                    </p>
                  </div>
                  <form action={toggleTaskStatusAction}>
                    <input type="hidden" name="taskId" value={task.id} />
                    <button className={`rounded-md px-4 py-2 text-sm font-medium ${task.status === "DONE" ? "bg-emerald-100 text-emerald-800" : "bg-slate-900 text-white"}`}>
                      {task.status === "DONE" ? "Mark not done" : "Mark done"}
                    </button>
                  </form>
                </div>
              ))}
            </div>
          </Card>
        ))
      ) : (
        <Card>
          <p className="text-sm text-slate-600">No tasks yet. Generate the plan from the exam workspace.</p>
        </Card>
      )}
    </main>
  );
}
