'use client'

import { useState, useTransition } from 'react'
import {
  ChevronDown, ExternalLink, MapPin, Pin, Sigma,
  ThumbsDown, ThumbsUp, Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { setPitchStatus, submitFeedback } from '@/lib/actions/feedback'
import type { Pitch } from '@/lib/types'
import { ScoreBar } from '@/components/score-bar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const DOWN_TAGS = [
  'generisk',
  'lav journalistisk værdi',
  'for gammel',
  'ikke min beat',
  'god, men manglede tal',
  'har skrevet den før',
] as const

export function PitchCard({ pitch }: { pitch: Pitch }) {
  const [open, setOpen] = useState(false)
  const [voted, setVoted] = useState<'up' | 'down' | null>(null)
  const [showComment, setShowComment] = useState(false)
  const [comment, setComment] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [pending, startTransition] = useTransition()

  function vote(v: 'up' | 'down') {
    setVoted(v)
    if (v === 'down') {
      setShowComment(true)
      return
    }
    startTransition(async () => {
      const res = await submitFeedback({
        targetType: 'pitch', targetId: pitch.id, vote: 'up',
      })
      toast[res.ok ? 'success' : 'error'](
        res.ok ? 'Noteret. Buttler husker den.' : 'Kunne ikke gemme.'
      )
    })
  }

  function saveDownvote() {
    startTransition(async () => {
      const res = await submitFeedback({
        targetType: 'pitch', targetId: pitch.id, vote: 'down',
        comment, tags,
      })
      if (res.ok) {
        setShowComment(false)
        toast.success('Noteret. Den slags kommer færre af.')
      } else {
        toast.error('Kunne ikke gemme.')
      }
    })
  }

  function pin() {
    startTransition(async () => {
      const res = await setPitchStatus(pitch.id, 'pinned')
      toast[res.ok ? 'success' : 'error'](
        res.ok ? 'Pinnet. Buttler holder øje med udviklingen.' : 'Kunne ikke gemme.'
      )
    })
  }

  return (
    <article
      className={cn(
        'rounded-lg border bg-card transition-opacity',
        voted === 'down' && 'opacity-50'
      )}
    >
      <div className="flex gap-5 p-5">
        <div className="flex w-14 shrink-0 flex-col items-center">
          <span className="tabular font-serif text-3xl leading-none">
            {pitch.score_total}
          </span>
          <span className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            score
          </span>
          {/* Buttlers egen forudsigelse. Står her, så du kan se om den var
              for optimistisk, før du åbner kortet. */}
          <span
            className={cn(
              'tabular mt-2.5 text-xs',
              pitch.confidence > 50 ? 'text-foreground' : 'text-muted-foreground'
            )}
            title={`Buttler er ${pitch.confidence} % sikker på at du siger ja`}
          >
            {pitch.confidence} %
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            tror
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg leading-snug">{pitch.working_title}</h3>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Kerneværdi: </span>
            {pitch.core_value}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {pitch.geo_angle && (
              <Badge variant="secondary" className="gap-1 font-normal">
                <MapPin className="size-3" />
                {pitch.geo_angle}
              </Badge>
            )}
            {pitch.formats.map((f) => (
              <Badge key={f} variant="outline" className="font-normal">
                {f}
              </Badge>
            ))}
            {pitch.status === 'pinned' && (
              <Badge className="gap-1 font-normal">
                <Pin className="size-3" />
                Arbejder på den
              </Badge>
            )}
          </div>

          <div className="mt-4 flex items-center gap-1">
            <Button
              variant={voted === 'up' ? 'default' : 'outline'}
              size="sm"
              disabled={pending}
              onClick={() => vote('up')}
            >
              <ThumbsUp className="size-3.5" />
            </Button>
            <Button
              variant={voted === 'down' ? 'default' : 'outline'}
              size="sm"
              disabled={pending}
              onClick={() => vote('down')}
            >
              <ThumbsDown className="size-3.5" />
            </Button>
            <Button variant="outline" size="sm" disabled={pending} onClick={pin}>
              <Pin className="size-3.5" />
              Tag den
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto text-muted-foreground"
              onClick={() => setOpen(!open)}
            >
              {open ? 'Skjul' : 'Hele kortet'}
              <ChevronDown
                className={cn('size-3.5 transition-transform', open && 'rotate-180')}
              />
            </Button>
          </div>

          {showComment && (
            <div className="mt-3 space-y-2 rounded-md border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">
                Hvorfor ikke? Det er dét, der gør Buttler bedre.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DOWN_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setTags((prev) =>
                        prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
                      )
                    }
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs transition-colors',
                      tags.includes(t)
                        ? 'border-foreground bg-foreground text-background'
                        : 'hover:bg-background'
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Valgfri kommentar…"
                rows={2}
                className="bg-background text-sm"
              />
              <Button size="sm" disabled={pending} onClick={saveDownvote}>
                Gem
              </Button>
            </div>
          )}
        </div>
      </div>

      {open && (
        <>
          <Separator />
          <div className="space-y-5 p-5 pt-4 text-sm">
            <Field label="Hvorfor nu">{pitch.why_now}</Field>

            <div>
              <FieldLabel>Scoring</FieldLabel>
              <div className="mt-2">
                <ScoreBar scores={pitch.scores} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Privatøkonomi-port: {pitch.gate_score}/10
              </p>
            </div>

            {pitch.evidence.length > 0 && (
              <div>
                <FieldLabel>Datagrundlag</FieldLabel>
                <ul className="mt-2 space-y-2">
                  {pitch.evidence.map((e, i) => (
                    <li key={i} className="rounded-md border bg-secondary/30 p-3">
                      <div className="flex items-start gap-2">
                        <Sigma className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <p className="tabular font-mono text-xs">{e.udregning}</p>
                          <p className="mt-1 font-medium">{e.tal}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {e.kilde}
                            {e.url && (
                              <>
                                {' · '}
                                <a
                                  href={e.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-0.5 underline"
                                >
                                  rådata <ExternalLink className="size-3" />
                                </a>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {pitch.sources_sugg.length > 0 && (
              <div>
                <FieldLabel>Foreslåede kilder</FieldLabel>
                <ul className="mt-2 space-y-2">
                  {pitch.sources_sugg.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Users className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                      <div>
                        <p>
                          <span className="font-medium">{s.navn}</span>
                          {s.titel && (
                            <span className="text-muted-foreground">, {s.titel}</span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">{s.hvorfor}</p>
                        {s.tidligere_udtalelse && (
                          <p className="mt-0.5 border-l-2 pl-2 text-xs italic text-muted-foreground">
                            {s.tidligere_udtalelse}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {pitch.competition.length > 0 && (
              <div>
                <FieldLabel>Andre har den</FieldLabel>
                <ul className="mt-2 space-y-1 text-xs">
                  {pitch.competition.map((c, i) => (
                    <li key={i} className="text-muted-foreground">
                      {c.medie}
                      {c.dato && ` · ${c.dato}`}
                      {c.url && (
                        <>
                          {' · '}
                          <a href={c.url} target="_blank" rel="noreferrer" className="underline">
                            link
                          </a>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {pitch.twists.length > 0 && (
              <div>
                <FieldLabel>Sådan gør du den til din</FieldLabel>
                <ul className="mt-2 space-y-2">
                  {pitch.twists.map((t, i) => (
                    <li key={i}>
                      <Badge variant="secondary" className="mr-2 font-normal">
                        {t.type}
                      </Badge>
                      <span className="text-muted-foreground">{t.forslag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {pitch.risks && (
              <Field label="Risici og forbehold">{pitch.risks}</Field>
            )}
          </div>
        </>
      )}
    </article>
  )
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </span>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <p className="mt-1 leading-relaxed">{children}</p>
    </div>
  )
}
