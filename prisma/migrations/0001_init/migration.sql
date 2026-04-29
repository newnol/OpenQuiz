CREATE TYPE "DocumentSource" AS ENUM ('UPLOAD', 'PASTED_NOTES');
CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED');
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE "QuizMode" AS ENUM ('MIXED', 'MCQ', 'TRUE_FALSE', 'SHORT_ANSWER');
CREATE TYPE "QuizQuestionKind" AS ENUM ('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER');
CREATE TYPE "TaskType" AS ENUM ('LEARN', 'REVIEW', 'QUIZ', 'REVISION', 'FLASHCARDS');
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'DONE', 'SKIPPED');
CREATE TYPE "AttemptResult" AS ENUM ('CORRECT', 'INCORRECT', 'PARTIAL');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "name" TEXT,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Session" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Session_userId_expiresAt_idx" ON "Session"("userId", "expiresAt");

CREATE TABLE "Exam" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "examDate" TIMESTAMP(3) NOT NULL,
  "targetScore" INTEGER,
  "dailyStudyMinutes" INTEGER NOT NULL,
  "timezone" TEXT NOT NULL DEFAULT 'UTC',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Exam_userId_examDate_idx" ON "Exam"("userId", "examDate");

CREATE TABLE "Document" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
  "sourceType" "DocumentSource" NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileType" TEXT NOT NULL,
  "storageKey" TEXT,
  "storageUrl" TEXT,
  "pastedNotes" TEXT,
  "extractedText" TEXT,
  "processedStatus" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
  "processingError" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Document_examId_processedStatus_idx" ON "Document"("examId", "processedStatus");
CREATE INDEX "Document_userId_createdAt_idx" ON "Document"("userId", "createdAt");

CREATE TABLE "TopicChunk" (
  "id" TEXT PRIMARY KEY,
  "documentId" TEXT NOT NULL REFERENCES "Document"("id") ON DELETE CASCADE,
  "content" TEXT NOT NULL,
  "normalizedContent" TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "tokenEstimate" INTEGER,
  "topic" TEXT,
  "difficulty" "Difficulty",
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "TopicChunk_documentId_chunkIndex_idx" ON "TopicChunk"("documentId", "chunkIndex");
CREATE INDEX "TopicChunk_topic_idx" ON "TopicChunk"("topic");

CREATE TABLE "Summary" (
  "id" TEXT PRIMARY KEY,
  "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "keyConcepts" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Summary_examId_createdAt_idx" ON "Summary"("examId", "createdAt");

CREATE TABLE "Flashcard" (
  "id" TEXT PRIMARY KEY,
  "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
  "sourceChunkId" TEXT REFERENCES "TopicChunk"("id") ON DELETE SET NULL,
  "front" TEXT NOT NULL,
  "back" TEXT NOT NULL,
  "topic" TEXT,
  "difficulty" "Difficulty",
  "confidence" DOUBLE PRECISION,
  "reviewCount" INTEGER NOT NULL DEFAULT 0,
  "intervalDays" INTEGER NOT NULL DEFAULT 0,
  "easeFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
  "nextReviewAt" TIMESTAMP(3),
  "lastReviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Flashcard_examId_nextReviewAt_idx" ON "Flashcard"("examId", "nextReviewAt");
CREATE INDEX "Flashcard_topic_idx" ON "Flashcard"("topic");

CREATE TABLE "Quiz" (
  "id" TEXT PRIMARY KEY,
  "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "mode" "QuizMode" NOT NULL DEFAULT 'MIXED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Quiz_examId_createdAt_idx" ON "Quiz"("examId", "createdAt");

CREATE TABLE "QuizQuestion" (
  "id" TEXT PRIMARY KEY,
  "quizId" TEXT NOT NULL REFERENCES "Quiz"("id") ON DELETE CASCADE,
  "sourceChunkId" TEXT REFERENCES "TopicChunk"("id") ON DELETE SET NULL,
  "kind" "QuizQuestionKind" NOT NULL,
  "topic" TEXT,
  "question" TEXT NOT NULL,
  "choices" JSONB,
  "answer" TEXT NOT NULL,
  "explanation" TEXT NOT NULL,
  "difficulty" "Difficulty",
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "QuizQuestion_quizId_idx" ON "QuizQuestion"("quizId");
CREATE INDEX "QuizQuestion_topic_idx" ON "QuizQuestion"("topic");

CREATE TABLE "StudyPlanTask" (
  "id" TEXT PRIMARY KEY,
  "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
  "date" TIMESTAMP(3) NOT NULL,
  "taskType" "TaskType" NOT NULL,
  "title" TEXT NOT NULL,
  "topic" TEXT,
  "estimatedMinutes" INTEGER NOT NULL,
  "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "StudyPlanTask_examId_date_idx" ON "StudyPlanTask"("examId", "date");
CREATE INDEX "StudyPlanTask_status_date_idx" ON "StudyPlanTask"("status", "date");

CREATE TABLE "Attempt" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "quizId" TEXT NOT NULL REFERENCES "Quiz"("id") ON DELETE CASCADE,
  "questionId" TEXT NOT NULL REFERENCES "QuizQuestion"("id") ON DELETE CASCADE,
  "topic" TEXT,
  "result" "AttemptResult" NOT NULL,
  "submittedAnswer" TEXT,
  "score" DECIMAL(5,2) NOT NULL,
  "responseTimeMs" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Attempt_userId_createdAt_idx" ON "Attempt"("userId", "createdAt");
CREATE INDEX "Attempt_quizId_idx" ON "Attempt"("quizId");

CREATE TABLE "TopicProgress" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
  "topic" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "correctAttempts" INTEGER NOT NULL DEFAULT 0,
  "accuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "averageScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "lastPracticedAt" TIMESTAMP(3),
  "nextRecommendedReviewAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "TopicProgress_userId_examId_topic_key" ON "TopicProgress"("userId", "examId", "topic");
CREATE INDEX "TopicProgress_examId_accuracy_idx" ON "TopicProgress"("examId", "accuracy");
