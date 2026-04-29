import { db } from "@/lib/db";
import { embedTexts } from "@/lib/openai";

function toVectorLiteral(vector: number[]) {
  return `[${vector.map((value) => Number(value.toFixed(8))).join(",")}]`;
}

export async function upsertChunkEmbeddings(rows: Array<{ chunkId: string; embedding: number[] }>) {
  for (const row of rows) {
    const vectorLiteral = toVectorLiteral(row.embedding);
    await db.$executeRawUnsafe(
      `INSERT INTO "ChunkEmbedding" ("chunkId", "embedding") VALUES ($1, '${vectorLiteral}'::vector)
       ON CONFLICT ("chunkId") DO UPDATE SET "embedding" = EXCLUDED."embedding"`,
      row.chunkId,
    );
  }
}

export async function getLatestChunksForExam(examId: string, limit = 12) {
  return db.topicChunk.findMany({
    where: {
      document: {
        examId,
      },
    },
    include: {
      document: {
        select: {
          fileName: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
  });
}

export async function getRelevantChunksForExam(examId: string, query: string, limit = 12) {
  const trimmed = query.trim();
  if (!trimmed) {
    return getLatestChunksForExam(examId, limit);
  }

  try {
    const [embedding] = await embedTexts([trimmed]);
    const vectorLiteral = toVectorLiteral(embedding);

    const rows = await db.$queryRawUnsafe<Array<{ id: string }>>(
      `SELECT tc."id"
       FROM "ChunkEmbedding" ce
       JOIN "TopicChunk" tc ON tc."id" = ce."chunkId"
       JOIN "Document" d ON d."id" = tc."documentId"
       WHERE d."examId" = $1
       ORDER BY ce."embedding" <=> '${vectorLiteral}'::vector
       LIMIT $2`,
      examId,
      limit,
    );

    const ids = rows.map((row) => row.id);
    if (!ids.length) {
      return getLatestChunksForExam(examId, limit);
    }

    const chunks = await db.topicChunk.findMany({
      where: { id: { in: ids } },
      include: { document: { select: { fileName: true } } },
    });

    const order = new Map(ids.map((id, index) => [id, index]));
    return chunks.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  } catch {
    return getLatestChunksForExam(examId, limit);
  }
}
