import { normalizeWhitespace } from "@/lib/utils";

export type TextChunk = {
  chunkIndex: number;
  content: string;
  normalizedContent: string;
  tokenEstimate: number;
  topic?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  metadata?: Record<string, string | number | boolean>;
};

function estimateTokens(input: string) {
  return Math.ceil(input.length / 4);
}

function inferDifficulty(content: string): TextChunk["difficulty"] {
  const length = content.length;
  const formulaSignals = /\b(formula|equation|proof|derive|mechanism|pathway|exception)\b/i.test(content);

  if (length > 1200 || formulaSignals) return "HARD";
  if (length > 650) return "MEDIUM";
  return "EASY";
}

function inferTopic(content: string) {
  const lines = content.split("\n").map((line) => line.trim()).filter(Boolean);
  const first = lines[0] ?? "General";

  if (first.length <= 80 && /[A-Za-z]/.test(first)) return first.replace(/^[-#*\d.\s]+/, "");

  const sentence = content.split(/[.?!]\s/)[0] ?? "General";
  return sentence.slice(0, 80);
}

export function chunkText(input: string, maxChars = 1400, overlapChars = 180): TextChunk[] {
  const cleaned = normalizeWhitespace(input);
  if (!cleaned) return [];

  const paragraphs = cleaned.split(/\n\n+/);
  const chunks: TextChunk[] = [];
  let buffer = "";
  let index = 0;

  for (const paragraph of paragraphs) {
    const candidate = buffer ? `${buffer}\n\n${paragraph}` : paragraph;

    if (candidate.length <= maxChars) {
      buffer = candidate;
      continue;
    }

    if (buffer) {
      const normalized = normalizeWhitespace(buffer);
      chunks.push({
        chunkIndex: index++,
        content: buffer,
        normalizedContent: normalized,
        tokenEstimate: estimateTokens(buffer),
        topic: inferTopic(buffer),
        difficulty: inferDifficulty(buffer),
      });

      const overlap = buffer.slice(Math.max(0, buffer.length - overlapChars));
      buffer = `${overlap}\n\n${paragraph}`.slice(0, maxChars);
    } else {
      const slices = paragraph.match(new RegExp(`.{1,${maxChars}}`, "g")) ?? [paragraph];
      for (const slice of slices) {
        const normalized = normalizeWhitespace(slice);
        chunks.push({
          chunkIndex: index++,
          content: slice,
          normalizedContent: normalized,
          tokenEstimate: estimateTokens(slice),
          topic: inferTopic(slice),
          difficulty: inferDifficulty(slice),
        });
      }
      buffer = "";
    }
  }

  if (buffer) {
    const normalized = normalizeWhitespace(buffer);
    chunks.push({
      chunkIndex: index,
      content: buffer,
      normalizedContent: normalized,
      tokenEstimate: estimateTokens(buffer),
      topic: inferTopic(buffer),
      difficulty: inferDifficulty(buffer),
    });
  }

  return chunks;
}
