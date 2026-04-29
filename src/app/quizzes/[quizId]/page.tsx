import { notFound } from "next/navigation";

import { Card } from "@/components/card";
import { QuizRunner } from "@/components/quiz-runner";
import { requireUser } from "@/lib/auth";
import { getQuizForUser } from "@/lib/queries";

export default async function QuizPage({ params }: { params: Promise<{ quizId: string }> }) {
  const user = await requireUser();
  const { quizId } = await params;
  const quiz = await getQuizForUser(user.id, quizId);

  if (!quiz) {
    notFound();
  }

  return (
    <main className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{quiz.title}</h1>
        <p className="mt-2 text-slate-600">
          {quiz.exam.title} • {quiz.questions.length} questions • Submit to update mastery and adaptive tasks.
        </p>
      </section>

      {quiz.attempts[0] ? (
        <Card>
          <p className="text-sm text-slate-600">
            Latest recorded question score contribution: {Math.round(Number(quiz.attempts[0].score) * 100)}%
          </p>
        </Card>
      ) : null}

      <QuizRunner
        quizId={quiz.id}
        questions={quiz.questions.map((question) => ({
          id: question.id,
          kind: question.kind,
          topic: question.topic,
          question: question.question,
          choices: (question.choices as string[] | null) ?? null,
          answer: question.answer,
          explanation: question.explanation,
        }))}
      />
    </main>
  );
}
