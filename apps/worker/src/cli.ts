import { discovery } from './runs/discovery.js'
import { report } from './runs/report.js'

const COMMANDS = {
  discovery,
  report,
} as const

const name = process.argv[2] as keyof typeof COMMANDS | undefined

if (!name || !(name in COMMANDS)) {
  console.error(`Brug: pnpm --filter worker <${Object.keys(COMMANDS).join(' | ')}>`)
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
