import { formatDistanceToNow } from 'date-fns'
import { da } from 'date-fns/locale'
import { createClient } from '@/lib/supabase/server'
import { consoleUrl } from '@/lib/anthropic'
import { readStatus } from '@/lib/buttler-status'
import type { AgentRun } from '@/lib/types'
import { ButtlerControls } from '@/components/buttler-controls'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

const RUN_LABELS: Record<AgentRun['kind'], string> = {
  morning: 'Morgenkørsel',
  manual: 'Manuel kørsel',
  selftune: 'Selvjustering',
}

export default async function ButtlerPage() {
  const supabase = await createClient()
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString()

  const { data: runs } = await supabase
    .from('agent_runs')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(25)
    .returns<AgentRun[]>()

  const { data: votes } = await supabase
    .from('feedback')
    .select('vote')
    .eq('target_type', 'pitch')
    .gte('created_at', weekAgo)
    .returns<{ vote: 'up' | 'down' }[]>()

  const up = votes?.filter((v) => v.vote === 'up').length ?? 0
  const total = votes?.length ?? 0
  const hitRate = total > 0 ? Math.round((up / total) * 100) : null

  const spend = (runs ?? [])
    .filter((r) => r.started_at >= weekAgo)
    .reduce((sum, r) => sum + Number(r.cost_usd), 0)

  const last = runs?.[0]

  const status = await readStatus()
  // Workspace-ID'et hører ikke i browserbundlet, så linkene bygges her.
  const consoleUrls = Object.fromEntries(
    status.live.map((s) => [s.id, consoleUrl(s.id)])
  )

  return (
    <>
      <PageHeader title="Buttler" subtitle="Hvor hårdt arbejder han, og bliver han bedre?" />

      <div className="space-y-10 px-8 py-6">
        <ButtlerControls status={status} consoleUrls={consoleUrls} />

        <section className="grid grid-cols-3 gap-4">
          <Stat
            label="Hitrate, 7 dage"
            value={hitRate !== null ? `${hitRate} %` : '—'}
            note={total > 0 ? `${up} af ${total} kort` : 'Ingen vurderinger endnu'}
          />
          <Stat
            label="Forbrug, 7 dage"
            value={`$${spend.toFixed(2)}`}
            note="Claude API"
          />
          <Stat
            label="Seneste kørsel"
            value={
              last
                ? formatDistanceToNow(new Date(last.started_at), {
                    locale: da,
                    addSuffix: true,
                  })
                : '—'
            }
            note={last ? RUN_LABELS[last.kind] : 'Aldrig kørt'}
          />
        </section>

        <section>
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Kørselslog
          </h3>

          {runs && runs.length > 0 ? (
            <ul className="divide-y rounded-lg border">
              {runs.map((run) => (
                <li key={run.id} className="flex items-baseline gap-3 px-4 py-3 text-sm">
                  <Badge
                    variant={
                      run.status === 'failed'
                        ? 'destructive'
                        : run.status === 'running'
                          ? 'default'
                          : 'secondary'
                    }
                    className="shrink-0 font-normal"
                  >
                    {RUN_LABELS[run.kind]}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {run.error ?? run.summary ?? '—'}
                  </span>
                  <span className="tabular shrink-0 text-xs text-muted-foreground">
                    ${Number(run.cost_usd).toFixed(3)}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(run.started_at), {
                      locale: da,
                      addSuffix: true,
                    })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Buttler har ikke arbejdet endnu"
              body="Når morgenkørslen har kørt, står hver session her med forbrug og resultat. Fejler en kørsel kl. 06, kan du se præcis hvorfor — to timer før du skal bruge den."
            />
          )}
        </section>
      </div>
    </>
  )
}

function Stat({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note: string
}) {
  return (
    <div className="rounded-lg border p-5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="tabular mt-2 font-serif text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}
