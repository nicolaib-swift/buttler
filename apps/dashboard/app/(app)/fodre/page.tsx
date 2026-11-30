import { format } from 'date-fns'
import { da } from 'date-fns/locale'
import { Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import type { CorpusItem } from '@/lib/types'
import { FeedForm } from '@/components/feed-form'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

const KIND_LABELS: Record<CorpusItem['kind'], string> = {
  article: 'Artikel',
  note: 'Note',
  link: 'Link',
  video: 'Video',
  audio: 'Lyd',
}

export default async function FodrePage() {
  const supabase = await createClient()

  const { data: items } = await supabase
    .from('corpus_items')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)
    .returns<CorpusItem[]>()

  return (
    <>
      <PageHeader
        title="Fodre Buttler"
        subtitle="Dit eget materiale. Grundlaget for smagsprofil og dedup."
      >
        <Badge variant="secondary" className="gap-1.5 font-normal">
          <Lock className="size-3" />
          Kun dig
        </Badge>
      </PageHeader>

      <div className="px-8 py-6">
        <FeedForm />

        <div className="mt-12">
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Fodret indtil nu
            {items && items.length > 0 && (
              <span className="tabular ml-2 rounded-full bg-secondary px-1.5 py-0.5 text-[10px]">
                {items.length}
              </span>
            )}
          </h3>

          {items && items.length > 0 ? (
            <ul className="divide-y rounded-lg border">
              {items.map((item) => (
                <li key={item.id} className="flex items-baseline gap-3 px-4 py-3">
                  <Badge variant="outline" className="shrink-0 font-normal">
                    {KIND_LABELS[item.kind]}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                  {item.is_proud && (
                    <span className="shrink-0 text-xs text-muted-foreground">stolt</span>
                  )}
                  {item.is_flop && (
                    <span className="shrink-0 text-xs text-muted-foreground">flop</span>
                  )}
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {format(new Date(item.created_at), 'd. MMM', { locale: da })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Ingenting endnu. Start med tre artikler du er stolt af — så har
              Buttler noget at kalibrere din stemme efter.
            </p>
          )}
        </div>
      </div>
    </>
  )
}
