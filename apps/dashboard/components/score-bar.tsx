import { SCORE_LABELS, SCORE_MAX, type Scores } from '@/lib/types'
import { cn } from '@/lib/utils'

export function ScoreBar({ scores }: { scores: Scores }) {
  const keys = Object.keys(SCORE_LABELS) as (keyof Scores)[]

  return (
    <div className="space-y-1.5">
      {keys.map((key) => {
        const value = scores[key] ?? 0
        const max = SCORE_MAX[key]
        const pct = max > 0 ? (value / max) * 100 : 0

        return (
          <div key={key} className="flex items-center gap-3 text-xs">
            <span className="w-28 shrink-0 text-muted-foreground">
              {SCORE_LABELS[key]}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  pct >= 70 ? 'bg-foreground' : 'bg-muted-foreground/50'
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="tabular w-10 shrink-0 text-right text-muted-foreground">
              {value}/{max}
            </span>
          </div>
        )
      })}
    </div>
  )
}
