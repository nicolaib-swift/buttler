import { format } from 'date-fns'
import { createClient } from '@/lib/supabase/server'
import type { Brief, Pitch } from '@/lib/types'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { PitchCard } from '@/components/pitch-card'

export const dynamic = 'force-dynamic'

export default async function OverblikPage() {
  const supabase = await createClient()
  const today = format(new Date(), 'yyyy-MM-dd')

  const { data: brief } = await supabase
    .from('briefs')
    .select('*')
    .eq('brief_date', today)
    .maybeSingle<Brief>()

  const served = brief?.pitch_ids?.length
    ? ((await supabase
        .from('pitches')
        .select('*')
        .in('id', brief.pitch_ids)
        .order('score_total', { ascending: false })).data as Pitch[] | null) ?? []
    : []

  const { data: pinned } = await supabase
    .from('pitches')
    .select('*')
    .eq('status', 'pinned')
    .order('created_at', { ascending: false })
    .returns<Pitch[]>()

  const { data: warm } = await supabase
    .from('pitches')
    .select('*')
    .eq('status', 'warm')
    .order('score_total', { ascending: false })
    .limit(10)
    .returns<Pitch[]>()

  return (
    <>
      <PageHeader
        title="Overblik"
        subtitle={brief?.headline ?? 'Dagens historieidéer, rangeret efter score.'}
      />

      <div className="space-y-10 px-8 py-6">
        <section className="space-y-3">
          {served.length > 0 ? (
            served.map((p) => <PitchCard key={p.id} pitch={p} />)
          ) : (
            <EmptyState
              title="Ingen idéer endnu"
              body="Buttler har ikke kørt endnu. Når morgenkørslen er sat op, ligger dagens idéer her hver dag kl. 08.00 — rangeret, med regnestykker og kildeforslag."
            />
          )}
        </section>

        {pinned && pinned.length > 0 && (
          <Section title="Du arbejder på disse" count={pinned.length}>
            {pinned.map((p) => <PitchCard key={p.id} pitch={p} />)}
          </Section>
        )}

        {warm && warm.length > 0 && (
          <Section title="Stadig aktuelle" count={warm.length}>
            {warm.map((p) => <PitchCard key={p.id} pitch={p} />)}
          </Section>
        )}
      </div>
    </>
  )
}

function Section({
  title,
  count,
  children,
}: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
        <span className="tabular rounded-full bg-secondary px-1.5 py-0.5 text-[10px]">
          {count}
        </span>
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
