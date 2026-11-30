import 'server-only'
import Anthropic from '@anthropic-ai/sdk'

/**
 * Serverside-klient til at styre Buttler. Nøglen må aldrig nå browseren —
 * derfor `server-only`, som gør det til en byggefejl at importere herfra
 * i en client component.
 */
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

/**
 * ID'erne på de ressourcer der er oprettet i Console. Dashboardet opretter
 * dem ikke — det styrer dem.
 */
export const buttler = {
  agentId: process.env.BUTTLER_AGENT_ID,
  environmentId: process.env.BUTTLER_ENVIRONMENT_ID,
  deploymentId: process.env.BUTTLER_DEPLOYMENT_ID,
}

/** Sandt når kontrolfladen kan bruges. Uden dette viser UI'et en forklaring. */
export const isConfigured = Boolean(
  process.env.ANTHROPIC_API_KEY && buttler.agentId && buttler.environmentId
)

/** Loft pr. ad hoc-session. Samme form som i deployment'et: hele US-cents. */
export const AD_HOC_BUDGET = {
  type: 'limit' as const,
  max_list_cost: { amount: '100', currency: 'USD' as const },
}

const WORKSPACE = process.env.ANTHROPIC_WORKSPACE_ID ?? 'default'

/** Dybt link til Console-sporet. Vi bygger ikke selv en trace-visning. */
export function consoleUrl(sessionId: string) {
  return `https://platform.claude.com/workspaces/${WORKSPACE}/sessions/${sessionId}`
}
