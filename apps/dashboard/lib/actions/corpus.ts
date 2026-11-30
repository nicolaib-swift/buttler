'use server'

import { revalidatePath } from 'next/cache'
import { requireOwner } from '@/lib/supabase/server'
import type { CorpusKind } from '@/lib/types'

export async function addCorpusItem(input: {
  kind: CorpusKind
  title: string
  body?: string
  url?: string
  storagePath?: string
  publishedAt?: string
  isProud?: boolean
  isFlop?: boolean
  tags?: string[]
}) {
  const { supabase, user } = await requireOwner()

  if (!input.title.trim()) {
    return { ok: false as const, error: 'Titel mangler.' }
  }

  const { error } = await supabase.from('corpus_items').insert({
    owner_id: user.id,
    kind: input.kind,
    title: input.title.trim(),
    body: input.body?.trim() || null,
    url: input.url?.trim() || null,
    storage_path: input.storagePath || null,
    published_at: input.publishedAt || null,
    is_proud: input.isProud ?? false,
    is_flop: input.isFlop ?? false,
    tags: input.tags ?? [],
    // embedding sættes af workeren — den har API-nøglen til Voyage.
  })

  if (error) return { ok: false as const, error: error.message }

  revalidatePath('/fodre')
  return { ok: true as const }
}

export async function deleteCorpusItem(id: string) {
  const { supabase } = await requireOwner()
  const { error } = await supabase.from('corpus_items').delete().eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  revalidatePath('/fodre')
  return { ok: true as const }
}
