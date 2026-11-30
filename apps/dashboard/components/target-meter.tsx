import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Ét segment pr. kort, udfyldt når Champ har markeret det brugbart.
 *
 * Diskret og n=5, så segmenter slår en kontinuert bar. Monokrom: identitet
 * bæres af udfyldning, ikke af farve. "Mål nået" får ikon og tekst, så
 * status aldrig står på farve alene.
 */
export function TargetMeter({
  useful,
  total,
  target,
}: {
  useful: number
  total: number
  target: number
}) {
  const met = useful >= target

  return (
    <div className="space-y-2">
      <div className="flex items-baseline gap-1.5">
        <span className="tabular font-serif text-3xl leading-none">{useful}</span>
        <span className="text-sm text-muted-foreground">af {total}</span>
      </div>

      {/* 2px mellemrum mellem segmenter, 4px afrundede ender. */}
      <div className="flex gap-0.5" role="img" aria-label={`${useful} af ${total} kort brugbare`}>
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-[4px]',
              i < useful ? 'bg-foreground' : 'bg-secondary'
            )}
          />
        ))}
      </div>

      <p
        className={cn(
          'flex items-center gap-1 text-xs',
          met ? 'text-emerald-600 dark:text-emerald-500' : 'text-muted-foreground'
        )}
      >
        {met && <Check className="size-3 shrink-0" />}
        {met ? 'Mål nået' : `Mål: ${target} af ${total}`}
      </p>
    </div>
  )
}
