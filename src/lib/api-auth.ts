import { getServerUser } from './supabase-server'
import { db } from './db'

/**
 * Get the authenticated user for API routes.
 * Returns the Prisma user record or null if not authenticated.
 */
export async function getApiUser() {
  const authUser = await getServerUser()
  if (!authUser) {
    return null
  }

  const user = await db.user.findUnique({
    where: { supabaseUserId: authUser.id },
  })

  return user
}

/**
 * Verify the user is authenticated and return the user record.
 * Throws an error if not authenticated.
 */
export async function requireApiUser() {
  const user = await getApiUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}
