import { Buffer } from "node:buffer";

import JSZip from "jszip";

import { normalizeWhitespace } from "@/lib/utils";

function extensionOf(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? "";
}

function stripXmlTags(input: string) {
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function extractPdf(buffer: Buffer) {
  const pdfParse = (await import("pdf-parse")).default;
  const result = await pdfParse(buffer);
  return result.text;
}

async function extractDocx(buffer: Buffer) {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

async function extractPptx(buffer: Buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((fileName) => /^ppt\/slides\/slide\d+\.xml$/.test(fileName))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const slides: string[] = [];

  for (const slideName of slideNames) {
    const file = zip.file(slideName);
    if (!file) continue;
    const xml = await file.async("string");
    const textParts = [...xml.matchAll(/<a:t[^>]*>(.*?)<\/a:t>/g)].map((match) => stripXmlTags(match[1]));
    if (textParts.length) {
      slides.push(textParts.join(" "));
    }
  }

  return slides.join("\n\n");
}

export async function extractTextFromBuffer(buffer: Buffer, fileName: string, fileType: string) {
  const extension = extensionOf(fileName);
  const normalizedType = fileType.toLowerCase();

  if (normalizedType.includes("pdf") || extension === "pdf") {
    return extractPdf(buffer);
  }

  if (
    normalizedType.includes("word") ||
    normalizedType.includes("officedocument.wordprocessingml") ||
    extension === "docx"
  ) {
    return extractDocx(buffer);
  }

  if (
    normalizedType.includes("presentation") ||
    normalizedType.includes("officedocument.presentationml") ||
    extension === "pptx"
  ) {
    return extractPptx(buffer);
  }

  if (["txt", "md", "markdown", "csv"].includes(extension) || normalizedType.startsWith("text/")) {
    return buffer.toString("utf8");
  }

  throw new Error(`Unsupported file type for extraction: ${fileType || extension || "unknown"}`);
}

export function normalizeExtractedText(text: string) {
  return normalizeWhitespace(text)
    .replace(/\n ?• ?/g, "\n- ")
    .replace(/\n ?· ?/g, "\n- ");
}
