import { db } from '../db.js'
import { env } from '../env.js'

/** Tjekker opsætningen, så fejlsøgning ikke bliver gætteri. */
export async function doctor() {
  console.log(`\nForventet ejer: ${env.ownerEmail}\n`)

  const { data, error } = await db.auth.admin.listUsers({ perPage: 200 })
  if (error) throw error

  if (data.users.length === 0) {
    console.log('  INGEN brugere i projektet.')
    return { users: 0 }
  }

  for (const u of data.users) {
    const isOwner = u.email?.toLowerCase() === env.ownerEmail
    console.log(`  ${isOwner ? '→' : ' '} ${u.email}`)
    console.log(`      mail bekræftet:  ${u.email_confirmed_at ?? 'NEJ — blokerer login'}`)
    console.log(`      har adgangskode: ${u.user_metadata?.no_password ? 'nej' : 'ja (antaget)'}`)
    console.log(`      sidste login:    ${u.last_sign_in_at ?? 'aldrig'}`)
    console.log(`      banned:          ${(u as { banned_until?: string }).banned_until ?? 'nej'}`)
  }

  const owner = data.users.find((u) => u.email?.toLowerCase() === env.ownerEmail)
  if (!owner) {
    console.log(`\n  INGEN bruger matcher ${env.ownerEmail}.`)
  }

  return { users: data.users.length, ownerFound: !!owner }
}
