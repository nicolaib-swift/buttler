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

/**
 * Buttler kender ikke tabel-ID'er udefra — de ændrer sig, og gæt bliver stille
 * fejl. Den matcher i stedet mod kataloget og lader Champ godkende resultatet.
 */
export function findTables(
  tables: DstTable[],
  terms: string[],
  limit = 5
): DstTable[] {
  const needles = terms.map((t) => t.toLowerCase())

  return tables
    .filter((t) => t.active)
    .map((t) => {
      const haystack = `${t.text} ${t.variables.join(' ')}`.toLowerCase()
      const matched = needles.filter((n) => haystack.includes(n))

      if (matched.length === 0) return null

      // Nyere data og flere termramte vægter op. Geografisk nedbrydning vægter
      // også op, fordi målgruppen er jysk og geografi er en kernescore.
      const hasGeo = t.variables.some((v) => /område|kommune|region|landsdel/i.test(v))
      const score =
        matched.length * 10 +
        (hasGeo ? 6 : 0) +
        (t.latestPeriod >= '2026' ? 3 : 0)

      return { table: t, score }
    })
    .filter((x): x is { table: DstTable; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.table)
}

export function geoLevels(t: DstTable): string[] {
  const levels: string[] = []
  const vars = t.variables.join(' ').toLowerCase()
  if (/område|kommune/.test(vars)) levels.push('kommune')
  if (/landsdel/.test(vars)) levels.push('landsdel')
  if (/region/.test(vars)) levels.push('region')
  return levels.length > 0 ? levels : ['land']
}
