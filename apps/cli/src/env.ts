import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
config({ path: resolve(here, '../../../.env.local'), quiet: true })

function need(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(`Mangler ${key} i .env.local`)
  return value
}

export const env = {
  supabaseUrl: need('NEXT_PUBLIC_SUPABASE_URL'),
  serviceRoleKey: need('SUPABASE_SERVICE_ROLE_KEY'),
  ownerEmail: need('BUTTLER_OWNER_EMAIL').toLowerCase(),
  anthropicKey: () => need('ANTHROPIC_API_KEY'),
}
