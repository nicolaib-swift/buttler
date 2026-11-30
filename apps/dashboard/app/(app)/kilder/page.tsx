import { formatDistanceToNow } from 'date-fns'
import { da } from 'date-fns/locale'
import { createClient } from '@/lib/supabase/server'
import type { Source } from '@/lib/types'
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

  return (
    <>
      <PageHeader
        title="Kilder"
        subtitle="Hvad Buttler lytter til, og hvad hver kilde faktisk leverer."
      />

      <div className="px-8 py-6">
        {sources && sources.length > 0 ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kilde</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Hitrate</TableHead>
                  <TableHead className="text-right">Fund</TableHead>
                  <TableHead>Sidst hentet</TableHead>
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
                      <TableCell className="tabular text-right">
                        {total > 0 ? `${Math.round((s.hits / total) * 100)} %` : '—'}
                      </TableCell>
                      <TableCell className="tabular text-right text-muted-foreground">
                        {total > 0 ? `${s.hits}/${total}` : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {s.last_polled
                          ? formatDistanceToNow(new Date(s.last_polled), {
                              locale: da,
                              addSuffix: true,
                            })
                          : 'aldrig'}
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

            <p className="mt-3 text-xs text-muted-foreground">
              Hitrate er andelen af fund fra kilden, du har godkendt. Leverer en
              kilde ikke over tid, foreslår Buttler selv at slå den fra.
            </p>
          </>
        ) : (
          <EmptyState
            title="Ingen kilder endnu"
            body="Buttler opretter sine kilder ved første kørsel og noterer herefter, hvad hver af dem leverer. De verificerede tabel-ID'er og ressortområder ligger i agents/datakilder.md."
          />
        )}
      </div>
    </>
  )
}
