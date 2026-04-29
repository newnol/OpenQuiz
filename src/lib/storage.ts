import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { createServerSupabaseClient } from "./supabase-server";
import { slugify } from "@/lib/utils";

const DOCUMENTS_BUCKET = "documents";

/**
 * Build a storage key for a document in Supabase Storage.
 * Format: userId/examId/timestamp-uuid-fileName
 */
export function buildStorageKey(userId: string, examId: string, fileName: string) {
  const cleanName = slugify(fileName.replace(/\.[^.]+$/, "")) || "document";
  const extensionMatch = fileName.match(/(\.[^.]+)$/);
  const extension = extensionMatch ? extensionMatch[1].toLowerCase() : "";
  return `${userId}/${examId}/${Date.now()}-${randomUUID()}-${cleanName}${extension}`;
}

/**
 * Upload a file to Supabase Storage.
 */
export async function persistOriginalFile(
  key: string,
  fileType: string,
  body: Buffer
): Promise<string> {
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(key, body, {
      contentType: fileType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload file to Supabase Storage: ${error.message}`);
  }

  // Generate the public URL for the uploaded file
  const {
    data: { publicUrl },
  } = supabase.storage.from(DOCUMENTS_BUCKET).getPublicUrl(key);

  return publicUrl;
}

/**
 * Download a file from Supabase Storage.
 */
export async function readStoredFile(key: string): Promise<Buffer> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .download(key);

  if (error) {
    throw new Error(`Failed to download file from Supabase Storage: ${error.message}`);
  }

  if (!data) {
    throw new Error("Stored file data was empty.");
  }

  return Buffer.from(await data.arrayBuffer());
}

/**
 * Delete a file from Supabase Storage.
 */
export async function deleteStoredFile(key: string): Promise<void> {
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .remove([key]);

  if (error) {
    throw new Error(`Failed to delete file from Supabase Storage: ${error.message}`);
  }
}
