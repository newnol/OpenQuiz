import { getApiUser } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { createExamSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createExamSchema.parse(body);

    const exam = await db.exam.create({
      data: {
        userId: user.id,
        title: parsed.title,
        subject: parsed.subject,
        examDate: parsed.examDate,
        targetScore: parsed.targetScore,
        dailyStudyMinutes: parsed.dailyStudyMinutes,
        timezone: parsed.timezone,
      },
    });

    return Response.json({ exam }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Failed to create exam" }, { status: 400 });
  }
}
