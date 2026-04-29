import { startOfDay } from "@/lib/dates";
import { db } from "@/lib/db";

export async function getDashboardSnapshot(userId: string) {
  const today = startOfDay(new Date());

  const exams = await db.exam.findMany({
    where: { userId },
    include: {
      documents: true,
      flashcards: {
        where: {
          OR: [{ nextReviewAt: null }, { nextReviewAt: { lte: new Date() } }],
        },
      },
      studyPlanTasks: {
        where: {
          date: { gte: today },
        },
        orderBy: { date: "asc" },
        take: 5,
      },
      topicProgress: {
        orderBy: { accuracy: "asc" },
        take: 3,
      },
    },
    orderBy: { examDate: "asc" },
  });

  const todayTasks = exams.flatMap((exam) =>
    exam.studyPlanTasks.filter((task) => task.date.toISOString().slice(0, 10) === today.toISOString().slice(0, 10)),
  );

  const weakTopics = exams.flatMap((exam) => exam.topicProgress).sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  const dueFlashcards = exams.reduce((sum, exam) => sum + exam.flashcards.length, 0);

  return {
    exams,
    stats: {
      examCount: exams.length,
      todayTasks: todayTasks.length,
      dueFlashcards,
      weakTopics,
    },
  };
}

export async function getExamWorkspace(userId: string, examId: string) {
  const exam = await db.exam.findFirst({
    where: {
      id: examId,
      userId,
    },
    include: {
      documents: {
        orderBy: { createdAt: "desc" },
      },
      summaries: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      flashcards: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      quizzes: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          questions: {
            take: 1,
          },
          attempts: {
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      },
      studyPlanTasks: {
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
        take: 12,
      },
      topicProgress: {
        orderBy: { accuracy: "asc" },
        take: 6,
      },
    },
  });

  return exam;
}

export async function getExamStudyPlan(userId: string, examId: string) {
  const exam = await db.exam.findFirst({
    where: { id: examId, userId },
    include: {
      studyPlanTasks: {
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  return exam;
}

export async function getExamFlashcards(userId: string, examId: string) {
  const exam = await db.exam.findFirst({
    where: { id: examId, userId },
    include: {
      flashcards: {
        orderBy: [{ nextReviewAt: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  return exam;
}

export async function getQuizForUser(userId: string, quizId: string) {
  const quiz = await db.quiz.findFirst({
    where: {
      id: quizId,
      exam: {
        userId,
      },
    },
    include: {
      exam: true,
      questions: {
        orderBy: { createdAt: "asc" },
      },
      attempts: {
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  return quiz;
}
