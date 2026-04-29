import { getApiUser } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { generateExamQuiz } from "@/lib/generation";
import { generateQuizSchema } from "@/lib/validators";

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
    const parsed = generateQuizSchema.parse({
      examId,
      title: body.title,
      questionCount: body.questionCount,
      mode: body.mode,
    });
    const quiz = await generateExamQuiz(parsed);
    return Response.json({ quiz }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : "Failed to generate quiz" }, { status: 400 });
  }
}
