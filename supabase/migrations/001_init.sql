-- Buttler — initialt skema
-- Kør i Supabase SQL Editor. Kræver at extension "vector" er slået til først.

create extension if not exists vector;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Typer
-- ---------------------------------------------------------------------------

create type source_kind as enum (
  'dst',            -- Danmarks Statistik
  'nationalbanken',
  'folketinget',    -- oda.ft.dk
  'hoeringsportal',
  'retsinformation',
  'ecb',
  'eurostat',
  'rss',            -- medier, analysehuse, tænketanke
  'newsletter',     -- Fase 7
  'web'             -- ad hoc søgning
);

create type signal_status as enum ('new', 'analysed', 'promoted', 'discarded');
create type pitch_status  as enum ('candidate', 'served', 'pinned', 'used', 'warm', 'killed');
create type corpus_kind   as enum ('article', 'video', 'audio', 'note', 'link');
create type run_kind      as enum ('discovery', 'collect', 'analyse', 'curate', 'selftune');
create type run_status    as enum ('running', 'ok', 'failed');
create type vote_kind     as enum ('up', 'down');

-- ---------------------------------------------------------------------------
-- Kilderegistry
-- ---------------------------------------------------------------------------

create table sources (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users(id) on delete cascade,
  kind         source_kind not null,
  label        text not null,
  config       jsonb not null default '{}',   -- endpoint, query, ressort, feed-url osv.
  enabled      boolean not null default true,
  weight       real not null default 1.0,
  last_polled  timestamptz,
  -- løbende kvalitetsmål, opdateres af selftune-kørslen
  hits         integer not null default 0,
  misses       integer not null default 0,
  created_at   timestamptz not null default now(),
  -- Gør discovery idempotent: gentagne kørsler må ikke duplikere kilder.
  unique (owner_id, kind, label)
);

-- Godkendte koblinger fra indikator til faktisk tabel/serie hos kilden.
-- Udfyldes af discovery-run, men først aktiv når Champ har godkendt.
create table series (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users(id) on delete cascade,
  source_id     uuid not null references sources(id) on delete cascade,
  indicator     text not null,            -- 'boligpris_m2', 'forbrugerprisindeks', ...
  theme         text not null,            -- 'bolig', 'renter', 'priser', 'skat', ...
  external_id   text not null,            -- fx DST-tabel-ID som discovery fandt
  query         jsonb not null default '{}',
  geo_levels    text[] not null default '{}', -- 'land','landsdel','kommune','postnr'
  unit          text,
  approved_at   timestamptz,              -- null = afventer din godkendelse
  notes         text,
  created_at    timestamptz not null default now(),
  unique (source_id, indicator, external_id)
);

-- Tidsserieobservationer. Grundlaget for alle regnestykker.
create table observations (
  id         bigserial primary key,
  owner_id   uuid not null references auth.users(id) on delete cascade,
  series_id  uuid not null references series(id) on delete cascade,
  geo        text not null default 'DK',   -- kommunekode, landsdel eller 'DK'
  period     text not null,                -- '2026M10', '2026K3', '2026'
  value      double precision,
  fetched_at timestamptz not null default now(),
  unique (series_id, geo, period)
);

create index observations_series_period_idx on observations (series_id, period desc);
create index observations_geo_idx on observations (geo);

-- ---------------------------------------------------------------------------
-- Råt indtag
-- ---------------------------------------------------------------------------

create table signals (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  source_id   uuid not null references sources(id) on delete cascade,
  external_id text,                        -- kildens eget ID, til dedup
  hash        text not null,               -- indholdshash, til dedup på tværs af kilder
  title       text,
  summary     text,
  url         text,
  published_at timestamptz,
  raw         jsonb not null default '{}',
  status      signal_status not null default 'new',
  embedding   vector(1024),                -- voyage-3
  fetched_at  timestamptz not null default now(),
  unique (owner_id, hash)
);

create index signals_status_idx on signals (owner_id, status, fetched_at desc);
create index signals_embedding_idx on signals using hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- Dit eget materiale — "Fodre Buttler"
-- ---------------------------------------------------------------------------

create table corpus_items (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  kind        corpus_kind not null,
  title       text not null,
  body        text,                        -- artikeltekst eller transskription
  url         text,
  storage_path text,                       -- Supabase Storage, for video/lyd
  published_at date,
  is_proud    boolean not null default false,
  is_flop     boolean not null default false,
  tags        text[] not null default '{}',
  embedding   vector(1024),
  created_at  timestamptz not null default now()
);

create index corpus_embedding_idx on corpus_items using hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- Pitch-kort
-- ---------------------------------------------------------------------------

create table pitches (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users(id) on delete cascade,
  run_id        uuid,
  working_title text not null,
  core_value    text not null,             -- hvorfor kan læseren ikke undvære det
  why_now       text not null,
  -- Porten: privatøkonomi-relevans 0-10. Under 6 kommer kortet ikke på bordet,
  -- uanset score_total. Privatøkonomi er overlæggeren, ikke en delscore.
  gate_score    smallint not null default 0,
  -- delscorer: geografi, nyhedskriterier, liberalt, pengepung, holdbarhed
  scores        jsonb not null default '{}',
  score_total   integer not null default 0,
  geo_angle     text,                      -- kommune/landsdel historien hænger på
  evidence      jsonb not null default '[]', -- [{kilde, series_id, udregning, tal, url}]
  sources_sugg  jsonb not null default '[]', -- [{navn, titel, hvorfor, tidligere_udtalelse}]
  competition   jsonb not null default '[]', -- [{medie, url, dato}]
  twists        jsonb not null default '[]', -- [{type, forslag}]
  formats       text[] not null default '{}',-- nyhed, analyse, guide, podcast, video ...
  risks         text,
  status        pitch_status not null default 'candidate',
  embedding     vector(1024),
  created_at    timestamptz not null default now()
);

create index pitches_status_idx on pitches (owner_id, status, score_total desc);
create index pitches_embedding_idx on pitches using hnsw (embedding vector_cosine_ops);

-- Dagens bord
create table briefs (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  brief_date  date not null,
  headline    text,                        -- Buttlers egen indledning til mødet
  pitch_ids   uuid[] not null default '{}',
  locked_at   timestamptz,
  created_at  timestamptz not null default now(),
  unique (owner_id, brief_date)
);

-- ---------------------------------------------------------------------------
-- Feedback — polymorf, så vi kan vurdere alt
-- ---------------------------------------------------------------------------

create table feedback (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  target_type text not null,               -- 'pitch','signal','source','contact','draft'
  target_id   uuid not null,
  vote        vote_kind not null,
  comment     text,
  tags        text[] not null default '{}', -- 'generisk','lav_værdi','for_gammel','god_men_manglede_tal'
  embedding   vector(1024),                -- afvisninger bliver træningsdata
  created_at  timestamptz not null default now()
);

create index feedback_target_idx on feedback (target_type, target_id);
create index feedback_embedding_idx on feedback using hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- Kilder (mennesker) — med hård kildebeskyttelse
-- ---------------------------------------------------------------------------

create table contacts (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users(id) on delete cascade,
  is_background boolean not null default false,
  -- Baggrundskilder: KUN pseudonym og emne. Håndhævet af constraint nedenfor.
  pseudonym     text,
  topics        text[] not null default '{}',
  name          text,
  title         text,
  organisation  text,
  email         text,
  phone         text,
  notes         text,
  last_contact  date,
  created_at    timestamptz not null default now(),

  -- Kildebeskyttelse er ikke en konvention, det er en databasegaranti.
  constraint background_sources_stay_anonymous check (
    not is_background or (
      name is null and title is null and organisation is null
      and email is null and phone is null and notes is null
      and pseudonym is not null
    )
  ),
  constraint named_sources_have_a_name check (is_background or name is not null)
);

-- ---------------------------------------------------------------------------
-- Drafts — Buttler skriver, Champ sender. Ingen send-kolonne findes med vilje.
-- ---------------------------------------------------------------------------

create table drafts (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade,
  pitch_id   uuid references pitches(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  subject    text,
  body       text not null,
  rationale  text,                          -- hvorfor netop denne person
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Kørsler og instruks
-- ---------------------------------------------------------------------------

create table agent_runs (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users(id) on delete cascade,
  kind         run_kind not null,
  status       run_status not null default 'running',
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  input_tokens  integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd     numeric(10,4) not null default 0,
  summary      text,
  error        text,
  log          jsonb not null default '[]'
);

create index agent_runs_recent_idx on agent_runs (owner_id, started_at desc);

-- Buttlers instruksfil + scoringsvægte. Versioneret, så selvjustering kan
-- rulles tilbage. Vægtene er data, ikke kode — det er hele pointen: Buttler
-- skal kunne foreslå en ny vægtning, og Champ skal kunne afvise den.
create table instructions (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  version     integer not null,
  body        text not null,
  scoring     jsonb not null default jsonb_build_object(
                'gate_min', 6,
                'weights', jsonb_build_object(
                  'geografi', 25,
                  'nyhedskriterier', 25,
                  'liberalt', 20,
                  'pengepung', 20,
                  'holdbarhed', 10
                )
              ),
  rationale   text,                         -- Buttlers begrundelse for ændringen
  proposed_by run_kind,
  approved_at timestamptz,                  -- null = afventer din godkendelse
  created_at  timestamptz not null default now(),
  unique (owner_id, version)
);

-- ---------------------------------------------------------------------------
-- RLS — alt er privat. Buttler er dit arbejdsbord, ikke et produkt.
-- ---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'sources','series','observations','signals','corpus_items','pitches',
    'briefs','feedback','contacts','drafts','agent_runs','instructions'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy owner_all on %I for all to authenticated
         using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: video og lyd fra Fodre-fanen. Privat bucket, filer ligger under
-- en mappe pr. bruger, så stien selv bærer adgangskontrollen.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('corpus', 'corpus', false)
on conflict (id) do nothing;

create policy corpus_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'corpus' and (storage.foldername(name))[1] = auth.uid()::text);

create policy corpus_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'corpus' and (storage.foldername(name))[1] = auth.uid()::text);

create policy corpus_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'corpus' and (storage.foldername(name))[1] = auth.uid()::text);
