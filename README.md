# Buttler

Personlig, døgndrevet research-agent. Ét bord, én læser.

Se [BUTTLER_SPEC.md](./BUTTLER_SPEC.md) for hvad den skal kunne og hvorfor.

```
apps/dashboard   Next.js 16 + shadcn. Port 3002. Deployes til Vercel.
apps/worker      Node + Claude Agent SDK + cron. Always-on, Railway/Fly.
supabase/        Migrationer. Køres i Supabase SQL Editor.
```

Dashboardet viser. Workeren arbejder. Supabase er det delte nervesystem — og
Realtime gør, at nye kort popper ind, mens du ser på skærmen.

## Kom i gang

**1. Supabase**

Opret projekt → Database → Extensions → slå `vector` til → kør
`supabase/migrations/001_init.sql` i SQL Editor.

**2. Opret dig selv som bruger**

Authentication → Users → Add user. Brug din mail og en adgangskode.
Der findes ingen signup-rute i dashboardet — der er præcis én bruger,
og den oprettes i hånden.

**3. Miljøvariabler**

```bash
cp .env.example .env.local   # udfyld derefter
```

**4. Kør**

```bash
pnpm install
pnpm dev                     # dashboard på :3002
pnpm run:discovery           # find kilder, læg dem til godkendelse
pnpm worker                  # start cron-rytmen
```

## Hvordan Buttler lærer

Feedback er ikke pynt — det er mekanismen. Hvert 👎 med begrundelse embeddes og
scorer fremtidige fund, før de vises. Søndag aften foreslår Buttler ændringer til
sin egen instruksfil og scoringsvægte; du godkender eller afviser, og vi kan
rulle tilbage. Hitraten står på Buttler-fanen. Stiger den ikke, virker loopet ikke.

## Principper der er indbygget, ikke valgfrie

- **Kildebeskyttelse er en databasegaranti.** `contacts` har en CHECK-constraint:
  er `is_background = true`, kan rækken ikke indeholde navn, mail eller noter.
  Databasen afviser det.
- **`drafts` har ingen send-kolonne.** Buttler finder personen og skriver
  udkastet. Du er afsender. Altid.
- **Tabel-ID'er hardkodes ikke.** Discovery slår dem op hos kilden og lægger
  dem til godkendelse. Ministerier skifter navn; kode, der tror andet, bliver
  stille forkert.
- **Tal kommer med udregning og link.** Beregninger kører i Python på rådata.

## Status

Fase 0 står. Discovery kører og dækker Danmarks Statistik (60 verificerede
serier, heraf 15 med kommuneopdeling) og Folketinget (ministerområder med
aktør-ID). Nationalbankens tal kommer via DST's `DN*`-tabeller, da deres eget
API ikke er offentligt tilgængeligt.

Mangler: godkendelses-UI på Kilder-fanen, indsamling af observationer,
og analyse/kuratering i Fase 2. Transskribering af video og lyd i Fase 3.

Ikke dækket af DST — skal hentes andre steder: ejendomsvurderinger
(Vurderingsstyrelsen), afdragsfrihed og bidragssatser (Finans Danmark),
elpriser (Forsyningstilsynet), liggetider (Boligsiden), kommunale
grundskyldspromiller (kommunale nøgletal). Se `NOT_IN_DST` i
`apps/worker/src/indicators.ts`.
