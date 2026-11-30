import { createClient } from '@supabase/supabase-js'
import { env } from './env.js'

// Service role omgår RLS. Workeren kører kun på serveren og eksponeres aldrig.
export const db = createClient(env.supabaseUrl, env.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

let cachedOwnerId: string | null = null

/**
 * Buttler er et enkeltbrugersystem, men rækkerne har stadig owner_id, så RLS
 * i dashboardet virker. Workeren slår ejeren op én gang pr. proces.
 */
export async function ownerId(): Promise<string> {
  if (cachedOwnerId) return cachedOwnerId

  const { data, error } = await db.auth.admin.listUsers({ perPage: 200 })
  if (error) throw error

  const user = data.users.find((u) => u.email?.toLowerCase() === env.ownerEmail)
  if (!user) {
    throw new Error(
      `Ingen Supabase-bruger med mailen ${env.ownerEmail}. ` +
        'Opret den under Authentication → Users.'
    )
  }

  cachedOwnerId = user.id
  return user.id
}
