import { createServerSupabaseClient } from './supabase-server'
import { prisma } from './db'

/**
 * Register a new user with Supabase Auth and create a Prisma User record.
 */
export async function registerUser(email: string, password: string, name?: string) {
  const supabase = await createServerSupabaseClient()

  // Create user in Supabase Auth
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) {
    throw new Error(`Auth signup failed: ${error.message}`)
  }

  if (!data.user) {
    throw new Error('No user returned from signup')
  }

  // Create user record in Prisma
  const user = await prisma.user.create({
    data: {
      supabaseUserId: data.user.id,
      email,
      name: name || undefined,
    },
  })

  return user
}

/**
 * Sign in a user with Supabase Auth.
 */
export async function signInUser(email: string, password: string) {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(`Auth signin failed: ${error.message}`)
  }

  if (!data.user) {
    throw new Error('No user returned from signin')
  }

  // Get or create user record in Prisma
  let user = await prisma.user.findUnique({
    where: { supabaseUserId: data.user.id },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        supabaseUserId: data.user.id,
        email: data.user.email || '',
      },
    })
  }

  return user
}

/**
 * Sign out the current user.
 */
export async function signOutUser() {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new Error(`Auth signout failed: ${error.message}`)
  }
}

/**
 * Reset password for a user.
 */
export async function resetUserPassword(email: string) {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.APP_URL}/auth/reset-password`,
  })

  if (error) {
    throw new Error(`Password reset failed: ${error.message}`)
  }
}

/**
 * Update password for the current user.
 */
export async function updateUserPassword(password: string) {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase.auth.updateUser({
    password,
  })

  if (error) {
    throw new Error(`Password update failed: ${error.message}`)
  }
}

/**
 * Get the current authenticated user.
 */
export async function getCurrentAuthUser() {
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  // Get user from Prisma
  const dbUser = await prisma.user.findUnique({
    where: { supabaseUserId: user.id },
  })

  return dbUser
}

/**
 * Get the current session.
 */
export async function getCurrentAuthSession() {
  const supabase = await createServerSupabaseClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  return session
}

/**
 * Verify the user has a valid session.
 */
export async function verifyAuthSession() {
  const session = await getCurrentAuthSession()

  if (!session) {
    throw new Error('No active session')
  }

  return session
}
