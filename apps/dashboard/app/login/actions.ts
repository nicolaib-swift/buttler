'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function login(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  // Adgangen afvises før Supabase kontaktes. Der findes én bruger, og det er
  // ikke et åbent system hvor forkerte logins er en normal hændelse.
  const owner = process.env.BUTTLER_OWNER_EMAIL?.toLowerCase()
  if (!owner || email !== owner) {
    redirect('/login?error=unauthorized')
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    redirect('/login?error=invalid')
  }

  revalidatePath('/', 'layout')
  redirect('/bord')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}
