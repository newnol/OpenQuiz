import OpenAI from "openai";

import { env, isOpenAiConfigured } from "@/lib/env";

let client: OpenAI | null = null;

function getClient() {
  if (!isOpenAiConfigured()) {
    throw new Error("OpenAI API key is missing. Set OPENAI_API_KEY to enable AI features.");
  }

  if (!client) {
    client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }

  return client;
}

export async function embedTexts(texts: string[]) {
  if (!texts.length) return [];
  const openai = getClient();
  const response = await openai.embeddings.create({
    model: env.OPENAI_EMBEDDING_MODEL,
    input: texts,
  });
  return response.data.map((item) => item.embedding);
}

export async function generateStructuredJson<T>(args: {
  schemaName: string;
  schema: object;
  system: string;
  prompt: string;
}) {
  const openai = getClient();
  const response = await openai.responses.create({
    model: env.OPENAI_TEXT_MODEL,
    input: [
      {
        role: "system",
        content: [{ type: "input_text", text: args.system }],
      },
      {
        role: "user",
        content: [{ type: "input_text", text: args.prompt }],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: args.schemaName,
        schema: args.schema,
        strict: true,
      },
    },
  });

  const payload = response.output_text?.trim();
  if (!payload) {
    throw new Error("OpenAI returned an empty structured response.");
  }

  return JSON.parse(payload) as T;
}
