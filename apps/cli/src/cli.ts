import { doctor } from './runs/doctor.js'
import { setpassword } from './runs/setpassword.js'

/**
 * Administrationskommandoer til Supabase-siden.
 *
 * Buttler selv kører som Managed Agent hos Anthropic — se agents/ og
 * scripts/apply.sh. Her ligger kun det, der skal gøres mod databasen
 * fra en terminal.
 */
const COMMANDS = { doctor, setpassword } as const

const name = process.argv[2] as keyof typeof COMMANDS | undefined

if (!name || !(name in COMMANDS)) {
  console.error(`Brug: pnpm <${Object.keys(COMMANDS).join(' | ')}>`)
  process.exit(1)
}

try {
  const result = await COMMANDS[name]()
  console.log(JSON.stringify(result, null, 2))
  process.exit(0)
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
}
