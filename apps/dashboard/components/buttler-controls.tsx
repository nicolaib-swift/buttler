'use client'

import { useState, useTransition } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { da } from 'date-fns/locale'
import {
  ExternalLink, Pause, Play, Send, Square, Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { askButtler, interrupt, runNow, setPaused, steer } from '@/lib/actions/buttler'
import type { ButtlerStatus } from '@/lib/buttler-status'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export function ButtlerControls({
  status,
  consoleUrls,
}: {
  status: ButtlerStatus
  /** Bygges serverside, så workspace-ID'et ikke skal i browserbundlet. */
  consoleUrls: Record<string, string>
}) {
  const [pending, startTransition] = useTransition()
  const [task, setTask] = useState('')

  if (!status.configured) {
    return (
      <section className="rounded-lg border border-dashed p-5">
        <p className="font-serif text-lg">Buttler er ikke koblet til endnu</p>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Opret agent, environment, memory store, vault og deployment i Claude
          Console. Udfyld derefter <code className="font-mono text-xs">ANTHROPIC_API_KEY</code>,{' '}
          <code className="font-mono text-xs">BUTTLER_AGENT_ID</code>,{' '}
          <code className="font-mono text-xs">BUTTLER_ENVIRONMENT_ID</code> og{' '}
          <code className="font-mono text-xs">BUTTLER_DEPLOYMENT_ID</code> i{' '}
          <code className="font-mono text-xs">.env.local</code>.
        </p>
        <Button variant="outline" size="sm" className="mt-4" asChild>
          <a href="https://platform.claude.com" target="_blank" rel="noreferrer">
            Åbn Console <ExternalLink className="size-3.5" />
          </a>
        </Button>
      </section>
    )
  }

  const paused = status.deployment?.paused ?? false
  const next = status.deployment?.nextRuns?.[0]

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    startTransition(async () => {
      const res = await fn()
      if (res.ok) toast.success(success)
      else toast.error(res.error ?? 'Noget gik galt.')
    })
  }

  return (
    <section className="rounded-lg border">
      <div className="flex flex-wrap items-center gap-3 p-5">
        <Badge variant={paused ? 'outline' : 'secondary'} className="font-normal">
          {paused ? 'På pause' : 'Aktiv'}
        </Badge>

        <span className="text-xs text-muted-foreground">
          {paused
            ? 'Ingen planlagte kørsler'
            : next
              ? `Næste kørsel ${formatDistanceToNow(new Date(next), {
                  locale: da,
                  addSuffix: true,
                })}`
              : 'Ingen tidsplan fundet'}
        </span>

        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => act(runNow, 'Kørsel startet. Følg den i Console.')}
          >
            <Play className="size-3.5" />
            Kør nu
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              act(
                () => setPaused(!paused),
                paused ? 'Buttler er i gang igen.' : 'Buttler er sat på pause.'
              )
            }
          >
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            {paused ? 'Genoptag' : 'Pause'}
          </Button>
        </div>
      </div>

      {status.error && (
        <>
          <Separator />
          <p className="px-5 py-3 font-mono text-xs text-destructive">{status.error}</p>
        </>
      )}

      <Separator />

      <div className="p-5">
        <label htmlFor="ask" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Spørg Buttler
        </label>
        <Textarea
          id="ask"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          rows={2}
          className="mt-2"
          placeholder="Find mig fem kilder til en historie om grundskyld i Herning…"
        />
        <div className="mt-2 flex items-center gap-3">
          <Button
            size="sm"
            disabled={pending || task.trim().length < 10}
            onClick={() =>
              act(async () => {
                const res = await askButtler(task)
                if (res.ok) setTask('')
                return res
              }, 'Buttler er sat i gang. Følg den nedenfor.')
            }
          >
            <Sparkles className="size-3.5" />
            Sæt i gang
          </Button>
          <span className="text-xs text-muted-foreground">
            Samme agent som morgenkørslen, loft $1 pr. opgave
          </span>
        </div>
      </div>

      {status.live.length > 0 && (
        <>
          <Separator />
          <div className="p-5">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Kører lige nu
            </p>
            <ul className="space-y-2">
              {status.live.map((s) => (
                <LiveRow
                  key={s.id}
                  session={s}
                  consoleUrl={consoleUrls[s.id]}
                  pending={pending}
                  onSteer={(msg) =>
                    act(() => steer(s.id, msg), 'Beskeden er sendt ind i kørslen.')
                  }
                  onInterrupt={() =>
                    act(() => interrupt(s.id), 'Afbrydelse sendt. Den stopper ved næste sikre punkt.')
                  }
                />
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  )
}

function LiveRow({
  session,
  consoleUrl,
  pending,
  onSteer,
  onInterrupt,
}: {
  session: ButtlerStatus['live'][number]
  consoleUrl?: string
  pending: boolean
  onSteer: (message: string) => void
  onInterrupt: () => void
}) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')

  return (
    <li className="rounded-md border bg-secondary/30 p-3">
      <div className="flex items-center gap-3">
        <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-foreground" />
        <span className="min-w-0 flex-1 truncate text-sm">
          {session.title ?? 'Uden titel'}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatDistanceToNow(new Date(session.createdAt), { locale: da })}
        </span>

        {consoleUrl && (
          <Button variant="ghost" size="sm" asChild>
            <a href={consoleUrl} target="_blank" rel="noreferrer">
              Spor <ExternalLink className="size-3" />
            </a>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={cn(open && 'bg-secondary')}
          onClick={() => setOpen(!open)}
        >
          <Send className="size-3" />
          Styr
        </Button>
        <Button variant="ghost" size="sm" disabled={pending} onClick={onInterrupt}>
          <Square className="size-3" />
          Afbryd
        </Button>
      </div>

      {open && (
        <div className="mt-3 flex gap-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            className="bg-background text-sm"
            placeholder="Drop den vinkel — kig på Herning i stedet."
          />
          <Button
            size="sm"
            disabled={pending || !message.trim()}
            onClick={() => {
              onSteer(message)
              setMessage('')
              setOpen(false)
            }}
          >
            Send
          </Button>
        </div>
      )}
    </li>
  )
}
