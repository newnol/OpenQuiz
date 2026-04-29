import { Buffer } from "node:buffer";
import { getServerUser } from "@/lib/supabase-server";
import { db } from "@/lib/db";
import { createUploadedDocument } from "@/lib/documents";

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
    const formData = await request.formData();
    const examId = formData.get("examId");
    const file = formData.get("file");

    if (typeof examId !== "string") {
      return Response.json({ error: "Missing examId" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return Response.json({ error: "Missing file upload" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const document = await createUploadedDocument({
      userId: user.id,
      examId,
      fileName: file.name,
      fileType: file.type || "application/octet-stream",
      buffer,
    });
    const chunkCount = await db.topicChunk.count({ where: { documentId: document.id } });
    return Response.json({ documentId: document.id, chunkCount }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : "Failed to upload document" }, { status: 400 });
  }
}
