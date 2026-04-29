import { getApiUser } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { generateExamFlashcards } from "@/lib/generation";
import { generateFlashcardsSchema } from "@/lib/validators";

export async function POST(request: Request, { params }: { params: Promise<{ examId: string }> }) {
  const user = await getApiUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { examId } = await params;
  const exam = await db.exam.findFirst({ where: { id: examId, userId: user.id } });
  if (!exam) {
    return Response.json({ error: "Exam not found" }, { status: 404 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = generateFlashcardsSchema.parse({ examId, count: body.count });
    const cards = await generateExamFlashcards(parsed.examId, parsed.count);
    return Response.json({ cards }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : "Failed to generate flashcards" }, { status: 400 });
  }
}
