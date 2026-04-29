import { Prisma } from "@prisma/client";

import { addDays, startOfDay } from "@/lib/dates";
import { db } from "@/lib/db";

function normalizeAnswer(input: string) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function scoreShortAnswer(expected: string, submitted: string) {
  const expectedNormalized = normalizeAnswer(expected);
  const submittedNormalized = normalizeAnswer(submitted);

  if (!submittedNormalized) return 0;
  if (submittedNormalized === expectedNormalized) return 1;
  if (submittedNormalized.includes(expectedNormalized) || expectedNormalized.includes(submittedNormalized)) {
    return 0.75;
  }

  const expectedWords = new Set(expectedNormalized.split(" ").filter(Boolean));
  const submittedWords = new Set(submittedNormalized.split(" ").filter(Boolean));
  const intersection = [...submittedWords].filter((word) => expectedWords.has(word)).length;
  const overlap = intersection / Math.max(1, expectedWords.size);
  return overlap >= 0.6 ? 0.5 : 0;
}

async function updateTopicProgress(args: {
  userId: string;
  examId: string;
  topic: string;
  score: number;
  wasCorrect: boolean;
}) {
  const existing = await db.topicProgress.findUnique({
    where: {
      userId_examId_topic: {
        userId: args.userId,
        examId: args.examId,
        topic: args.topic,
      },
    },
  });

  const attempts = (existing?.attempts ?? 0) + 1;
  const correctAttempts = (existing?.correctAttempts ?? 0) + (args.wasCorrect ? 1 : 0);
  const averageScore = ((existing?.averageScore ?? 0) * (existing?.attempts ?? 0) + args.score) / attempts;
  const accuracy = correctAttempts / attempts;

  let nextReviewDays = 7;
  if (accuracy < 0.5) nextReviewDays = 1;
  else if (accuracy < 0.75) nextReviewDays = 3;

  await db.topicProgress.upsert({
    where: {
      userId_examId_topic: {
        userId: args.userId,
        examId: args.examId,
        topic: args.topic,
      },
    },
    create: {
      userId: args.userId,
      examId: args.examId,
      topic: args.topic,
      attempts,
      correctAttempts,
      averageScore,
      accuracy,
      lastPracticedAt: new Date(),
      nextRecommendedReviewAt: addDays(startOfDay(new Date()), nextReviewDays),
    },
    update: {
      attempts,
      correctAttempts,
      averageScore,
      accuracy,
      lastPracticedAt: new Date(),
      nextRecommendedReviewAt: addDays(startOfDay(new Date()), nextReviewDays),
    },
  });
}

async function scheduleWeakTopicTask(examId: string, topic: string) {
  const tomorrow = addDays(startOfDay(new Date()), 1);
  const existing = await db.studyPlanTask.findFirst({
    where: {
      examId,
      topic,
      date: {
        gte: tomorrow,
      },
      status: "TODO",
    },
  });

  if (existing) return;

  await db.studyPlanTask.create({
    data: {
      examId,
      date: tomorrow,
      taskType: "QUIZ",
      title: `Adaptive review: ${topic}`,
      topic,
      estimatedMinutes: 30,
      metadata: {
        source: "adaptive-quiz-submission",
      } as Prisma.InputJsonValue,
    },
  });
}

export async function reviewFlashcard(userId: string, cardId: string, rating: "AGAIN" | "HARD" | "GOOD" | "EASY") {
  const card = await db.flashcard.findFirst({
    where: {
      id: cardId,
      exam: {
        userId,
      },
    },
  });

  if (!card) {
    throw new Error("Flashcard not found.");
  }

  let easeFactor = card.easeFactor;
  let intervalDays = card.intervalDays;

  if (rating === "AGAIN") {
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    intervalDays = 1;
  } else if (rating === "HARD") {
    easeFactor = Math.max(1.3, easeFactor - 0.15);
    intervalDays = Math.max(2, Math.round((intervalDays || 1) * 1.2));
  } else if (rating === "GOOD") {
    intervalDays = intervalDays === 0 ? 2 : Math.max(3, Math.round(intervalDays * easeFactor));
  } else {
    easeFactor += 0.15;
    intervalDays = intervalDays === 0 ? 4 : Math.max(5, Math.round(intervalDays * easeFactor * 1.3));
  }

  return db.flashcard.update({
    where: { id: cardId },
    data: {
      reviewCount: { increment: 1 },
      easeFactor,
      intervalDays,
      lastReviewedAt: new Date(),
      nextReviewAt: addDays(startOfDay(new Date()), intervalDays),
    },
  });
}

export async function submitQuiz(args: {
  userId: string;
  quizId: string;
  answers: Record<string, string>;
  elapsedMs?: number;
}) {
  const quiz = await db.quiz.findFirst({
    where: {
      id: args.quizId,
      exam: {
        userId: args.userId,
      },
    },
    include: {
      exam: true,
      questions: true,
    },
  });

  if (!quiz) {
    throw new Error("Quiz not found.");
  }

  const responseTimePerQuestion = Math.round((args.elapsedMs ?? 0) / Math.max(quiz.questions.length, 1));
  const weakTopics = new Set<string>();

  const results = quiz.questions.map((question) => {
    const submittedAnswer = args.answers[question.id] ?? "";
    let score = 0;

    if (question.kind === "SHORT_ANSWER") {
      score = scoreShortAnswer(question.answer, submittedAnswer);
    } else {
      score = normalizeAnswer(submittedAnswer) === normalizeAnswer(question.answer) ? 1 : 0;
    }

    const isCorrect = score === 1;
    if (score < 0.75 && question.topic) weakTopics.add(question.topic);

    return {
      questionId: question.id,
      question: question.question,
      topic: question.topic,
      correctAnswer: question.answer,
      submittedAnswer,
      explanation: question.explanation,
      score,
      isCorrect,
      result: score === 1 ? "CORRECT" : score > 0 ? "PARTIAL" : "INCORRECT",
    } as const;
  });

  await db.attempt.createMany({
    data: results.map((result) => ({
      userId: args.userId,
      quizId: quiz.id,
      questionId: result.questionId,
      topic: result.topic,
      result: result.result,
      submittedAnswer: result.submittedAnswer,
      score: result.score,
      responseTimeMs: responseTimePerQuestion,
    })),
  });

  for (const result of results) {
    if (result.topic) {
      await updateTopicProgress({
        userId: args.userId,
        examId: quiz.examId,
        topic: result.topic,
        score: result.score,
        wasCorrect: result.isCorrect,
      });
    }
  }

  for (const topic of weakTopics) {
    await scheduleWeakTopicTask(quiz.examId, topic);
  }

  const totalScore = results.reduce((sum, item) => sum + item.score, 0);
  return {
    quizId: quiz.id,
    examId: quiz.examId,
    total: quiz.questions.length,
    score: Number(((totalScore / Math.max(quiz.questions.length, 1)) * 100).toFixed(1)),
    results,
    weakTopics: [...weakTopics],
  };
}
