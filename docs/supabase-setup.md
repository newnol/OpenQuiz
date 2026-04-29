# Supabase Setup Guide

This document describes the setup steps needed to fully integrate Supabase with OpenQuiz.

## 1. Database Setup

The Prisma schema has been updated to use Supabase Auth. Run the migration:

```bash
npx prisma migrate dev --name supabase_auth_integration
```

This will:
- Remove the `passwordHash` column from the User table
- Remove the `Session` table entirely
- Add `supabaseUserId` column (linked to Supabase Auth)

## 2. Supabase Storage Setup

Create a Supabase Storage bucket for documents:

1. Go to your Supabase project → Storage
2. Create a new bucket named `documents`
3. Set it to **Private** (not public)

## 3. Row Level Security (RLS) Policies

Apply the following RLS policies to the `documents` bucket:

### For the documents bucket:

```sql
-- Allow users to upload their own documents
CREATE POLICY "Users can upload documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to read their own documents
CREATE POLICY "Users can read own documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to delete their own documents
CREATE POLICY "Users can delete own documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
```

## 4. Environment Variables

Update your `.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
DATABASE_URL=postgresql://postgres:password@db.your-project.supabase.co/postgres
```

## 5. Testing Authentication

1. Navigate to `/auth/sign-up` and create an account
2. Verify the user is created in Supabase Auth
3. Check that the user record exists in your Prisma database
4. Test file upload functionality

## 6. Production Deployment

When deploying to production:

1. Set all environment variables in Vercel Project Settings
2. Run migrations on the production database
3. Create the Storage bucket and RLS policies in production Supabase project
4. Test the full auth flow including session refresh
