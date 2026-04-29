"use client";

import { useMemo, useState } from "react";

type QuizQuestion = {
  id: string;
  kind: "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER";
  topic: string | null;
  question: string;
  choices: string[] | null;
  answer: string;
  explanation: string;
};

type Props = {
  quizId: string;
  questions: QuizQuestion[];
};

type SubmissionResult = {
  score: number;
  total: number;
  weakTopics: string[];
  results: Array<{
    questionId: string;
    submittedAnswer: string;
    correctAnswer: string;
    explanation: string;
    isCorrect: boolean;
    score: number;
  }>;
};

export function QuizRunner({ quizId, questions }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);
  const [startedAt] = useState(() => Date.now());

  const resultMap = useMemo(() => {
    const map = new Map<string, SubmissionResult["results"][number]>();
    submission?.results.forEach((result) => map.set(result.questionId, result));
    return map;
  }, [submission]);

  async function submit() {
    setPending(true);
    try {
      const response = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          elapsedMs: Date.now() - startedAt,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Quiz submission failed");
      }

      setSubmission(payload);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Quiz submission failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      {submission ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-2xl font-bold text-emerald-900">Score: {submission.score}%</h2>
          <p className="mt-2 text-sm text-emerald-800">{submission.total} questions graded. Weak topics: {submission.weakTopics.join(", ") || "none"}.</p>
        </div>
      ) : null}

      {questions.map((question, index) => {
        const result = resultMap.get(question.id);

        return (
          <section key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Q{index + 1}</span>
              {question.topic ? <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{question.topic}</span> : null}
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{question.kind.replace("_", " ")}</span>
            </div>
            <h3 className="mt-3 text-lg font-semibold text-slate-900">{question.question}</h3>

            <div className="mt-4 space-y-3">
              {question.kind === "SHORT_ANSWER" ? (
                <input
                  className="w-full"
                  placeholder="Type your answer"
                  value={answers[question.id] ?? ""}
                  onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                />
              ) : (
                (question.choices ?? []).map((choice) => (
                  <label key={choice} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                    <input
                      type="radio"
                      name={question.id}
                      value={choice}
                      checked={answers[question.id] === choice}
                      onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                    />
                    <span className="text-sm text-slate-700">{choice}</span>
                  </label>
                ))
              )}
            </div>

            {result ? (
              <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${result.isCorrect ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                <p className="font-semibold">{result.isCorrect ? "Correct" : `Score ${Math.round(result.score * 100)}%`}</p>
                <p className="mt-1">Your answer: {result.submittedAnswer || "(blank)"}</p>
                <p className="mt-1">Correct answer: {result.correctAnswer}</p>
                <p className="mt-2">{result.explanation}</p>
              </div>
            ) : null}
          </section>
        );
      })}

      {!submission ? (
        <button disabled={pending} onClick={submit} className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60">
          {pending ? "Submitting…" : "Submit quiz"}
        </button>
      ) : null}
    </div>
  );
}
