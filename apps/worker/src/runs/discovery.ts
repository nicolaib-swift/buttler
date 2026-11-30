import { db } from '../db.js'
import { INDICATORS } from '../indicators.js'
import { withRun } from '../run.js'
import { allTables, findTables, geoLevels } from '../sources/dst.js'
import { looksRelevant, ministerområder } from '../sources/oda.js'

/**
 * Discovery oversætter indikatorkataloget til faktiske kilder og serier.
 *
 * Intet bliver aktivt af sig selv: DST-serier lander med approved_at = null,
 * og ministerområder lander med enabled = false. Buttler foreslår, Champ
 * godkender. Ved næste regeringsrokade kører vi discovery igen i stedet for
 * at rette i kode.
 */
export function discovery() {
  return withRun('discovery', async ({ owner }) => {
    const notes: string[] = []

    // --- Folketinget: ét kilde-objekt pr. relevant ministerområde ---------
    const dstSource = await upsertSource(owner, 'dst', 'Danmarks Statistik')
    const areas = await ministerområder()
    const relevant = areas.filter((a) => looksRelevant(a.navn))

    for (const area of relevant) {
      await db.from('sources').upsert(
        {
          owner_id: owner,
          kind: 'folketinget',
          label: area.navn,
          enabled: false,
          config: {
            aktor_id: area.id,
            opdateringsdato: area.opdateringsdato,
          },
        },
        { onConflict: 'owner_id,kind,label', ignoreDuplicates: true }
      )
    }

    notes.push(`${relevant.length} ministerområder foreslået`)

    // --- Danmarks Statistik: find tabeller pr. indikator ------------------
    const tables = await allTables()
    let proposed = 0
    let unmatched: string[] = []

    for (const ind of INDICATORS) {
      const matches = findTables(tables, ind.terms, 4)

      if (matches.length === 0) {
        unmatched.push(ind.indicator)
        continue
      }

      for (const table of matches) {
        const { error } = await db.from('series').upsert(
          {
            owner_id: owner,
            source_id: dstSource,
            indicator: ind.indicator,
            theme: ind.theme,
            external_id: table.id,
            query: { variables: table.variables },
            geo_levels: geoLevels(table),
            unit: table.unit,
            notes: `${table.text} · ${table.firstPeriod}–${table.latestPeriod}`,
          },
          { onConflict: 'source_id,indicator,external_id', ignoreDuplicates: true }
        )

        if (!error) proposed++
      }
    }

    notes.push(`${proposed} DST-serier foreslået af ${tables.length} tabeller`)
    if (unmatched.length > 0) {
      notes.push(`uden match: ${unmatched.join(', ')}`)
    }

    return {
      summary: notes.join(' · '),
      result: { ministries: relevant.length, series: proposed, unmatched },
    }
  })
}

async function upsertSource(
  owner: string,
  kind: string,
  label: string
): Promise<string> {
  const { data: existing } = await db
    .from('sources')
    .select('id')
    .eq('owner_id', owner)
    .eq('kind', kind)
    .eq('label', label)
    .maybeSingle()

  if (existing) return existing.id

  const { data, error } = await db
    .from('sources')
    .insert({ owner_id: owner, kind, label, enabled: true })
    .select('id')
    .single()

  if (error) throw error
  return data.id
}
