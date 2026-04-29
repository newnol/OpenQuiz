# StudyPilot AI

A production-oriented Next.js app for the study planner product in your brief: students upload lecture materials, the app extracts and chunks them, then generates grounded summaries, flashcards, quizzes, and an adaptive study plan that works backward from the exam date.

## What is included

- Next.js App Router app with TypeScript and Tailwind
- Email/password auth with secure HTTP-only session cookies
- PostgreSQL + Prisma schema for exams, documents, chunks, flashcards, quizzes, attempts, and topic mastery
- pgvector integration via SQL migrations and raw Prisma queries
- File ingestion for PDF, DOCX, PPTX, TXT, Markdown, and pasted notes
- OpenAI-backed structured outputs for summaries, flashcards, and quizzes
- Adaptive study-plan generation with +1 / +3 / +7 review spacing and a final revision window
- Quiz submission flow that updates topic mastery and creates weak-topic review tasks
- Flashcard review flow with simple spaced repetition scheduling
- Dockerfile + docker-compose for local production-style bootstrapping

## Core routes

### Pages

- `/` landing page
- `/sign-in` and `/sign-up`
- `/dashboard`
- `/exams/new`
- `/exams/[examId]`
- `/exams/[examId]/plan`
- `/exams/[examId]/flashcards`
- `/quizzes/[quizId]`

### API endpoints

- `POST /api/exams`
- `POST /api/documents/upload`
- `POST /api/documents/notes`
- `POST /api/exams/[examId]/generate-summary`
- `POST /api/exams/[examId]/generate-flashcards`
- `POST /api/exams/[examId]/generate-quiz`
- `POST /api/exams/[examId]/generate-study-plan`
- `POST /api/quizzes/[quizId]/submit`
- `GET /api/health`

## Local setup

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Open the app at `http://localhost:3000`.

## Local Docker setup

```bash
docker compose up --build
```

This starts a `pgvector/pgvector` PostgreSQL database and the Next.js app.

## Environment variables

See `.env.example`.

Important values:

- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: required for AI generation and embeddings
- `OPENAI_TEXT_MODEL`: defaults to `gpt-4o-mini`
- `OPENAI_EMBEDDING_MODEL`: defaults to `text-embedding-3-small`
- `S3_*`: optional original-file persistence to S3-compatible storage

## Database notes

This app keeps relational data in Prisma and vector search in raw SQL because pgvector columns still commonly require custom migrations and raw queries when used through Prisma ORM.

Relevant files:

- `prisma/schema.prisma`
- `prisma/migrations/0001_init/migration.sql`
- `prisma/migrations/0002_pgvector/migration.sql`
- `sql/pgvector.sql`

## AI workflow

1. Upload notes or files
2. Extract text and normalize it
3. Chunk content with overlap and heuristic topic labels
4. Generate embeddings for chunk retrieval
5. Create summary / flashcards / quizzes from grounded chunks
6. Record quiz attempts
7. Update topic mastery and schedule extra work for weak topics

## Important assumptions

- OpenAI features require a valid API key
- File persistence to S3 is optional; the app still processes uploaded files even if S3 is not configured
- The current upload flow sends files through the app server, which is acceptable for common study documents; if you expect very large files or very high volume, switch to presigned direct-to-storage uploads next

## Suggested next production steps

- Add rate limiting on API routes
- Add email verification and password reset
- Add background jobs for large-file ingestion and long AI runs
- Add observability (Sentry, OpenTelemetry, structured logs)
- Add end-to-end tests and CI deployment workflow
