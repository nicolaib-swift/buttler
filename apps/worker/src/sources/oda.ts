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

/**
 * Mønstre der gør et ministerområde relevant for en privatøkonomi-beat.
 *
 * Regex og ikke substring: første version brugte `includes('land')` og
 * foreslog derfor Landbrugsministeriet og Ministeriet for Grønland.
 */
const RELEVANT = [
  /skatte/,
  /vækst/,
  /finans/,
  /\bøkonomi/,
  /bolig/,
  /erhverv/,
  /^by-/, // "By-, Land- og Transportministeriet" — planlov og boligbyggeri
]

export function looksRelevant(navn: string): boolean {
  const n = navn.toLowerCase()
  return RELEVANT.some((r) => r.test(n))
}

/**
 * Listen indeholder både nuværende og nedlagte ministerier. Vi foreslår kun
 * dem, der er opdateret inden for et år — ellers drukner de aktuelle i
 * historik. Heuristik, ikke sandhed: derfor godkender Champ til sidst.
 */
export function recentlyUpdated(a: Aktor, months = 12): boolean {
  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - months)
  return new Date(a.opdateringsdato) >= cutoff
}
