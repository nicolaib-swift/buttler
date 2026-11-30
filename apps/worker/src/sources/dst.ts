const BASE = 'https://api.statbank.dk/v1'

export type DstTable = {
  id: string
  text: string
  unit: string
  updated: string
  firstPeriod: string
  latestPeriod: string
  active: boolean
  variables: string[]
}

let cache: DstTable[] | null = null

/** Hele tabelkataloget. ~2 MB, så det hentes én gang pr. proces. */
export async function allTables(): Promise<DstTable[]> {
  if (cache) return cache

  const res = await fetch(`${BASE}/tables?lang=da&format=JSON`)
  if (!res.ok) throw new Error(`DST /tables svarede ${res.status}`)

  cache = (await res.json()) as DstTable[]
  return cache
}

export async function tableInfo(id: string) {
  const res = await fetch(`${BASE}/tableinfo/${encodeURIComponent(id)}?lang=da&format=JSON`)
  if (!res.ok) throw new Error(`DST /tableinfo/${id} svarede ${res.status}`)
  return res.json()
}

export function byId(tables: DstTable[], id: string): DstTable | undefined {
  return tables.find((t) => t.id === id)
}

/**
 * Supplerende søgning. Kræver at ALLE termer matcher — ikke mindst én.
 *
 * Første version brugte "mindst én" og foreslog derfor "Husstande 1. januar"
 * som boligsalgsstatistik, fordi ordet "antal" optrådte i tabellen. Et enkelt
 * match på et generisk ord er støj, ikke et signal.
 */
export function findTables(
  tables: DstTable[],
  terms: string[],
  limit = 5
): DstTable[] {
  if (terms.length === 0) return []

  const patterns = terms.map(
    (t) => new RegExp(`(^|[^a-zæøå])${escapeRe(t.toLowerCase())}`, 'i')
  )

  return tables
    .filter((t) => t.active)
    .map((t) => {
      const haystack = `${t.text} ${t.variables.join(' ')}`.toLowerCase()
      if (!patterns.every((p) => p.test(haystack))) return null

      // Geografisk nedbrydning vægter op: målgruppen er jysk, og geografi er
      // en kernescore i pitch-kortet.
      const hasGeo = t.variables.some((v) => /område|kommune|region|landsdel/i.test(v))
      const score = (hasGeo ? 6 : 0) + (t.latestPeriod >= '2026' ? 3 : 0)

      return { table: t, score }
    })
    .filter((x): x is { table: DstTable; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.table)
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function geoLevels(t: DstTable): string[] {
  const levels: string[] = []
  const vars = t.variables.join(' ').toLowerCase()
  if (/område|kommune/.test(vars)) levels.push('kommune')
  if (/landsdel/.test(vars)) levels.push('landsdel')
  if (/region/.test(vars)) levels.push('region')
  return levels.length > 0 ? levels : ['land']
}
