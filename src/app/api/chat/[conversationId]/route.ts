import { getApiUser } from "@/lib/api-auth";
import { sendChatMessage, streamChatMessage } from "@/lib/chat";

export async function POST(
  request: Request,
  { params }: { params: { conversationId: string } }
) {
  try {
    const user = await getApiUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { message } = body;

    if (!message || typeof message !== "string") {
      return Response.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Get the streaming header
    const stream = request.headers.get("X-Stream") === "true";

    if (stream) {
      // Stream response
      const openaiStream = await streamChatMessage(
        params.conversationId,
        user.id,
        message
      );

      const encoder = new TextEncoder();
      const readableStream = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of openaiStream) {
              const content = chunk.choices[0]?.delta?.content;
              if (content) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
                );
              }
            }
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        },
      });

      return new Response(readableStream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });
    } else {
      // Non-streaming response
      const response = await sendChatMessage(
        params.conversationId,
        user.id,
        message
      );

      return Response.json({ response });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chat failed";
    console.error("Chat error:", message);
    return Response.json({ error: message }, { status: 500 });
  }
}
