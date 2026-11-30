/**
 * Indikatorkataloget fra BUTTLER_SPEC.md §2.2.
 *
 * Bevidst beskrevet med søgetermer frem for tabel-ID'er: ID'er kan ikke
 * verificeres udefra, og et forkert gæt bliver en stille fejl. Discovery-runnet
 * oversætter termerne til faktiske tabeller, som Champ godkender.
 */
export type Indicator = {
  indicator: string
  theme: 'bolig' | 'renter' | 'priser' | 'indkomst' | 'skat' | 'forbrug' | 'makro'
  terms: string[]
}

export const INDICATORS: Indicator[] = [
  // A. Boligmarked
  { indicator: 'boligpris_m2', theme: 'bolig', terms: ['ejendomssalg', 'kvadratmeter'] },
  { indicator: 'boligsalg_antal', theme: 'bolig', terms: ['ejendomssalg', 'antal'] },
  { indicator: 'tvangsauktioner', theme: 'bolig', terms: ['tvangsauktion'] },
  { indicator: 'nybyggeri', theme: 'bolig', terms: ['byggeri', 'boliger', 'fuldført'] },
  { indicator: 'husleje', theme: 'bolig', terms: ['husleje'] },
  { indicator: 'boligbestand', theme: 'bolig', terms: ['boligbestand'] },

  // B. Renter, realkredit og gæld
  { indicator: 'husholdningsgaeld', theme: 'renter', terms: ['husholdninger', 'gæld'] },
  { indicator: 'udlaansrenter', theme: 'renter', terms: ['rente', 'udlån'] },
  { indicator: 'realkredit', theme: 'renter', terms: ['realkredit'] },

  // C. Priser og inflation
  { indicator: 'forbrugerprisindeks', theme: 'priser', terms: ['forbrugerprisindeks'] },
  { indicator: 'nettoprisindeks', theme: 'priser', terms: ['nettoprisindeks'] },
  { indicator: 'energipriser', theme: 'priser', terms: ['energi', 'pris'] },
  { indicator: 'forbrugertillid', theme: 'priser', terms: ['forbrugerforventning'] },

  // D. Indkomst, løn og formue
  { indicator: 'loenindeks', theme: 'indkomst', terms: ['lønindeks'] },
  { indicator: 'disponibel_indkomst', theme: 'indkomst', terms: ['disponibel', 'indkomst'] },
  { indicator: 'husstandsindkomst', theme: 'indkomst', terms: ['husstande', 'indkomst'] },
  { indicator: 'formue', theme: 'indkomst', terms: ['formue'] },
  { indicator: 'indkomstulighed', theme: 'indkomst', terms: ['ulighed', 'gini'] },
  { indicator: 'pensionsformue', theme: 'indkomst', terms: ['pension', 'formue'] },

  // E. Skat
  { indicator: 'ejendomsvurdering', theme: 'skat', terms: ['ejendomsvurdering'] },
  { indicator: 'grundskyld', theme: 'skat', terms: ['grundskyld'] },
  { indicator: 'kommuneskat', theme: 'skat', terms: ['kommunale', 'skatteprocent'] },
  { indicator: 'skattetryk', theme: 'skat', terms: ['skattetryk'] },

  // F. Forbrug
  { indicator: 'husholdningsforbrug', theme: 'forbrug', terms: ['forbrug', 'husholdninger'] },
  { indicator: 'detailomsaetning', theme: 'forbrug', terms: ['detailomsætning'] },
  { indicator: 'bilbestand', theme: 'forbrug', terms: ['bil', 'bestand'] },

  // G. Makro
  { indicator: 'bnp', theme: 'makro', terms: ['bruttonationalprodukt'] },
  { indicator: 'ledighed', theme: 'makro', terms: ['ledighed'] },
  { indicator: 'beskaeftigelse', theme: 'makro', terms: ['beskæftigelse'] },
]
