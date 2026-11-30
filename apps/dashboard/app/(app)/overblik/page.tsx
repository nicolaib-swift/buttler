import { format } from 'date-fns'
import { createClient } from '@/lib/supabase/server'
import { buildScorecard } from '@/lib/scorecard'
import { DAILY_TARGET, type Brief, type Pitch } from '@/lib/types'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { PitchCard } from '@/components/pitch-card'
import { TargetMeter } from '@/components/target-meter'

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

  // Målingen: 28 dages kort og domme, resten regnes i JS.
  const since = new Date(Date.now() - 28 * 864e5).toISOString()

  const [{ data: recent }, { data: votes }] = await Promise.all([
    supabase
      .from('pitches')
      .select('id,confidence,created_at')
      .gte('created_at', since)
      .returns<{ id: string; confidence: number; created_at: string }[]>(),
    supabase
      .from('feedback')
      .select('target_id,vote')
      .eq('target_type', 'pitch')
      .gte('created_at', since)
      .returns<{ target_id: string; vote: 'up' | 'down' }[]>(),
  ])

  const card = buildScorecard(recent ?? [], votes ?? [], today)

  return (
    <>
      <PageHeader
        title="Overblik"
        subtitle={brief?.headline ?? 'Dagens historieidéer, rangeret efter score.'}
      />

      <div className="space-y-10 px-8 py-6">
        <section className="grid grid-cols-3 gap-4 rounded-lg border p-5">
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
              Brugbare i dag
            </p>
            <TargetMeter
              useful={card.today.useful}
              total={card.today.total}
              target={DAILY_TARGET.useful}
            />
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Snit, 14 dage
            </p>
            <p className="tabular mt-2 font-serif text-3xl leading-none">
              {card.average.last14 !== null
                ? card.average.last14.toFixed(1)
                : '—'}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {card.average.last14 === null
                ? 'Ingen vurderinger endnu'
                : card.average.prev14 === null
                  ? `${card.average.days} vurderede dage`
                  : `${
                      card.average.last14 >= card.average.prev14 ? 'op' : 'ned'
                    } fra ${card.average.prev14.toFixed(1)} · ${
                      card.average.days
                    } dage`}
            </p>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Kalibrering
            </p>
            {card.calibration ? (
              <>
                <p className="tabular mt-2 font-serif text-3xl leading-none">
                  {card.calibration.predicted}
                  <span className="text-muted-foreground"> / </span>
                  {card.calibration.actual}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Buttler troede på {card.calibration.predicted}, du godkendte{' '}
                  {card.calibration.actual} af {card.calibration.rated} vurderede
                </p>
              </>
            ) : (
              <>
                <p className="tabular mt-2 font-serif text-3xl leading-none text-muted-foreground">
                  —
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Vurdér kortene, så kan Buttler se hvor dens dømmekraft svigter
                </p>
              </>
            )}
          </div>
        </section>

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
