import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          // Kaster i Server Components, hvor cookies er read-only. proxy.ts
          // har allerede fornyet sessionen, så det er sikkert at ignorere.
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}

export async function requireOwner() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const owner = process.env.BUTTLER_OWNER_EMAIL?.toLowerCase()
  if (!user || !owner || user.email?.toLowerCase() !== owner) {
    throw new Error('Ikke autoriseret')
  }

  return { supabase, user }
}
