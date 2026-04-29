"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChatContainer } from "@/components/chat-container";
import { ChatInput } from "@/components/chat-input";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatConversation {
  id: string;
  title?: string | null;
  messages: Message[];
}

export default function ChatPage() {
  const params = useParams();
  const examId = params.examId as string;

  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create or load conversation
  useEffect(() => {
    const initializeChat = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/chat/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ examId }),
        });

        if (!response.ok) {
          throw new Error("Failed to create conversation");
        }

        const data = await response.json();
        setConversation(data.conversation);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to initialize chat";
        setError(message);
        console.error("Chat initialization error:", message);
      } finally {
        setLoading(false);
      }
    };

    initializeChat();
  }, [examId]);

  const handleSendMessage = useCallback(
    async (message: string) => {
      if (!conversation) return;

      try {
        setSending(true);
        setError(null);

        const response = await fetch(
          `/api/chat/${conversation.id}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message }),
          }
        );

        if (!response.ok) {
          throw new Error("Failed to send message");
        }

        const data = await response.json();

        // Add user and assistant messages to conversation
        setConversation((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: `user-${Date.now()}`,
                role: "user",
                content: message,
              },
              {
                id: `assistant-${Date.now()}`,
                role: "assistant",
                content: data.response,
              },
            ],
          };
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to send message";
        setError(message);
        console.error("Send message error:", message);
      } finally {
        setSending(false);
      }
    },
    [conversation]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <p className="text-gray-500">Initializing chat...</p>
      </div>
    );
  }

  if (error && !conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50 gap-4">
        <p className="text-red-500">{error}</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b p-4">
        <h1 className="text-2xl font-bold text-gray-900">
          {conversation?.title || "Study Assistant"}
        </h1>
        <p className="text-sm text-gray-500">Ask questions about your study material</p>
      </div>

      {/* Chat content */}
      <div className="flex-1 overflow-hidden p-4">
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}
        <ChatContainer
          messages={conversation?.messages || []}
          isLoading={sending}
        />
      </div>

      {/* Input area */}
      <div className="bg-white border-t p-4">
        <ChatInput
          onSendMessage={handleSendMessage}
          isLoading={sending}
        />
      </div>
    </div>
  );
}
