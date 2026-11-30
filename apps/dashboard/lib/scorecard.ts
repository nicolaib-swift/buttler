import { DAILY_TARGET } from '@/lib/types'

type PitchRow = { id: string; confidence: number; created_at: string }
type VoteRow = { target_id: string; vote: 'up' | 'down' }

export type Scorecard = {
  today: { useful: number; total: number; rated: number }
  /** Gennemsnitligt antal brugbare kort pr. dag, og udviklingen. */
  average: { last14: number | null; prev14: number | null; days: number }
  /**
   * Kalibrering: Buttler regner et kort som en forventet ja, når confidence
   * er over 50. Afstanden til de faktiske ja'er er det, den skal lære af.
   */
  calibration: { predicted: number; actual: number; rated: number } | null
}

const day = (iso: string) => iso.slice(0, 10)

export function buildScorecard(
  pitches: PitchRow[],
  votes: VoteRow[],
  today: string
): Scorecard {
  const voteFor = new Map(votes.map((v) => [v.target_id, v.vote]))

  const byDay = new Map<string, PitchRow[]>()
  for (const p of pitches) {
    const d = day(p.created_at)
    byDay.set(d, [...(byDay.get(d) ?? []), p])
  }

  const usefulIn = (rows: PitchRow[]) =>
    rows.filter((p) => voteFor.get(p.id) === 'up').length
  const ratedIn = (rows: PitchRow[]) => rows.filter((p) => voteFor.has(p.id)).length

  const todayRows = byDay.get(today) ?? []

  // Kun dage hvor mindst ét kort er vurderet tæller med i snittet. Ellers
  // ville uvurderede dage trække gennemsnittet mod nul og se ud som et fald.
  const cutoff = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10)

  const windowAvg = (from: string, to: string) => {
    const days = [...byDay.entries()].filter(
      ([d, rows]) => d > from && d <= to && ratedIn(rows) > 0
    )
    if (days.length === 0) return null
    const sum = days.reduce((acc, [, rows]) => acc + usefulIn(rows), 0)
    return sum / days.length
  }

  const ratedDays = [...byDay.entries()].filter(
    ([d, rows]) => d > cutoff(14) && ratedIn(rows) > 0
  ).length

  const rated = pitches.filter((p) => voteFor.has(p.id))

  return {
    today: {
      useful: usefulIn(todayRows),
      total: Math.max(todayRows.length, DAILY_TARGET.cards),
      rated: ratedIn(todayRows),
    },
    average: {
      last14: windowAvg(cutoff(14), cutoff(0)),
      prev14: windowAvg(cutoff(28), cutoff(14)),
      days: ratedDays,
    },
    calibration:
      rated.length > 0
        ? {
            predicted: rated.filter((p) => p.confidence > 50).length,
            actual: rated.filter((p) => voteFor.get(p.id) === 'up').length,
            rated: rated.length,
          }
        : null,
  }
}
