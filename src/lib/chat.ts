import { OpenAI } from "openai";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

export interface ChatConversationWithMessages {
  id: string;
  userId: string;
  examId: string;
  title?: string | null;
  createdAt: Date;
  updatedAt: Date;
  messages: ChatMessage[];
}

/**
 * Create a new chat conversation.
 */
export async function createConversation(
  userId: string,
  examId: string,
  title?: string
) {
  return db.chatConversation.create({
    data: {
      userId,
      examId,
      title,
    },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/**
 * Get all conversations for a user and exam.
 */
export async function getConversations(userId: string, examId: string) {
  return db.chatConversation.findMany({
    where: { userId, examId },
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 1, // Get last message for preview
      },
    },
  });
}

/**
 * Get a specific conversation with all messages.
 */
export async function getConversation(
  conversationId: string,
  userId: string
): Promise<ChatConversationWithMessages | null> {
  return db.chatConversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  }) as Promise<ChatConversationWithMessages | null>;
}

/**
 * Verify conversation ownership.
 */
export async function verifyConversationOwnership(
  conversationId: string,
  userId: string
): Promise<boolean> {
  const conversation = await db.chatConversation.findUnique({
    where: { id: conversationId },
    select: { userId: true },
  });

  return conversation?.userId === userId;
}

/**
 * Get exam documents for context grounding.
 */
export async function getExamDocumentContext(examId: string): Promise<string> {
  const documents = await db.document.findMany({
    where: { examId, processedStatus: "READY" },
    select: { extractedText: true },
    take: 5, // Limit to 5 documents for context window
  });

  if (documents.length === 0) {
    return "No study materials available.";
  }

  return documents
    .map((doc, i) => `Document ${i + 1}:\n${doc.extractedText}`)
    .join("\n\n---\n\n");
}

/**
 * Send a message and get AI response.
 */
export async function sendChatMessage(
  conversationId: string,
  userId: string,
  message: string
): Promise<string> {
  // Verify ownership
  if (!(await verifyConversationOwnership(conversationId, userId))) {
    throw new Error("Unauthorized");
  }

  // Save user message
  const userMsg = await db.chatMessage.create({
    data: {
      conversationId,
      role: "user",
      content: message,
    },
  });

  try {
    // Get conversation history and context
    const conversation = await getConversation(conversationId, userId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const contextText = await getExamDocumentContext(conversation.examId);

    // Build messages for OpenAI
    const messages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
      {
        role: "system",
        content: `You are a helpful study assistant. Your role is to help students understand course material, answer questions about their study topics, and provide explanations based on their course materials.\n\nRelated study materials:\n${contextText}`,
      },
      ...conversation.messages.map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
      {
        role: "user",
        content: message,
      },
    ];

    // Get response from OpenAI
    const response = await openai.chat.completions.create({
      model: env.OPENAI_TEXT_MODEL,
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    });

    const assistantMessage =
      response.choices[0]?.message?.content || "I couldn't generate a response.";

    // Save assistant message
    const assistantMsg = await db.chatMessage.create({
      data: {
        conversationId,
        role: "assistant",
        content: assistantMessage,
      },
    });

    // Update conversation updated time
    await db.chatConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return assistantMessage;
  } catch (error) {
    // Clean up user message if API call fails
    await db.chatMessage.delete({
      where: { id: userMsg.id },
    });

    throw error;
  }
}

/**
 * Stream chat response (for real-time updates).
 */
export async function streamChatMessage(
  conversationId: string,
  userId: string,
  message: string
) {
  // Verify ownership
  if (!(await verifyConversationOwnership(conversationId, userId))) {
    throw new Error("Unauthorized");
  }

  // Save user message
  await db.chatMessage.create({
    data: {
      conversationId,
      role: "user",
      content: message,
    },
  });

  try {
    // Get conversation history and context
    const conversation = await getConversation(conversationId, userId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const contextText = await getExamDocumentContext(conversation.examId);

    // Build messages for OpenAI
    const messages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
      {
        role: "system",
        content: `You are a helpful study assistant. Your role is to help students understand course material, answer questions about their study topics, and provide explanations based on their course materials.\n\nRelated study materials:\n${contextText}`,
      },
      ...conversation.messages.map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
      {
        role: "user",
        content: message,
      },
    ];

    // Stream response from OpenAI
    const stream = await openai.chat.completions.create({
      model: env.OPENAI_TEXT_MODEL,
      messages,
      max_tokens: 1024,
      temperature: 0.7,
      stream: true,
    });

    return stream;
  } catch (error) {
    throw error;
  }
}

/**
 * Delete a conversation and all its messages.
 */
export async function deleteConversation(
  conversationId: string,
  userId: string
) {
  // Verify ownership
  if (!(await verifyConversationOwnership(conversationId, userId))) {
    throw new Error("Unauthorized");
  }

  return db.chatConversation.delete({
    where: { id: conversationId },
  });
}
