import { createInterface } from 'node:readline'
import { db, ownerId } from '../db.js'
import { env } from '../env.js'

/**
 * Sætter ejerens adgangskode via admin-API'et.
 *
 * Indtastningen er skjult og læses fra terminalen — ikke fra argv, så den
 * ikke ender i shell-historikken, og ikke fra en miljøvariabel, så den ikke
 * ender i en fil.
 */
export async function setpassword() {
  const password = await promptHidden(`Ny adgangskode for ${env.ownerEmail}: `)

  if (password.length < 8) {
    throw new Error('Supabase kræver mindst 8 tegn.')
  }

  const id = await ownerId()
  const { error } = await db.auth.admin.updateUserById(id, {
    password,
    email_confirm: true,
  })

  if (error) throw error

  console.log('\nAdgangskode sat. Prøv at logge ind på localhost:3002.')
  return { ok: true }
}

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })

    // Overskriv skrivefunktionen, så tegnene ikke ekkoer til skærmen.
    const output = rl as unknown as { output: { write: (s: string) => void } }
    const original = output.output.write.bind(output.output)
    let asked = false

    output.output.write = (chunk: string) => {
      if (!asked) original(chunk)
    }

    original(question)
    asked = true

    rl.question('', (answer) => {
      output.output.write = original
      original('\n')
      rl.close()
      resolve(answer.trim())
    })
  })
}
