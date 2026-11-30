import { db, ownerId } from '../db.js'

/** Printer hvad discovery har foreslået, så forslagene kan vurderes med øjne. */
export async function report() {
  const owner = await ownerId()

  const { data: sources } = await db
    .from('sources')
    .select('kind,label,enabled,config')
    .eq('owner_id', owner)
    .order('kind')

  const { data: series } = await db
    .from('series')
    .select('indicator,theme,external_id,geo_levels,unit,notes,approved_at')
    .eq('owner_id', owner)
    .order('theme')
    .order('indicator')

  console.log('\n═══ MINISTEROMRÅDER ═══\n')
  for (const s of sources ?? []) {
    if (s.kind !== 'folketinget') continue
    const cfg = s.config as { aktor_id?: number; opdateringsdato?: string }
    console.log(
      `  ${s.enabled ? '✓' : '·'} ${String(cfg.aktor_id).padStart(6)}  ` +
        `${s.label.padEnd(52)} ${cfg.opdateringsdato?.slice(0, 10) ?? ''}`
    )
  }

  console.log('\n═══ DST-SERIER ═══')
  let theme = ''
  for (const s of series ?? []) {
    if (s.theme !== theme) {
      theme = s.theme
      console.log(`\n  ── ${theme} ──`)
    }
    console.log(
      `  ${s.approved_at ? '✓' : '·'} ${s.external_id.padEnd(12)} ` +
        `${s.indicator.padEnd(22)} [${s.geo_levels.join(',')}]\n` +
        `      ${s.notes ?? ''}`
    )
  }

  console.log(
    `\n  ${series?.length ?? 0} serier · ` +
      `${series?.filter((s) => s.approved_at).length ?? 0} godkendt\n`
  )

  return { sources: sources?.length ?? 0, series: series?.length ?? 0 }
}
