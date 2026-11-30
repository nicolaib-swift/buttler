import 'server-only'
import { anthropic, buttler, isConfigured } from '@/lib/anthropic'

export type LiveSession = {
  id: string
  title: string | null
  status: string
  createdAt: string
}

export type ButtlerStatus = {
  configured: boolean
  /** null når deployment-ID'et mangler, eller kaldet fejlede. */
  deployment: { paused: boolean; nextRuns: string[] } | null
  live: LiveSession[]
  error: string | null
}

/**
 * Læser Buttlers tilstand hos Anthropic. Fejler aldrigt hårdt — dashboardet
 * skal kunne vises, også når Managed Agents er nede eller ID'erne mangler.
 */
export async function readStatus(): Promise<ButtlerStatus> {
  if (!isConfigured) {
    return { configured: false, deployment: null, live: [], error: null }
  }

  const status: ButtlerStatus = {
    configured: true,
    deployment: null,
    live: [],
    error: null,
  }

  try {
    if (buttler.deploymentId) {
      const d = await anthropic.beta.deployments.retrieve(buttler.deploymentId)
      status.deployment = {
        paused: d.status === 'paused',
        nextRuns: d.schedule?.upcoming_runs_at ?? [],
      }
    }

    const sessions = await anthropic.beta.sessions.list({ limit: 20 })
    status.live = sessions.data
      .filter((s) => s.status === 'running' || s.status === 'rescheduling')
      .map((s) => ({
        id: s.id,
        title: s.title ?? null,
        status: s.status,
        createdAt: s.created_at,
      }))
  } catch (e) {
    status.error = e instanceof Error ? e.message : 'Kunne ikke læse status.'
  }

  return status
}
