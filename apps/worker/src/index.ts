import cron from 'node-cron'
import { discovery } from './runs/discovery.js'

const TZ = 'Europe/Copenhagen'

/**
 * Døgnrytmen fra BUTTLER_SPEC.md §5. Kørslerne er spredt, så en fejlet
 * indsamling kl. 02 kan nå at blive opdaget og gentaget, inden overblikket
 * skal være klar kl. 08.
 *
 * Fase 1 har kun discovery. collect/analyse/curate kobles på her, efterhånden
 * som de bygges — rytmen er allerede på plads.
 */
const SCHEDULE: Array<{ cron: string; name: string; fn: () => Promise<unknown> }> = [
  { cron: '0 3 * * 0', name: 'discovery (ugentlig)', fn: discovery },
]

function guard(name: string, fn: () => Promise<unknown>) {
  return async () => {
    try {
      await fn()
    } catch {
      // withRun har allerede skrevet fejlen til agent_runs. En fejlet kørsel
      // må ikke vælte processen — næste kørsel skal stadig fyre.
      console.error(`[cron] ${name} fejlede, men workeren kører videre`)
    }
  }
}

for (const job of SCHEDULE) {
  cron.schedule(job.cron, guard(job.name, job.fn), { timezone: TZ })
  console.log(`[cron] ${job.name.padEnd(24)} ${job.cron}`)
}

console.log(`\nButtler er til tjeneste. Tidszone: ${TZ}.`)
