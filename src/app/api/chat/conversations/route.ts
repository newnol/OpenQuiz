import { getApiUser } from "@/lib/api-auth";
import { createConversation, getConversations } from "@/lib/chat";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const user = await getApiUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const examId = searchParams.get("examId");

    if (!examId) {
      return Response.json(
        { error: "examId is required" },
        { status: 400 }
      );
    }

    // Verify user has access to this exam
    const exam = await db.exam.findUnique({
      where: { id: examId },
      select: { userId: true },
    });

    if (exam?.userId !== user.id) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const conversations = await getConversations(user.id, examId);
    return Response.json({ conversations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get conversations";
    console.error("Get conversations error:", message);
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getApiUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { examId, title } = body;

    if (!examId) {
      return Response.json(
        { error: "examId is required" },
        { status: 400 }
      );
    }

    // Verify user has access to this exam
    const exam = await db.exam.findUnique({
      where: { id: examId },
      select: { userId: true, title: true },
    });

    if (exam?.userId !== user.id) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const conversation = await createConversation(
      user.id,
      examId,
      title || `Chat about ${exam.title}`
    );

    return Response.json({ conversation }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create conversation";
    console.error("Create conversation error:", message);
    return Response.json({ error: message }, { status: 500 });
  }
}
