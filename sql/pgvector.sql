CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS "ChunkEmbedding" (
  "chunkId" TEXT PRIMARY KEY REFERENCES "TopicChunk"("id") ON DELETE CASCADE,
  "embedding" vector(1536) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "ChunkEmbedding_embedding_ivfflat_idx"
  ON "ChunkEmbedding"
  USING ivfflat ("embedding" vector_cosine_ops)
  WITH (lists = 100);
