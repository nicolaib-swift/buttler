import { createClient } from '@/lib/supabase/server'
import type { Series, Source } from '@/lib/types'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'

export const dynamic = 'force-dynamic'

export default async function KilderPage() {
  const supabase = await createClient()

  const { data: sources } = await supabase
    .from('sources')
    .select('*')
    .order('kind')
    .returns<Source[]>()

  const { data: pending } = await supabase
    .from('series')
    .select('*')
    .is('approved_at', null)
    .order('theme')
    .returns<Series[]>()

  return (
    <>
      <PageHeader
        title="Kilder"
        subtitle="Kilderegistry og serie-koblinger. Buttler foreslår, du godkender."
      />

      <div className="space-y-10 px-8 py-6">
        {pending && pending.length > 0 && (
          <section>
            <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Afventer din godkendelse
              <span className="tabular ml-2 rounded-full bg-foreground px-1.5 py-0.5 text-[10px] text-background">
                {pending.length}
              </span>
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Indikator</TableHead>
                  <TableHead>Tema</TableHead>
                  <TableHead>Fundet ID</TableHead>
                  <TableHead>Geo-niveauer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.indicator}</TableCell>
                    <TableCell className="text-muted-foreground">{s.theme}</TableCell>
                    <TableCell className="font-mono text-xs">{s.external_id}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {s.geo_levels.join(', ') || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="mt-2 text-xs text-muted-foreground">
              Godkendelses-UI kommer sammen med discovery-runnet i Fase 1.
            </p>
          </section>
        )}

        <section>
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Kilderegistry
          </h3>

          {sources && sources.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kilde</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Vægt</TableHead>
                  <TableHead className="text-right">Hitrate</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sources.map((s) => {
                  const total = s.hits + s.misses
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.label}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {s.kind}
                      </TableCell>
                      <TableCell className="tabular text-right">{s.weight}</TableCell>
                      <TableCell className="tabular text-right text-muted-foreground">
                        {total > 0 ? `${Math.round((s.hits / total) * 100)} %` : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={s.enabled ? 'secondary' : 'outline'}
                          className="font-normal"
                        >
                          {s.enabled ? 'aktiv' : 'slået fra'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              title="Ingen kilder endnu"
              body="Kør discovery-runnet, så finder Buttler de faktiske tabel-ID'er hos Danmarks Statistik, Nationalbanken og Folketinget og lægger dem her til din godkendelse."
            />
          )}
        </section>
      </div>
    </>
  )
}
