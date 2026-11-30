# Buttler — arkitektur

Personlig, døgndrevet researchagent for Nicolai Bøttkjær, privatøkonomisk analytiker på Jyllands-Posten.

> **Dette dokument beskriver kun arkitekturen.** Hvad Buttler er, hvem den skriver for, hvordan den scorer, og hvad den leverer står i `agents/` — og det er dér, fordi `agents/` er hvad Buttler faktisk læser. Ét sted at rette.
>
> | Fil | Indhold |
> |---|---|
> | [`agents/system-prompt.md`](agents/system-prompt.md) | Buttlers instruks: hvem, målgruppe, scoring, pitch-format, hårde regler |
> | [`agents/outputs.md`](agents/outputs.md) | De ti afleveringer og de input de kræver |
> | [`agents/datakilder.md`](agents/datakilder.md) | Verificerede endpoints og tabel-ID'er |
> | [`agents/aarskalender.md`](agents/aarskalender.md) | Faste privatøkonomiske frister |
> | [`agents/husstande.md`](agents/husstande.md) | Husstandsarketyper til regnestykkerne |

---

## Grundprincippet: outputs først

Input-listen er udledt af afleveringerne, ikke omvendt. **Et input der ikke tjener et navngivet output, hentes ikke.** Det er derfor BNP, bilbestand og statsgæld blev fjernet fra kataloget — de er interessante og de tjener ingenting.

Samme disciplin gælder persistens. Den oprindelige version af dette projekt havde et ETL-lag der spejlede Danmarks Statistik ind i en `observations`-tabel. Det var dataingeniør-refleks: tallene er friske i det øjeblik de hentes, så agenten hentede dem bare live i stedet, og tabellen røg.

## Tre cockpits, tre opgaver

```
Claude Console      Opsætning (engangs) + spor en kørsel live, kald for kald
git + sync-prompt   Instruksen. Den ændrer sig ugentligt og skal kunne diffes
Buttler-dashboard   Resultatet: kort, feedback, hitrate — og styringen af Buttler
```

Det er ikke tre overlappende flader. Console ved intet om Champs journalistiske smag; dashboardet kan ikke vise et værktøjskald bedre end Console; en textarea i en browser kan ikke diffe en prompt. Hver flade gør det, de andre ikke kan.

**Vi bygger bevidst ikke** et session-trace-view i dashboardet. Console gør det bedre; dashboardet linker.

## Lagene under

```
Managed Agent (Anthropic)          Buttler. Løkken, sandkassen, cron-planen
   │
   ├── memory store                Hvad den har LÆRT: smag, mønstre, arketyper
   │
   └── Supabase ──── dashboard     Hvad Champ skal SE: kort, feedback, hitrate
```

**Anthropic kører agenten.** Et scheduled deployment affyrer en session kl. 06.00 hver morgen. Ingen worker, ingen scheduler, ingen deploy. Agentens værktøjer — `bash`, `web_search`, `web_fetch`, kodeudførsel, filoperationer — kører i en sandkasse Anthropic provisionerer pr. session.

**Memory store er hjernen.** Mountet som et filsystem i sandkassen. Buttler læser og skriver med almindelige filværktøjer. Det er her smagsprofilen, de afviste mønstre og de selvopdaterede referencedokumenter bor. Grunden til at Buttler er mere værd i marts end i december.

**Supabase er dashboardets data.** Pitch-kort, din feedback, dit arkiv, kilde-hitrate. Det ligger i en database, fordi *du* skal have en brugerflade med RLS og realtime — ikke fordi agenten har brug for en.

Arbejdsdelingen er skarp og håndhæves i instruksen: **hukommelse = hvad Buttler har lært. Database = hvad Champ skal kunne se.** Ingen dubletter.

### Hvorfor to lagre

En reel omkostning, og den er bevidst. Alternativet — alt i memory store — giver ingen brugbar flade at klikke i. Alternativet — alt i Supabase — tvinger agenten til at bruge en database som filsystem gennem et REST-API, hvor den kunne have skrevet en fil.

## Netadgang: begrænset, og hvorfor det ikke koster noget

Sandkassen kører med `networking: limited` og en allowlist på syv værter.

Det lyder som en begrænsning af en researchagent, men det er det ikke: **`web_search` og `web_fetch` er server-side tools.** De kører på Anthropics infrastruktur, ikke i containeren, og rammer derfor ikke allowlisten. Containeren skal kun selv nå de API'er den `curl`er — en kort, kendt liste.

Gevinsten er reel. Buttler læser indhold fra fremmede websider, mens Champs **upublicerede** historieidéer ligger i sandkassen. Et indlejret instruks på en side kunne forsøge at få dem sendt videre; med en allowlist findes der ingen vej ud.

Opdelingen står i instruksen, så Buttler ikke spilder kørsler på at `curl`e værter der ikke svarer: **`curl` til de syv, `web_fetch` til alt andet.**

## Hvordan Buttler skriver til Supabase

Service-role-nøglen ligger i en **vault** som `environment_variable`-credential. Sandkassen ser en uigennemsigtig pladsholder; den rigtige nøgle substitueres ved udgang, bundet til Supabase-værten og kun i headers.

Konsekvensen er, at kode i sandkassen — **også kode Buttler selv skriver** — ikke kan læse nøglen. Det er ikke en konvention, det er hvor substitutionen sker.

## Styring fra dashboardet

Dashboardet holder en Anthropic-nøgle serverside (`server-only`, så det er en byggefejl at importere klienten i en client component) og kan derfra:

| Kontrol | Kald |
|---|---|
| Kør nu | `deployments.run` |
| Pause / genoptag | `deployments.pause` / `unpause` |
| Spørg Buttler | `sessions.create` med Champs besked som `initial_events` |
| Styr undervejs | `sessions.events.send` med en `user.message` |
| Afbryd | `sessions.events.send` med `user.interrupt` |

**"Spørg Buttler" kræver ingen ekstra agent.** En ad hoc-session med Buttler-agenten er den samme agent med en anden kickoff-besked — deployment'et leverer cron'ens, dashboardet leverer Champs. Ad hoc-sessioner har deres eget, lavere loft ($1), fordi et løbsk spørgsmål ikke skal koste det samme som en fuld morgenkørsel.

Afbrydelsen stopper agenten ved næste sikre punkt, ikke øjeblikkeligt, og agenten ser den ikke som en besked — den standser bare.

## Døgnrytmen

**Én kørsel kl. 06.00**, ikke fire. Indsamling, analyse og kuratering er ikke tre systemer; det er tre afsnit i samme opgave, og agenten kan selv holde rækkefølgen. Rækkefølgen står i `agents/outputs.md`.

To timers margin til kl. 08.00. Fejler kørslen, er der tid til at opdage det — og fejlen står i `agent_runs`, synlig på Buttler-fanen.

Affyringen jitres med op til 15 % af intervallet (maks 9 min), så regn ikke med minuttet.

## Succeskriteriet: 3 af 5

**Buttler leverer 5 historiebud hver morgen. Mindst 3 skal Champ finde relevante og brugbare.** Det er projektets eneste måling, og den står øverst på Overblik-fanen.

Baren er høj med vilje. En erfaren journalist der pitcher fem historier til sin redaktør får typisk to-tre igennem — Buttler skal altså ramme niveauet for en kompetent kollega.

**Fem pladser, men ingen udfyldning.** Har Buttler to gode fund en tirsdag, skal den ikke fylde op med tre tynde kort — det er præcis den støj Champ har afvist som "generisk". Har den under tre kort med `confidence` over 50, står det først i briefen, og de svage kort er tydeligt mærkede.

**Buttler forudsiger sin egen score.** Hvert kort bærer en `confidence` 0–100 for, hvor sikker den er på et ja. Afstanden mellem forudsigelsen og Champs dom er kalibreringen — og den er et skarpere signal end tommelfingeren alene, fordi den viser *hvor* dømmekraften svigter, ikke blot at den gjorde.

**Realistisk kurve.** Buttler kender ikke Champs smag ved første kørsel. Forventningen er 1 af 5 de første dage, og målet nået efter 30–50 vurderede kort — altså to-tre uger med daglig feedback. Projektet må ikke bedømmes på dag tre.

**Målet er fælles.** De to ting der flytter mest er Champs: fodre arkivet, så Buttler kan dedupere og ramme hans stemme, og vurdere hvert kort, så afvisningerne bliver træningsdata. Uden det gætter Buttler lige så dårligt i uge fem som i uge ét.

## Læringsloopet

Det afgørende afsnit. Kvaliteten kommer herfra, ikke fra en bedre prompt dag ét.

1. **Feedback på hvert kort** — 👍/👎 + begrundelsestags + kommentar. 15 sekunder pr. kort, 75 sekunder for dagens fem. Det er prisen for at målet nås.
2. **Buttler læser `feedback`-tabellen ved hver kørsels start.** Afviste mønstre destilleres til `champ/afvist.md` i hukommelsen. Den foreslår ikke det samme igen.
3. **Hitrate pr. kilde i `sources`.** Leverer en kilde ikke over 30 dage, foreslår Buttler selv at slå den fra.
4. **Hitrate på Buttler-fanen.** Stiger tallet ikke, virker loopet ikke — og det skal være synligt, ikke skjult.
5. **Instruksen er versioneret to gange:** i git (`agents/system-prompt.md`) og som agent-version hos Anthropic. Hver `pnpm apply` laver en ny version. Rollback er at pege på den gamle.

## Hårde principper

Håndhævet i kode og skema, ikke kun i prosa:

1. **`contacts` har en CHECK-constraint.** Er `is_background = true`, kan rækken ikke rumme navn, titel, organisation, mail, telefon eller noter. Databasen afviser det. Kildebeskyttelse er en garanti, ikke en hensigt.
2. **`drafts` har ingen send-kolonne.** Ikke en deaktiveret. Ingen.
3. **Tabel-ID'er verificeres mod kataloget.** `BM011` lyder som boligmarkedsstatistik og findes ikke. Hardkodede gæt bliver stille fejl.
4. **Tal kommer med udregning og link.** Beregninger i Python på faktiske data.
5. **Ingen scraping af betalingsindhold.**

## Teknisk

| Komponent | Hvor |
|---|---|
| `apps/dashboard` | Next.js 16 + shadcn, port 3002 → Vercel |
| `apps/cli` | Administrationskommandoer mod Supabase. Ikke en runtime |
| `agents/` | Agent-, environment- og deployment-definitioner + instruks |
| `scripts/sync-prompt.sh` | git → Anthropic. Ny agent-version pr. kørsel |
| `supabase/migrations/` | 8 tabeller. Køres i SQL Editor |

**Model:** `claude-opus-5`, effort `high`. Vi sweeper `medium` og `xhigh` på faktiske kørsler, før vi låser den. Live-dokumentationen nævner også en nyere `claude-opus-5-5` — værd at prøve, når vi har et baseline-tal at sammenligne med.

**Spend-loft:** `budget.max_list_cost` på $2,00 pr. session — et **håndhævet** loft, ikke et hint. Nås det, går sessionen idle med stop-grunden `budget_reached`, synligt i `agent_runs`. Én kørsel dagligt giver ~410 kr/md i værste fald.

## Status

Fundamentet står: dashboard, auth, skema, verificerede datakilder, Buttlers instruks og de deklarative definitioner.

**Blokeret på:** Managed Agents er beta og adgangen er gated. Den skal verificeres mod Champs organisation, før `scripts/apply.sh` kan køre. Scriptet er ikke kørt endnu — underkommandonavnene er skrevet ud fra dokumentationen, ikke ud fra en kørsel.

**Mangler derefter:** første kørsel og justering, feedback-loopet i drift, transskribering af video og lyd på Fodre-fanen, kilde-CRM og draft-generator.
