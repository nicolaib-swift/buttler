# Buttler

Personlig, døgndrevet researchagent. Én læser.

Kører som **Managed Agent** hos Anthropic: et scheduled deployment affyrer en session kl. 06.00 hver morgen, og kl. 08.00 ligger der **5 historiebud** klar til redaktionsmøde.

**Målet: mindst 3 af de 5 skal være brugbare.** Hitraten står øverst på Overblik-fanen. Stiger den ikke, virker loopet ikke.

```
agents/            Buttlers instruks + agent-, environment- og deployment-definitioner
scripts/           sync-prompt.sh — holder instruksen i git synkron med Anthropic
apps/dashboard     Next.js 16 + shadcn. Port 3002. Deployes til Vercel
apps/cli           Administrationskommandoer mod Supabase
supabase/          Migrationer. Køres i Supabase SQL Editor
```

Arkitektur og hvorfor: [BUTTLER_SPEC.md](./BUTTLER_SPEC.md).
Hvad Buttler er og leverer: [agents/system-prompt.md](./agents/system-prompt.md) og [agents/outputs.md](./agents/outputs.md).

## Kom i gang

**1. Supabase**

Opret projekt → kør `supabase/migrations/001_init.sql` i SQL Editor → Authentication → Users → Add user med din mail og en adgangskode. Der er ingen signup-rute; der er én bruger.

**2. Miljøvariabler**

```bash
cp .env.example .env.local   # udfyld derefter
pnpm install
```

**3. Dashboardet**

```bash
pnpm dev          # → localhost:3002
pnpm doctor       # tjek brugerens tilstand i Supabase
pnpm setpassword  # sæt kodeord, skjult indtastning
```

**4. Buttler selv**

Agent, environment, memory store, vault og deployment oprettes i [Claude Console](https://platform.claude.com). Det er en engangsopgave, og brugerfladen er bedre til den end et script.

Instruksen er undtagelsen — den ændrer sig ugentligt og skal kunne diffes:

```bash
brew install anthropics/tap/ant
ant auth login
pnpm sync-prompt <agent-id>   # git → Anthropic, ny agent-version
```

Console er også cockpittet til at **se en kørsel**: hvert værktøjskald, hvert svar, live. Buttler-dashboardet er cockpittet til **resultatet** — kort, feedback, hitrate.

Test uden at vente til kl. 06: `ant beta:deployments run --deployment-id <id>`.

## Principperne der er indbygget, ikke valgfrie

- **Kildebeskyttelse er en databasegaranti.** `contacts` har en CHECK-constraint: er `is_background = true`, kan rækken ikke indeholde navn, mail eller noter. Databasen afviser det.
- **`drafts` har ingen send-kolonne.** Buttler finder personen og skriver udkastet. Du er afsender. Altid.
- **Supabase-nøglen findes ikke i sandkassen.** Den ligger i en vault og substitueres ved udgang — kode Buttler selv skriver kan ikke læse den.
- **Tabel-ID'er verificeres mod kataloget.** `BM011` lyder rigtigt og findes ikke.
- **Tal kommer med udregning og link.** Beregninger kører i Python på rådata.

## Status

Fundamentet står. **Blokeret på** verificering af Managed Agents-adgang — se `BUTTLER_SPEC.md`. `scripts/apply.sh` er ikke kørt endnu og vil sandsynligvis kræve justering ved første forsøg; Managed Agents er beta.
