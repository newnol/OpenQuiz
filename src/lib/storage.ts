import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";

import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { env, isS3Configured } from "@/lib/env";
import { slugify } from "@/lib/utils";

let client: S3Client | null = null;

function getS3Client() {
  if (!isS3Configured()) return null;

  if (!client) {
    client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID!,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
      },
    });
  }

  return client;
}

export function buildStorageKey(userId: string, examId: string, fileName: string) {
  const cleanName = slugify(fileName.replace(/\.[^.]+$/, "")) || "document";
  const extensionMatch = fileName.match(/(\.[^.]+)$/);
  const extension = extensionMatch ? extensionMatch[1].toLowerCase() : "";
  return `${userId}/${examId}/${Date.now()}-${randomUUID()}-${cleanName}${extension}`;
}

export async function persistOriginalFile(key: string, fileType: string, body: Buffer) {
  const s3 = getS3Client();
  if (!s3) return null;

  await s3.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: body,
      ContentType: fileType,
    }),
  );

  const endpoint = env.S3_ENDPOINT?.replace(/\/$/, "");
  return `${endpoint}/${env.S3_BUCKET}/${key}`;
}

export async function readStoredFile(key: string) {
  const s3 = getS3Client();
  if (!s3) {
    throw new Error("S3 is not configured for reading stored files.");
  }

  const response = await s3.send(
    new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    }),
  );

  if (!response.Body) {
    throw new Error("Stored file body was empty.");
  }

  const bytes = await response.Body.transformToByteArray();
  return Buffer.from(bytes);
}
