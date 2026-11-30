import { db } from '../db.js'
import { INDICATORS } from '../indicators.js'
import { withRun } from '../run.js'
import { allTables, byId, findTables, geoLevels, type DstTable } from '../sources/dst.js'
import { looksRelevant, ministerområder, recentlyUpdated } from '../sources/oda.js'

/**
 * Discovery oversætter indikatorkataloget til faktiske kilder og serier.
 *
 * Idempotent: ugodkendte forslag ryddes før nye lægges ind, så gentagne
 * kørsler ikke hober duplikater op — og så en rettelse i kataloget faktisk
 * slår igennem. Godkendte rækker røres aldrig.
 *
 * Intet bliver aktivt af sig selv: serier lander med approved_at = null,
 * ministerområder med enabled = false. Buttler foreslår, Champ godkender.
 */
export function discovery() {
  return withRun('discovery', async ({ owner }) => {
    const notes: string[] = []
    const missing: string[] = []

    // ─── Oprydning: kun ugodkendte forslag ────────────────────────────────
    await db.from('series').delete().eq('owner_id', owner).is('approved_at', null)
    await db
      .from('sources')
      .delete()
      .eq('owner_id', owner)
      .eq('kind', 'folketinget')
      .eq('enabled', false)

    // ─── Folketinget: ét kilde-objekt pr. relevant ministerområde ─────────
    const areas = await ministerområder()
    const relevant = areas.filter((a) => looksRelevant(a.navn) && recentlyUpdated(a))

    for (const area of relevant) {
      await db.from('sources').upsert(
        {
          owner_id: owner,
          kind: 'folketinget',
          label: area.navn,
          enabled: false,
          config: { aktor_id: area.id, opdateringsdato: area.opdateringsdato },
        },
        { onConflict: 'owner_id,kind,label', ignoreDuplicates: true }
      )
    }

    notes.push(`${relevant.length} ministerområder`)

    // ─── Danmarks Statistik ───────────────────────────────────────────────
    const dstSource = await upsertSource(owner, 'dst', 'Danmarks Statistik')
    const tables = await allTables()
    let proposed = 0

    for (const ind of INDICATORS) {
      const resolved: DstTable[] = []

      for (const seed of ind.seeds) {
        const table = byId(tables, seed)
        if (table?.active) resolved.push(table)
        // Et dødt seed er et signal, ikke en ikke-hændelse: tabellen er
        // omdøbt eller nedlagt, og kataloget skal rettes.
        else missing.push(`${ind.indicator}:${seed}`)
      }

      if (ind.terms) {
        for (const extra of findTables(tables, ind.terms, 3)) {
          if (!resolved.some((t) => t.id === extra.id)) resolved.push(extra)
        }
      }

      for (const table of resolved) {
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

    notes.push(`${proposed} serier af ${tables.length} tabeller`)
    if (missing.length > 0) notes.push(`DØDE ID'ER: ${missing.join(', ')}`)

    return {
      summary: notes.join(' · '),
      result: { ministries: relevant.length, series: proposed, missing },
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
