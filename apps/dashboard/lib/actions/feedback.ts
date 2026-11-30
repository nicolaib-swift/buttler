'use server'

import { revalidatePath } from 'next/cache'
import { requireOwner } from '@/lib/supabase/server'

export type FeedbackTarget = 'pitch' | 'signal' | 'source' | 'contact' | 'draft'

export async function submitFeedback(input: {
  targetType: FeedbackTarget
  targetId: string
  vote: 'up' | 'down'
  comment?: string
  tags?: string[]
}) {
  const { supabase, user } = await requireOwner()

  const { error } = await supabase.from('feedback').insert({
    owner_id: user.id,
    target_type: input.targetType,
    target_id: input.targetId,
    vote: input.vote,
    comment: input.comment?.trim() || null,
    tags: input.tags ?? [],
  })

  if (error) return { ok: false as const, error: error.message }

  revalidatePath('/overblik')
  return { ok: true as const }
}

export async function setPitchStatus(
  pitchId: string,
  status: 'pinned' | 'used' | 'killed' | 'served'
) {
  const { supabase } = await requireOwner()

  const { error } = await supabase
    .from('pitches')
    .update({ status })
    .eq('id', pitchId)

  if (error) return { ok: false as const, error: error.message }

  revalidatePath('/overblik')
  return { ok: true as const }
}
