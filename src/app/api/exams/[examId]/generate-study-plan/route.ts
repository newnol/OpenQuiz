import { getApiUser } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { generateExamStudyPlan } from "@/lib/generation";

export async function POST(_request: Request, { params }: { params: Promise<{ examId: string }> }) {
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
    const tasks = await generateExamStudyPlan(examId);
    return Response.json({ tasks }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : "Failed to generate study plan" }, { status: 400 });
  }
}
