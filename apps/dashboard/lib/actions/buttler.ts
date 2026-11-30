'use server'

import { revalidatePath } from 'next/cache'
import { AD_HOC_BUDGET, anthropic, buttler, isConfigured } from '@/lib/anthropic'
import { requireOwner } from '@/lib/supabase/server'

type Result<T = void> =
  | ({ ok: true } & (T extends void ? object : { data: T }))
  | { ok: false; error: string }

/**
 * Hver handling kræver en gyldig session. Dashboardet holder en
 * Anthropic-nøgle, så en uautoriseret kalder ville kunne starte kørsler
 * på Champs regning.
 */
async function guard(): Promise<string | null> {
  try {
    await requireOwner()
  } catch {
    return 'Ikke autoriseret.'
  }
  if (!isConfigured) {
    return 'Buttler er ikke konfigureret. Udfyld ANTHROPIC_API_KEY, BUTTLER_AGENT_ID og BUTTLER_ENVIRONMENT_ID i .env.local.'
  }
  return null
}

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof Error) return { ok: false, error: e.message }
  return { ok: false, error: 'Ukendt fejl.' }
}

/** Udløs morgenkørslen nu i stedet for at vente til kl. 06. */
export async function runNow(): Promise<Result<{ runId: string }>> {
  const blocked = await guard()
  if (blocked) return { ok: false, error: blocked }
  if (!buttler.deploymentId) {
    return { ok: false, error: 'BUTTLER_DEPLOYMENT_ID mangler.' }
  }

  try {
    const run = await anthropic.beta.deployments.run(buttler.deploymentId)
    revalidatePath('/buttler')
    return { ok: true, data: { runId: run.id } }
  } catch (e) {
    return fail(e)
  }
}

/** Sæt morgenkørslen på pause. Kørende sessioner fortsætter. */
export async function setPaused(paused: boolean): Promise<Result> {
  const blocked = await guard()
  if (blocked) return { ok: false, error: blocked }
  if (!buttler.deploymentId) {
    return { ok: false, error: 'BUTTLER_DEPLOYMENT_ID mangler.' }
  }

  try {
    if (paused) await anthropic.beta.deployments.pause(buttler.deploymentId)
    else await anthropic.beta.deployments.unpause(buttler.deploymentId)
    revalidatePath('/buttler')
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

/**
 * Ad hoc-opgave. Samme agent som morgenkørslen, bare med Champs besked i
 * stedet for cron'ens — derfor behøver vi ikke en separat "håndværker".
 *
 * Eget, lavere budgetloft: en ad hoc-opgave er typisk mindre end en fuld
 * morgenkørsel, og et løbsk spørgsmål skal ikke koste det samme.
 */
export async function askButtler(task: string): Promise<Result<{ sessionId: string }>> {
  const blocked = await guard()
  if (blocked) return { ok: false, error: blocked }

  const text = task.trim()
  if (text.length < 10) {
    return { ok: false, error: 'Skriv lidt mere om hvad du vil have.' }
  }

  try {
    const session = await anthropic.beta.sessions.create({
      agent: buttler.agentId!,
      environment_id: buttler.environmentId!,
      title: text.slice(0, 60),
      budget: AD_HOC_BUDGET,
      initial_events: [
        {
          type: 'user.message',
          content: [
            {
              type: 'text',
              text:
                `${text}\n\n` +
                'Dette er en ad hoc-opgave fra Champ, ikke morgenkørslen. ' +
                'Skriv ingen pitch-kort til databasen med mindre han beder om det — ' +
                'svar ham direkte. Dine hårde regler gælder uændret.',
            },
          ],
        },
      ],
    })

    revalidatePath('/buttler')
    return { ok: true, data: { sessionId: session.id } }
  } catch (e) {
    return fail(e)
  }
}

/** Send en besked ind i en kørende session: "drop den vinkel, kig på Herning". */
export async function steer(sessionId: string, message: string): Promise<Result> {
  const blocked = await guard()
  if (blocked) return { ok: false, error: blocked }

  const text = message.trim()
  if (!text) return { ok: false, error: 'Tom besked.' }

  try {
    await anthropic.beta.sessions.events.send(sessionId, {
      events: [{ type: 'user.message', content: [{ type: 'text', text }] }],
    })
    revalidatePath('/buttler')
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

/**
 * Afbryd en kørsel der er gået i ring.
 *
 * Agenten stopper ved næste sikre punkt, ikke øjeblikkeligt — og den ser
 * ikke afbrydelsen som en besked, den standser bare. Vil du have den til
 * noget andet, så send en besked bagefter.
 */
export async function interrupt(sessionId: string): Promise<Result> {
  const blocked = await guard()
  if (blocked) return { ok: false, error: blocked }

  try {
    await anthropic.beta.sessions.events.send(sessionId, {
      events: [{ type: 'user.interrupt' }],
    })
    revalidatePath('/buttler')
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}
