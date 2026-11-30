-- Buttler — initialt skema
-- Kør i Supabase SQL Editor. Kræver at extension "vector" er slået til først.

-- pgvector er slået til i projektet, men bruges ikke endnu. Dedup sker ved
-- at læse korpusset; semantisk søgning tilføjes hvis arkivet vokser.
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

create type pitch_status  as enum ('candidate', 'served', 'pinned', 'used', 'warm', 'killed');
create type corpus_kind   as enum ('article', 'video', 'audio', 'note', 'link');
create type run_kind      as enum ('morning', 'manual', 'selftune');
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
  -- endpoint, ressort-id, feed-url — plus config.last_seen, Buttlers
  -- watermark pr. kilde. Uden den mister den opdateringsdetektoren.
  config       jsonb not null default '{}',
  enabled      boolean not null default true,
  weight       real not null default 1.0,
  last_polled  timestamptz,
  -- synlig hitrate. Buttler tæller op; Champ ser den på Kilder-fanen
  hits         integer not null default 0,
  misses       integer not null default 0,
  created_at   timestamptz not null default now(),
  -- Gør discovery idempotent: gentagne kørsler må ikke duplikere kilder.
  unique (owner_id, kind, label)
);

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
  created_at  timestamptz not null default now()
);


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
  -- Buttlers egen forudsigelse 0-100: hvor sikker er den på at Champ siger
  -- ja? Afstanden mellem denne og den faktiske feedback er kalibreringen,
  -- og den er et skarpere læringssignal end tommelfingeren alene.
  confidence    smallint not null default 0,
  -- delscorer: geografi, nyhedskriterier, liberalt, pengepung, holdbarhed
  scores        jsonb not null default '{}',
  score_total   integer not null default 0,
  geo_angle     text,                      -- kommune/landsdel historien hænger på
  evidence      jsonb not null default '[]', -- [{kilde, tabel_id, udregning, tal, url}]
  sources_sugg  jsonb not null default '[]', -- [{navn, titel, hvorfor, tidligere_udtalelse}]
  competition   jsonb not null default '[]', -- [{medie, url, dato}]
  twists        jsonb not null default '[]', -- [{type, forslag}]
  formats       text[] not null default '{}',-- nyhed, analyse, guide, podcast, video ...
  risks         text,
  status        pitch_status not null default 'candidate',
  created_at    timestamptz not null default now()
);

create index pitches_status_idx on pitches (owner_id, status, score_total desc);

-- Dagens overblik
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
  created_at  timestamptz not null default now()
);

create index feedback_target_idx on feedback (target_type, target_id);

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

-- ---------------------------------------------------------------------------
-- RLS — alt er privat. Buttler er dit arbejdsbord, ikke et produkt.
-- ---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'sources','corpus_items','pitches','briefs',
    'feedback','contacts','drafts','agent_runs'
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
