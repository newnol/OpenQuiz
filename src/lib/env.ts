import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().min(1),
  
  // Application
  APP_URL: z.string().url().default("http://localhost:3000"),
  
  // Session & Auth
  SESSION_COOKIE_NAME: z.string().default("study_planner_session"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  
  // OpenAI (AI Generation & Chat)
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_TEXT_MODEL: z.string().default("gpt-4-turbo"),
  OPENAI_EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),
  
  // Supabase (Optional - if using Supabase)
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  
  // S3 (Legacy - Optional if migrated to Supabase Storage)
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().default("auto"),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment variables");
}

export const env = parsed.data;

export function isOpenAiConfigured() {
  return Boolean(env.OPENAI_API_KEY);
}

export function isS3Configured() {
  return Boolean(
    env.S3_BUCKET &&
      env.S3_ENDPOINT &&
      env.S3_ACCESS_KEY_ID &&
      env.S3_SECRET_ACCESS_KEY,
  );
}
