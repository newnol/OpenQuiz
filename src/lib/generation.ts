import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { generateStructuredJson } from "@/lib/openai";
import { groundingSystemPrompt, buildFlashcardPrompt, buildQuizPrompt, buildSummaryPrompt } from "@/lib/prompts";
import { getLatestChunksForExam } from "@/lib/retrieval";
import { buildStudyPlan } from "@/lib/study-plan";

const summarySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    overview: { type: "string" },
    keyConcepts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: { type: "string" },
          summary: { type: "string" },
          dependencies: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["topic", "summary", "dependencies"],
      },
    },
    highRiskAreas: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["overview", "keyConcepts", "highRiskAreas"],
} as const;

const flashcardSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    cards: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          front: { type: "string" },
          back: { type: "string" },
          topic: { type: "string" },
          difficulty: { type: "string", enum: ["EASY", "MEDIUM", "HARD"] },
          sourceChunkId: { type: "string" },
          confidence: { type: "number" },
        },
        required: ["front", "back", "topic", "difficulty", "sourceChunkId", "confidence"],
      },
    },
  },
  required: ["cards"],
} as const;

const quizSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          kind: { type: "string", enum: ["MCQ", "TRUE_FALSE", "SHORT_ANSWER"] },
          topic: { type: "string" },
          question: { type: "string" },
          choices: {
            anyOf: [
              {
                type: "array",
                items: { type: "string" },
              },
              { type: "null" },
            ],
          },
          answer: { type: "string" },
          explanation: { type: "string" },
          difficulty: { type: "string", enum: ["EASY", "MEDIUM", "HARD"] },
          sourceChunkId: { type: "string" },
        },
        required: [
          "kind",
          "topic",
          "question",
          "choices",
          "answer",
          "explanation",
          "difficulty",
          "sourceChunkId",
        ],
      },
    },
  },
  required: ["questions"],
} as const;

type SummaryPayload = {
  overview: string;
  keyConcepts: Array<{ topic: string; summary: string; dependencies: string[] }>;
  highRiskAreas: string[];
};

type FlashcardPayload = {
  cards: Array<{
    front: string;
    back: string;
    topic: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    sourceChunkId: string;
    confidence: number;
  }>;
};

type QuizPayload = {
  questions: Array<{
    kind: "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER";
    topic: string;
    question: string;
    choices: string[] | null;
    answer: string;
    explanation: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    sourceChunkId: string;
  }>;
};

async function loadExamContext(examId: string) {
  const exam = await db.exam.findUnique({
    where: { id: examId },
    include: {
      topicProgress: true,
      documents: {
        include: {
          topicChunks: true,
        },
      },
    },
  });

  if (!exam) {
    throw new Error("Exam not found.");
  }

  return exam;
}

function chunkPromptLines(chunks: Awaited<ReturnType<typeof getLatestChunksForExam>>) {
  return chunks.map(
    (chunk) => `[chunk:${chunk.id}] [topic:${chunk.topic ?? "General"}] [file:${chunk.document.fileName}]\n${chunk.content}`,
  );
}

function renderSummaryMarkdown(payload: SummaryPayload) {
  return [
    `## Overview\n${payload.overview}`,
    "## Key concepts",
    ...payload.keyConcepts.map(
      (item) => `### ${item.topic}\n${item.summary}\nDependencies: ${item.dependencies.join(", ") || "None"}`,
    ),
    `## High-risk areas\n${payload.highRiskAreas.map((item) => `- ${item}`).join("\n")}`,
  ].join("\n\n");
}

export async function generateExamSummary(examId: string) {
  const exam = await loadExamContext(examId);
  const chunks = await getLatestChunksForExam(examId, 14);
  if (!chunks.length) throw new Error("Upload notes or files before generating a summary.");

  const payload = await generateStructuredJson<SummaryPayload>({
    schemaName: "exam_summary",
    schema: summarySchema,
    system: groundingSystemPrompt,
    prompt: buildSummaryPrompt(exam.title, exam.subject, chunkPromptLines(chunks)),
  });

  const summary = await db.summary.create({
    data: {
      examId,
      title: `Summary for ${exam.title}`,
      content: renderSummaryMarkdown(payload),
      keyConcepts: payload.keyConcepts as Prisma.InputJsonValue,
    },
  });

  return { summary, payload };
}

export async function generateExamFlashcards(examId: string, count: number) {
  const exam = await loadExamContext(examId);
  const chunks = await getLatestChunksForExam(examId, Math.max(12, Math.min(20, count + 5)));
  if (!chunks.length) throw new Error("Upload notes or files before generating flashcards.");

  const validChunkIds = new Set(chunks.map((chunk) => chunk.id));

  const payload = await generateStructuredJson<FlashcardPayload>({
    schemaName: "grounded_flashcards",
    schema: flashcardSchema,
    system: groundingSystemPrompt,
    prompt: buildFlashcardPrompt(exam.title, count, chunkPromptLines(chunks)),
  });

  const cards = payload.cards.filter((card) => validChunkIds.has(card.sourceChunkId));
  if (!cards.length) throw new Error("The model did not return usable flashcards.");

  await db.flashcard.createMany({
    data: cards.map((card) => ({
      examId,
      sourceChunkId: card.sourceChunkId,
      front: card.front,
      back: card.back,
      topic: card.topic,
      difficulty: card.difficulty,
      confidence: Math.max(0, Math.min(1, card.confidence)),
      nextReviewAt: new Date(),
    })),
  });

  return db.flashcard.findMany({
    where: { examId },
    orderBy: { createdAt: "desc" },
    take: cards.length,
  });
}

export async function generateExamQuiz(args: {
  examId: string;
  title: string;
  questionCount: number;
  mode: "MIXED" | "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER";
}) {
  const exam = await loadExamContext(args.examId);
  const chunks = await getLatestChunksForExam(args.examId, Math.max(12, Math.min(20, args.questionCount + 6)));
  if (!chunks.length) throw new Error("Upload notes or files before generating a quiz.");

  const validChunkIds = new Set(chunks.map((chunk) => chunk.id));

  const payload = await generateStructuredJson<QuizPayload>({
    schemaName: "grounded_quiz",
    schema: quizSchema,
    system: groundingSystemPrompt,
    prompt: buildQuizPrompt(exam.title, args.questionCount, args.mode, chunkPromptLines(chunks)),
  });

  const questions = payload.questions.filter((question) => validChunkIds.has(question.sourceChunkId));
  if (!questions.length) throw new Error("The model did not return usable quiz questions.");

  const quiz = await db.quiz.create({
    data: {
      examId: args.examId,
      title: args.title,
      mode: args.mode,
    },
  });

  await db.quizQuestion.createMany({
    data: questions.map((question) => ({
      quizId: quiz.id,
      sourceChunkId: question.sourceChunkId,
      kind: question.kind,
      topic: question.topic,
      question: question.question,
      choices: (question.choices ?? null) as Prisma.InputJsonValue,
      answer: question.answer,
      explanation: question.explanation,
      difficulty: question.difficulty,
    })),
  });

  return db.quiz.findUnique({
    where: { id: quiz.id },
    include: { questions: true },
  });
}

export async function generateExamStudyPlan(examId: string) {
  const exam = await loadExamContext(examId);

  const topicWeights = new Map<string, { weight: number; accuracy?: number }>();

  for (const document of exam.documents) {
    for (const chunk of document.topicChunks) {
      const key = chunk.topic ?? exam.subject;
      const existing = topicWeights.get(key) ?? { weight: 0 };
      topicWeights.set(key, { ...existing, weight: existing.weight + 1 });
    }
  }

  for (const progress of exam.topicProgress) {
    const existing = topicWeights.get(progress.topic) ?? { weight: 1 };
    topicWeights.set(progress.topic, {
      weight: existing.weight,
      accuracy: progress.accuracy,
    });
  }

  const topics = [...topicWeights.entries()].map(([topic, value]) => ({
    topic,
    weight: value.weight,
    accuracy: value.accuracy,
  }));

  const plan = buildStudyPlan({
    examDate: exam.examDate,
    dailyStudyMinutes: exam.dailyStudyMinutes,
    topics: topics.length ? topics : [{ topic: exam.subject, weight: 1, accuracy: 0 }],
  });

  await db.studyPlanTask.deleteMany({
    where: {
      examId,
      status: { not: "DONE" },
    },
  });

  await db.studyPlanTask.createMany({
    data: plan.map((task) => ({
      examId,
      date: new Date(task.date),
      taskType: task.taskType,
      title: task.title,
      topic: task.topic,
      estimatedMinutes: task.estimatedMinutes,
      metadata: task.metadata ? (task.metadata as Prisma.InputJsonValue) : undefined,
    })),
  });

  return db.studyPlanTask.findMany({
    where: { examId },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });
}
