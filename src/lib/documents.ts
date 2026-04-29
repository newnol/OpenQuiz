import { Buffer } from "node:buffer";

import { db } from "@/lib/db";
import { chunkText } from "@/lib/chunking";
import { extractTextFromBuffer, normalizeExtractedText } from "@/lib/document-extraction";
import { isOpenAiConfigured } from "@/lib/env";
import { embedTexts } from "@/lib/openai";
import { upsertChunkEmbeddings } from "@/lib/retrieval";
import { buildStorageKey, persistOriginalFile } from "@/lib/storage";

async function ensureExamOwner(userId: string, examId: string) {
  const exam = await db.exam.findFirst({
    where: {
      id: examId,
      userId,
    },
  });

  if (!exam) {
    throw new Error("Exam not found.");
  }

  return exam;
}

async function processDocumentText(documentId: string, sourceText: string) {
  const normalizedText = normalizeExtractedText(sourceText);
  if (normalizedText.length < 25) {
    throw new Error("Document text was too short after extraction.");
  }

  const chunks = chunkText(normalizedText);
  if (!chunks.length) {
    throw new Error("No chunks could be created from the supplied document.");
  }

  await db.document.update({
    where: { id: documentId },
    data: {
      extractedText: normalizedText,
      processedStatus: "PROCESSING",
      processingError: null,
    },
  });

  await db.topicChunk.deleteMany({ where: { documentId } });
  await db.topicChunk.createMany({
    data: chunks.map((chunk) => ({
      documentId,
      content: chunk.content,
      normalizedContent: chunk.normalizedContent,
      chunkIndex: chunk.chunkIndex,
      tokenEstimate: chunk.tokenEstimate,
      topic: chunk.topic,
      difficulty: chunk.difficulty,
      metadata: chunk.metadata,
    })),
  });

  const createdChunks = await db.topicChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
  });

  if (isOpenAiConfigured()) {
    try {
      const embeddings = await embedTexts(createdChunks.map((chunk) => chunk.normalizedContent));
      await upsertChunkEmbeddings(
        createdChunks.map((chunk, index) => ({
          chunkId: chunk.id,
          embedding: embeddings[index],
        })),
      );
    } catch (error) {
      console.error("Failed to generate embeddings", error);
    }
  }

  await db.document.update({
    where: { id: documentId },
    data: {
      processedStatus: "READY",
    },
  });

  return { chunkCount: createdChunks.length };
}

export async function createNotesDocument(args: {
  userId: string;
  examId: string;
  fileName: string;
  notes: string;
}) {
  await ensureExamOwner(args.userId, args.examId);

  const document = await db.document.create({
    data: {
      userId: args.userId,
      examId: args.examId,
      sourceType: "PASTED_NOTES",
      fileName: args.fileName,
      fileType: "text/plain",
      pastedNotes: args.notes,
      processedStatus: "PENDING",
    },
  });

  try {
    await processDocumentText(document.id, args.notes);
    return document;
  } catch (error) {
    await db.document.update({
      where: { id: document.id },
      data: {
        processedStatus: "FAILED",
        processingError: error instanceof Error ? error.message : "Unknown processing error",
      },
    });
    throw error;
  }
}

export async function createUploadedDocument(args: {
  userId: string;
  examId: string;
  fileName: string;
  fileType: string;
  buffer: Buffer;
}) {
  await ensureExamOwner(args.userId, args.examId);

  const storageKey = buildStorageKey(args.userId, args.examId, args.fileName);
  const storageUrl = await persistOriginalFile(storageKey, args.fileType, args.buffer);

  const document = await db.document.create({
    data: {
      userId: args.userId,
      examId: args.examId,
      sourceType: "UPLOAD",
      fileName: args.fileName,
      fileType: args.fileType,
      storageKey: storageUrl ? storageKey : null,
      storageUrl,
      processedStatus: "PENDING",
      metadata: {
        bytes: args.buffer.length,
      },
    },
  });

  try {
    const extractedText = await extractTextFromBuffer(args.buffer, args.fileName, args.fileType);
    await processDocumentText(document.id, extractedText);
    return document;
  } catch (error) {
    await db.document.update({
      where: { id: document.id },
      data: {
        processedStatus: "FAILED",
        processingError: error instanceof Error ? error.message : "Unknown processing error",
      },
    });
    throw error;
  }
}
