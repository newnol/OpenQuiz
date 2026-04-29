export const groundingSystemPrompt = [
  "You are an exam prep copilot.",
  "Use only the supplied course material.",
  "Do not invent facts beyond the supplied chunks.",
  "When a sourceChunkId is required, only use ids that are present in the prompt.",
  "Prefer concise educational explanations in plain student-friendly language.",
].join(" ");

export function buildSummaryPrompt(examTitle: string, subject: string, chunks: string[]) {
  return [
    `Exam title: ${examTitle}`,
    `Subject: ${subject}`,
    "Create a compact, high-signal study summary grounded only in these chunks.",
    "Return: overview, key concepts, dependencies, and high-risk exam areas.",
    "Chunks:",
    chunks.join("\n\n---\n\n"),
  ].join("\n");
}

export function buildFlashcardPrompt(examTitle: string, count: number, chunks: string[]) {
  return [
    `Exam title: ${examTitle}`,
    `Create ${count} grounded flashcards.`,
    "Focus on definitions, processes, formulas, comparisons, pitfalls, and cause/effect.",
    "Avoid duplicates and vague cards.",
    "Each card must include front, back, topic, difficulty, sourceChunkId, confidence.",
    "Chunks:",
    chunks.join("\n\n---\n\n"),
  ].join("\n");
}

export function buildQuizPrompt(examTitle: string, count: number, mode: string, chunks: string[]) {
  return [
    `Exam title: ${examTitle}`,
    `Create ${count} grounded quiz questions in ${mode} mode.`,
    "Use a balanced difficulty mix.",
    "Every question must include kind, question, choices if applicable, answer, explanation, difficulty, sourceChunkId, and topic.",
    "Short-answer questions should have brief canonical answers.",
    "Chunks:",
    chunks.join("\n\n---\n\n"),
  ].join("\n");
}
