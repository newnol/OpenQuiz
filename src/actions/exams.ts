"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  generateExamFlashcards,
  generateExamQuiz,
  generateExamStudyPlan,
  generateExamSummary,
} from "@/lib/generation";
import { reviewFlashcard } from "@/lib/mastery";
import {
  createExamSchema,
  generateFlashcardsSchema,
  generateQuizSchema,
  generateStudyPlanSchema,
  generateSummarySchema,
  reviewFlashcardSchema,
  toggleTaskSchema,
} from "@/lib/validators";

export type CreateExamState = {
  error?: string;
};

async function ensureOwnedExam(userId: string, examId: string) {
  const exam = await db.exam.findFirst({
    where: { id: examId, userId },
  });
  if (!exam) {
    throw new Error("Exam not found.");
  }
  return exam;
}

export async function createExamAction(_prevState: CreateExamState, formData: FormData): Promise<CreateExamState> {
  const user = await requireUser();
  const parsed = createExamSchema.safeParse({
    title: formData.get("title"),
    subject: formData.get("subject"),
    examDate: formData.get("examDate"),
    targetScore: formData.get("targetScore") || undefined,
    dailyStudyMinutes: formData.get("dailyStudyMinutes"),
    timezone: formData.get("timezone") || "Asia/Ho_Chi_Minh",
  });

  if (!parsed.success) {
    return { error: "Please fill in all exam fields correctly." };
  }

  if (parsed.data.examDate <= new Date()) {
    return { error: "Choose a future exam date." };
  }

  const exam = await db.exam.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      subject: parsed.data.subject,
      examDate: parsed.data.examDate,
      targetScore: parsed.data.targetScore,
      dailyStudyMinutes: parsed.data.dailyStudyMinutes,
      timezone: parsed.data.timezone,
    },
  });

  redirect(`/exams/${exam.id}`);
  return {};
}

export async function generateSummaryAction(formData: FormData) {
  const user = await requireUser();
  const parsed = generateSummarySchema.parse({ examId: formData.get("examId") });
  await ensureOwnedExam(user.id, parsed.examId);
  await generateExamSummary(parsed.examId);
  revalidatePath(`/exams/${parsed.examId}`);
}

export async function generateFlashcardsAction(formData: FormData) {
  const user = await requireUser();
  const parsed = generateFlashcardsSchema.parse({
    examId: formData.get("examId"),
    count: formData.get("count") || undefined,
  });
  await ensureOwnedExam(user.id, parsed.examId);
  await generateExamFlashcards(parsed.examId, parsed.count);
  revalidatePath(`/exams/${parsed.examId}`);
  revalidatePath(`/exams/${parsed.examId}/flashcards`);
}

export async function generateQuizAction(formData: FormData) {
  const user = await requireUser();
  const parsed = generateQuizSchema.parse({
    examId: formData.get("examId"),
    title: formData.get("title") || undefined,
    questionCount: formData.get("questionCount") || undefined,
    mode: formData.get("mode") || undefined,
  });
  await ensureOwnedExam(user.id, parsed.examId);
  await generateExamQuiz(parsed);
  revalidatePath(`/exams/${parsed.examId}`);
}

export async function generateStudyPlanAction(formData: FormData) {
  const user = await requireUser();
  const parsed = generateStudyPlanSchema.parse({ examId: formData.get("examId") });
  await ensureOwnedExam(user.id, parsed.examId);
  await generateExamStudyPlan(parsed.examId);
  revalidatePath(`/exams/${parsed.examId}`);
  revalidatePath(`/exams/${parsed.examId}/plan`);
}

export async function toggleTaskStatusAction(formData: FormData) {
  const user = await requireUser();
  const parsed = toggleTaskSchema.parse({ taskId: formData.get("taskId") });

  const task = await db.studyPlanTask.findFirst({
    where: {
      id: parsed.taskId,
      exam: {
        userId: user.id,
      },
    },
  });

  if (!task) {
    throw new Error("Task not found.");
  }

  await db.studyPlanTask.update({
    where: { id: task.id },
    data: {
      status: task.status === "DONE" ? "TODO" : "DONE",
    },
  });

  revalidatePath(`/exams/${task.examId}`);
  revalidatePath(`/exams/${task.examId}/plan`);
}

export async function reviewFlashcardAction(formData: FormData) {
  const user = await requireUser();
  const parsed = reviewFlashcardSchema.parse({
    cardId: formData.get("cardId"),
    rating: formData.get("rating"),
  });

  const card = await reviewFlashcard(user.id, parsed.cardId, parsed.rating);
  revalidatePath(`/exams/${card.examId}`);
  revalidatePath(`/exams/${card.examId}/flashcards`);
}
