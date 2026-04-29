# Architecture overview

## Request flow

1. A signed-in student creates an exam workspace.
2. The student uploads files or pastes notes.
3. The server extracts text, normalizes it, chunks it, and stores chunk records.
4. Embeddings are created for chunks and stored in a pgvector table.
5. Generation endpoints retrieve chunks and call OpenAI using structured outputs.
6. Quiz attempts update `Attempt` rows and roll up into `TopicProgress`.
7. Weak topics automatically create extra review tasks in the study plan.

## Key modules

- `src/lib/documents.ts`: ingestion and chunk persistence
- `src/lib/document-extraction.ts`: PDF, DOCX, PPTX, text extraction
- `src/lib/retrieval.ts`: pgvector raw queries and fallback retrieval
- `src/lib/generation.ts`: summaries, flashcards, quiz, and plan generation
- `src/lib/mastery.ts`: quiz grading, topic-progress updates, flashcard review spacing
- `src/lib/queries.ts`: dashboard and workspace data fetching

## Data design

The app separates:

- relational product data in Prisma-managed PostgreSQL tables
- vector embeddings in a raw SQL `ChunkEmbedding` table backed by `pgvector`

This keeps the business schema easy to evolve while still supporting semantic retrieval.
