import { getServerUser } from "@/lib/supabase-server";
import { db } from "@/lib/db";
import { createNotesDocument } from "@/lib/documents";
import { notesUploadSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const authUser = await getServerUser();
  if (!authUser) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.user.findUnique({
    where: { supabaseUserId: authUser.id },
  });

  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = notesUploadSchema.parse(body);
    const document = await createNotesDocument({
      userId: user.id,
      examId: parsed.examId,
      fileName: parsed.fileName,
      notes: parsed.notes,
    });
    const chunkCount = await db.topicChunk.count({ where: { documentId: document.id } });
    return Response.json({ documentId: document.id, chunkCount }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : "Failed to process notes" }, { status: 400 });
  }
}
