import { db, ownerId } from './db.js'

export type RunKind = 'discovery' | 'collect' | 'analyse' | 'curate' | 'selftune'

/**
 * Omslutter en kørsel, så den altid efterlader en række i agent_runs — også når
 * den fejler. Fejler en kørsel kl. 04, skal det kunne ses i dashboardet kl. 08.
 */
export async function withRun<T>(
  kind: RunKind,
  fn: (ctx: { runId: string; owner: string }) => Promise<{ summary: string; result: T }>
): Promise<T> {
  const owner = await ownerId()

  const { data: run, error } = await db
    .from('agent_runs')
    .insert({ owner_id: owner, kind, status: 'running' })
    .select('id')
    .single()

  if (error) throw error

  const started = Date.now()

  try {
    const { summary, result } = await fn({ runId: run.id, owner })

    await db
      .from('agent_runs')
      .update({ status: 'ok', finished_at: new Date().toISOString(), summary })
      .eq('id', run.id)

    console.log(`[${kind}] ok på ${Math.round((Date.now() - started) / 1000)}s — ${summary}`)
    return result
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)

    await db
      .from('agent_runs')
      .update({ status: 'failed', finished_at: new Date().toISOString(), error: message })
      .eq('id', run.id)

    console.error(`[${kind}] FEJLEDE — ${message}`)
    throw e
  }
}
