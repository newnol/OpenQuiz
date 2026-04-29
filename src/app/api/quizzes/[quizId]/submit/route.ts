import { getApiUser } from "@/lib/api-auth";
import { submitQuiz } from "@/lib/mastery";
import { submitQuizSchema } from "@/lib/validators";

export async function POST(request: Request, { params }: { params: Promise<{ quizId: string }> }) {
  const user = await getApiUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { quizId } = await params;
    const body = await request.json();
    const parsed = submitQuizSchema.parse(body);
    const result = await submitQuiz({
      userId: user.id,
      quizId,
      answers: parsed.answers,
      elapsedMs: parsed.elapsedMs,
    });
    return Response.json(result, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : "Failed to submit quiz" }, { status: 400 });
  }
}
