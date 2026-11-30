const BASE = 'https://oda.ft.dk/api'

type OdataList<T> = { value: T[] }

export type Aktor = { id: number; navn: string; opdateringsdato: string }
export type Typenavn = { id: number; type: string }

async function odata<T>(path: string, params: Record<string, string> = {}): Promise<T[]> {
  const url = new URL(`${BASE}/${path}`)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }

  const res = await fetch(url, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`oda.ft.dk ${path} svarede ${res.status}`)

  const body = (await res.json()) as OdataList<T>
  return body.value
}

/**
 * Ministerområder. Hardkodes aldrig: ressort og navne skifter ved hver rokade,
 * og listen indeholder både nuværende og historiske ministerier med samme navn
 * og forskellige ID'er. Derfor skal Champ godkende udvalget.
 */
export function ministerområder(top = 60) {
  return odata<Aktor>('Aktør', {
    $filter: 'typeid eq 1',
    $select: 'id,navn,opdateringsdato',
    $orderby: 'opdateringsdato desc',
    $top: String(top),
  })
}

export function sagstyper() {
  return odata<Typenavn>('Sagstype', { $select: 'id,type' })
}

export function dokumenttyper() {
  return odata<Typenavn>('Dokumenttype', { $select: 'id,type' })
}

/** Nøgleord der gør et ministerområde relevant for en privatøkonomi-beat. */
const RELEVANT = [
  'skatte', 'vækst', 'finans', 'økonomi', 'bolig', 'by-', 'land',
  'erhverv', 'beskæftigelse', 'indenrigs', 'digitalisering',
]

export function looksRelevant(navn: string): boolean {
  const n = navn.toLowerCase()
  return RELEVANT.some((r) => n.includes(r))
}
