import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const signUpSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const createExamSchema = z.object({
  title: z.string().min(2).max(120),
  subject: z.string().min(2).max(120),
  examDate: z.coerce.date(),
  targetScore: z.coerce.number().int().min(1).max(100).optional(),
  dailyStudyMinutes: z.coerce.number().int().min(15).max(720),
  timezone: z.string().min(1).default("Asia/Ho_Chi_Minh"),
});

export const notesUploadSchema = z.object({
  examId: z.string().min(1),
  fileName: z.string().min(1).default("Pasted notes"),
  notes: z.string().min(50),
});

export const uploadDocumentSchema = z.object({
  examId: z.string().min(1),
});

export const generateFlashcardsSchema = z.object({
  examId: z.string().min(1),
  count: z.coerce.number().int().min(1).max(50).default(15),
});

export const generateQuizSchema = z.object({
  examId: z.string().min(1),
  title: z.string().min(2).max(120).default("Practice Quiz"),
  questionCount: z.coerce.number().int().min(1).max(30).default(10),
  mode: z.enum(["MIXED", "MCQ", "TRUE_FALSE", "SHORT_ANSWER"]).default("MIXED"),
});

export const generateSummarySchema = z.object({
  examId: z.string().min(1),
});

export const generateStudyPlanSchema = z.object({
  examId: z.string().min(1),
});

export const toggleTaskSchema = z.object({
  taskId: z.string().min(1),
});

export const reviewFlashcardSchema = z.object({
  cardId: z.string().min(1),
  rating: z.enum(["AGAIN", "HARD", "GOOD", "EASY"]),
});

export const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.string().default("")),
  elapsedMs: z.number().int().min(0).optional(),
});
