/**
 * Indikatorkataloget fra BUTTLER_SPEC.md §2.2.
 *
 * `seeds` er tabel-ID'er verificeret mod DST's live-katalog 2026-11-30. De er
 * ikke hentet fra hukommelsen — den første version af denne fil brugte fuzzy
 * nøgleordssøgning og foreslog "Husstande 1. januar" som boligsalgsstatistik.
 *
 * Discovery slår hvert seed op i kataloget. Findes et ID ikke længere, bliver
 * det rapporteret som en fejl i stedet for stiltiende at forsvinde.
 *
 * `terms` bruges kun som supplement, og kræver at ALLE termer matcher.
 */
export type Theme =
  | 'bolig' | 'renter' | 'priser' | 'indkomst' | 'skat' | 'forbrug' | 'makro'

export type Indicator = {
  indicator: string
  theme: Theme
  seeds: string[]
  terms?: string[]
}

export const INDICATORS: Indicator[] = [
  // ─── A. Boligmarked ──────────────────────────────────────────────────────
  { indicator: 'boligpris_indeks', theme: 'bolig', seeds: ['EJ56', 'EJ5', 'EJ67'] },
  { indicator: 'boligsalg', theme: 'bolig', seeds: ['EJEN77', 'EJ121'] },
  { indicator: 'tvangsauktioner', theme: 'bolig', seeds: ['TVANG1', 'TVANG2', 'TVANG3'] },
  { indicator: 'nybyggeri', theme: 'bolig', seeds: ['BYGV22', 'BYGV33', 'BYGV90'] },
  { indicator: 'husleje', theme: 'bolig', seeds: ['LABY32', 'HUS1'] },
  { indicator: 'boligbyrde', theme: 'bolig', seeds: ['SILC1B', 'SILC4B'] },
  // Formue i fast ejendom OG gældskomponenter, pr. kommune. Kernebeat.
  { indicator: 'boligformue_gaeld', theme: 'bolig', seeds: ['EJERFOF1', 'EJERFOF2'] },

  // ─── B. Renter, realkredit og gæld ──────────────────────────────────────
  // Nationalbankens tal ligger spejlet i DST under DN*. Deres eget API er
  // ikke offentligt tilgængeligt, så dette er vejen ind.
  { indicator: 'rentesatser', theme: 'renter', seeds: ['DNRENTM', 'DNRENTD', 'MPK3'] },
  { indicator: 'realkreditudlaan', theme: 'renter', seeds: ['DNRUURI', 'DNRNURI', 'DNRIURQ'] },
  { indicator: 'realkreditobligationer', theme: 'renter', seeds: ['DNVPDKR2'] },
  { indicator: 'statsgaeld', theme: 'renter', seeds: ['DNSOSB'] },

  // ─── C. Priser og inflation ─────────────────────────────────────────────
  { indicator: 'forbrugerprisindeks', theme: 'priser', seeds: ['PRIS01', 'PRIS8', 'PRIS9'] },
  // Inflation opdelt på husstandstype — ikke gennemsnitsdanskeren.
  { indicator: 'inflation_husstandstype', theme: 'priser', seeds: ['PRIS03'] },
  { indicator: 'hicp', theme: 'priser', seeds: ['PRIS07'] },
  { indicator: 'nettoprisindeks', theme: 'priser', seeds: ['PRIS04'] },
  { indicator: 'forbrugerforventning', theme: 'priser', seeds: ['FORV1'] },
  { indicator: 'erhvervstillid', theme: 'priser', seeds: ['ETILLID'] },

  // ─── D. Indkomst, løn og formue ─────────────────────────────────────────
  { indicator: 'disponibel_indkomst', theme: 'indkomst', seeds: ['INDKP106', 'IFOR32', 'INDKF132'] },
  { indicator: 'indkomstfordeling', theme: 'indkomst', seeds: ['IFOR41'] },
  // Decilgrænser pr. kommune: "hvad skal du tjene for at være i top 10 i Herning".
  { indicator: 'indkomstdeciler', theme: 'indkomst', seeds: ['IFOR22', 'IFOR25'] },
  { indicator: 'nettoformue', theme: 'indkomst', seeds: ['FORMUE12', 'LABY11', 'LABY12', 'LABY14'] },
  { indicator: 'loenindeks', theme: 'indkomst', seeds: ['SBLON2', 'SBLON10'] },
  { indicator: 'pensionsformue', theme: 'indkomst', seeds: ['PENFOR11', 'PENFOR12'] },

  // ─── E. Skat ────────────────────────────────────────────────────────────
  { indicator: 'grundskyld', theme: 'skat', seeds: ['EJDSK3'] },
  { indicator: 'skattetryk', theme: 'skat', seeds: ['SKTRYK'] },

  // ─── F. Forbrug ─────────────────────────────────────────────────────────
  { indicator: 'husholdningsforbrug', theme: 'forbrug', seeds: ['NKHC021', 'NAN3', 'NKN3'] },
  { indicator: 'detailomsaetning', theme: 'forbrug', seeds: ['DETA212A'] },
  { indicator: 'bilbestand', theme: 'forbrug', seeds: ['BIL710', 'BIL82'] },

  // ─── G. Makro ───────────────────────────────────────────────────────────
  { indicator: 'bnp', theme: 'makro', seeds: ['NKN1', 'NAN1'] },
  { indicator: 'ledighed', theme: 'makro', seeds: ['AULK02', 'AKU510K'] },
  { indicator: 'beskaeftigelse', theme: 'makro', seeds: ['AKU221K'] },
]

/**
 * Indikatorer DST ikke dækker. Står her, så de ikke bliver glemt — og så
 * ingen tror at discovery har fejlet, når de mangler.
 */
export const NOT_IN_DST = [
  'ejendomsvurdering — Vurderingsstyrelsen, ikke DST',
  'afdragsfrihed og bidragssatser — Finans Danmark',
  'elpriser og fjernvarme — Energistyrelsen / Forsyningstilsynet',
  'liggetider og udbudsmængde — Finans Danmark / Boligsiden',
  'kommunale grundskyldspromiller — Indenrigsministeriets kommunale nøgletal',
] as const
