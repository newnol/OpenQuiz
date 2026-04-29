import { notFound } from "next/navigation";

import { reviewFlashcardAction } from "@/actions/exams";
import { Card } from "@/components/card";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { getExamFlashcards } from "@/lib/queries";

export default async function ExamFlashcardsPage({ params }: { params: Promise<{ examId: string }> }) {
  const user = await requireUser();
  const { examId } = await params;
  const exam = await getExamFlashcards(user.id, examId);

  if (!exam) {
    notFound();
  }

  const dueCards = exam.flashcards.filter((card) => !card.nextReviewAt || card.nextReviewAt <= new Date());

  return (
    <main className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{exam.title} flashcards</h1>
        <p className="mt-2 text-slate-600">Review due cards and update the spaced-repetition schedule with each rating.</p>
      </section>

      <Card>
        <p className="text-sm uppercase tracking-wide text-slate-500">Due now</p>
        <p className="mt-2 text-3xl font-bold text-slate-900">{dueCards.length}</p>
        <p className="mt-1 text-sm text-slate-600">Total cards: {exam.flashcards.length}</p>
      </Card>

      <div className="space-y-4">
        {(dueCards.length ? dueCards : exam.flashcards).map((card) => (
          <Card key={card.id}>
            <div className="flex flex-wrap items-center gap-2">
              {card.topic ? <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{card.topic}</span> : null}
              {card.difficulty ? <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{card.difficulty}</span> : null}
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Next review {card.nextReviewAt ? formatDate(card.nextReviewAt) : "now"}
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-slate-900">{card.front}</h2>
            <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{card.back}</p>
            <form action={reviewFlashcardAction} className="mt-4 flex flex-wrap gap-2">
              <input type="hidden" name="cardId" value={card.id} />
              {[
                ["AGAIN", "Again"],
                ["HARD", "Hard"],
                ["GOOD", "Good"],
                ["EASY", "Easy"],
              ].map(([value, label]) => (
                <button key={value} name="rating" value={value} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
                  {label}
                </button>
              ))}
            </form>
          </Card>
        ))}
      </div>
    </main>
  );
}
