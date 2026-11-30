// Manuelle DB-typer indtil `supabase gen types` køres.

export type SourceKind =
  | 'dst' | 'nationalbanken' | 'folketinget' | 'hoeringsportal'
  | 'retsinformation' | 'ecb' | 'eurostat' | 'rss' | 'newsletter' | 'web'

export type PitchStatus =
  | 'candidate' | 'served' | 'pinned' | 'used' | 'warm' | 'killed'

export type CorpusKind = 'article' | 'video' | 'audio' | 'note' | 'link'
export type RunKind = 'discovery' | 'collect' | 'analyse' | 'curate' | 'selftune'
export type RunStatus = 'running' | 'ok' | 'failed'

/** Delscorer. Vægtene ligger i instructions.scoring, ikke her. */
export type Scores = {
  geografi?: number
  nyhedskriterier?: number
  liberalt?: number
  pengepung?: number
  holdbarhed?: number
}

export type Evidence = {
  kilde: string
  series_id?: string
  udregning: string
  tal: string
  url?: string
}

export type SourceSuggestion = {
  navn: string
  titel?: string
  hvorfor: string
  tidligere_udtalelse?: string
}

export type Competition = {
  medie: string
  url?: string
  dato?: string
}

export type Twist = {
  type: string
  forslag: string
}

export type Pitch = {
  id: string
  working_title: string
  core_value: string
  why_now: string
  gate_score: number
  scores: Scores
  score_total: number
  geo_angle: string | null
  evidence: Evidence[]
  sources_sugg: SourceSuggestion[]
  competition: Competition[]
  twists: Twist[]
  formats: string[]
  risks: string | null
  status: PitchStatus
  created_at: string
}

export type Brief = {
  id: string
  brief_date: string
  headline: string | null
  pitch_ids: string[]
  locked_at: string | null
}

export type Source = {
  id: string
  kind: SourceKind
  label: string
  config: Record<string, unknown>
  enabled: boolean
  weight: number
  last_polled: string | null
  hits: number
  misses: number
}

export type Series = {
  id: string
  source_id: string
  indicator: string
  theme: string
  external_id: string
  geo_levels: string[]
  unit: string | null
  approved_at: string | null
  notes: string | null
}

export type CorpusItem = {
  id: string
  kind: CorpusKind
  title: string
  body: string | null
  url: string | null
  storage_path: string | null
  published_at: string | null
  is_proud: boolean
  is_flop: boolean
  tags: string[]
  created_at: string
}

export type AgentRun = {
  id: string
  kind: RunKind
  status: RunStatus
  started_at: string
  finished_at: string | null
  input_tokens: number
  output_tokens: number
  cost_usd: number
  summary: string | null
  error: string | null
}

export const SCORE_LABELS: Record<keyof Scores, string> = {
  geografi: 'Geografi',
  nyhedskriterier: 'Nyhedskriterier',
  liberalt: 'Liberalt islæt',
  pengepung: 'Pengepung',
  holdbarhed: 'Holdbarhed',
}

/** Maksimum pr. delscore. Spejler standardvægtene i instructions.scoring. */
export const SCORE_MAX: Record<keyof Scores, number> = {
  geografi: 25,
  nyhedskriterier: 25,
  liberalt: 20,
  pengepung: 20,
  holdbarhed: 10,
}
