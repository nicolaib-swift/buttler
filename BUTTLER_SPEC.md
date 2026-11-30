# Buttler — specifikation

Personlig, døgndrevet research-agent for Nicolai Bøttkjær, privatøkonomisk analytiker, Jyllands-Posten.

**Grundidé:** Buttler er ikke en chatbot. Den venter ikke på spørgsmål. Den er et researchsekretariat med én læser, som hver morgen kl. 08.00 har **et overblik klar** — konkrete historieidéer, regnestykker og projektforslag, klar til redaktionsmøde.

---

## 1. Læseren Buttler skriver for

Alt scoring sker mod denne målgruppe. Den er hardkodet i Buttlers instruks:

| Parameter | Værdi |
|---|---|
| Køn | 80 % mænd / 20 % kvinder |
| Alder | 35–55 år |
| Sind | Liberalt |
| Geografi | Jylland — **og geografi vægter højt i historievalg** |
| Interesse | Privatøkonomi: bolig, skat, renter, priser, løn, formue |

Konsekvens for arkitekturen: **alle tidsserier skal kunne brydes ned på kommune og landsdel.** "Boligpriserne falder" er ikke en historie. "Boligpriserne i Herning stiger 11 % mens København falder 3 %" er. Geografisk nedbrydning er ikke en nice-to-have — det er en førsteklasses feature i datalaget.

---

## 2. Datakilder

### 2.1 Princip: registry, ikke hardkodning

Kilder lever i en `sources`-tabel med `enabled`, `weight` og løbende `hit_rate`. Buttler kan selv foreslå at slå en kilde fra, hvis den ikke har leveret brugbare fund, og du godkender. Ingen kildeliste er endelig.

**Discovery-run:** Buttler slår indikatorerne nedenfor op i Danmarks Statistiks metadata-API (`/v1/tables`) og i Folketingets aktør-tabel, og lægger konkrete tabel- og aktør-ID'er til din godkendelse i dashboardet. Findes et ID ikke længere, rapporteres det som `DØDT ID` i stedet for at forsvinde stiltiende. Kørslen er idempotent: ugodkendte forslag ryddes før nye lægges ind, godkendte røres aldrig.

Indikatorer som DST ikke dækker — ejendomsvurderinger, afdragsfrihed, bidragssatser, elpriser, liggetider, kommunale grundskyldspromiller — står eksplicit som `NOT_IN_DST` i `apps/worker/src/indicators.ts`, så de ikke bliver glemt og ikke forveksles med en fejlet discovery.

### 2.2 Indikatorkatalog (Fase 1)

**A. Boligmarked** — kernebeat
- Kvadratmeter- og salgspriser, pr. kommune og postnummer, opdelt på parcelhus / ejerlejlighed / rækkehus
- Liggetider, udbudsmængde, prisnedslag fra udbud til salg
- Handelsaktivitet: antal solgte boliger
- Tvangsauktioner
- Påbegyndt og fuldført nybyggeri
- Huslejeudvikling og lejeboligmarkedet

**B. Renter, realkredit og gæld**
- Rentesatser, dagligt og månedligt (`DNRENTD`, `DNRENTM`, `MPK3`)
- Realkreditudlån, udestående og nye (`DNRUURI`, `DNRNURI`, `DNRIURQ`)
- Realkreditobligationer (`DNVPDKR2`)
- Statsgæld (`DNSOSB`)

> **Nationalbanken:** deres eget API er ikke offentligt tilgængeligt — alle
> stier under `nationalbanken.statistikbank.dk/api/v1/*` returnerer
> Statistikbankens HTML-frameset. Men deres statistik ligger spejlet i DST
> under `DN*`-tabeller og er dagsaktuel. Det er vejen ind.

**C. Priser og inflation**
- Forbrugerprisindeks, samlet og pr. varegruppe (fødevarer, el, varme, transport, husleje)
- Nettoprisindeks
- Energipriser: el, gas, fjernvarme
- Forbrugertillid og forventet inflation

**D. Indkomst, løn og formue**
- Lønindeks og reallønsudvikling
- Disponibel husstandsindkomst, pr. kommune
- Husholdningernes nettoformue og formuefordeling
- Indkomstulighed (Gini)
- Pensionsformuer

**E. Skat og offentlige finanser**
- Ejendomsvurderinger, grundskyld, ejendomsværdiskat
- **Kommunale grundskyldspromiller** — direkte geografisk historiegenerator
- Skattetryk, personfradrag, topskattegrænse
- Finansministeriets Økonomisk Redegørelse

**F. Forbrug og hverdagsøkonomi**
- Husholdningernes forbrug efter gruppe
- Opsparingskvote
- Dagligvarepriser
- Bilafgifter, forsikringspriser

**G. Makro og globalt spejl**
- BNP, beskæftigelse, ledighed
- ECB's renter (ECB Data Portal API)
- Eurostat HICP og boligprisindeks — til international sammenligning

### 2.3 Folketinget (oda.ft.dk — gratis OData-API, ingen nøgle)

**Ressortområder under overvågning:**
- **Skatte- og Vækstministeriet**
- **Finansministeriet**
- Social- og Boligministeriet *(foreslået — boligpolitikken ligger her)*
- Økonomiministeriet *(foreslået)*

**Ressortnavne hardkodes ikke.** Ministerier skifter navn og ressort ved hver rokade, og en hardkodet liste bliver stille forkert. Discovery-runnet slår de faktiske aktører op i oda.ft.dk's `Aktør`-tabel og gemmer deres ID'er i `sources.config`. Du godkender listen i dashboardet. Ved næste regeringsdannelse kører vi discovery igen i stedet for at rette i kode.

**Dokumenttyper:** §20-spørgsmål og -svar, udvalgsspørgsmål og -svar (Skatteudvalget, Boligudvalget, Erhvervsudvalget, Finansudvalget), lovforslag, beslutningsforslag, samrådsspørgsmål, aktstykker.

**Regel:** alt læses, kun det bedste kommer frem. Ingen nøgleordsfiltrering i indtaget — filtreringen sker i vurderingen, så Buttler kan lære hvad der er interessant i stedet for at blive begrænset af en ordliste jeg gætter på i dag.

### 2.4 Dokument- og analysekilder
- Høringsportalen — lovforslag i høring, dvs. historier før alle andre
- Retsinformation
- De Økonomiske Råd (vismandsrapporter)
- Nationalbankens analyser
- Finans Danmark
- Bankøkonomer: Nykredit, Danske Bank, Sydbank, Arbejdernes Landsbank, Jyske Bank
- Mæglerkæder: Home, Nybolig, Danbolig, EDC
- Tænketanke: Cepos, AE-rådet, Kraka, Rockwool Fonden — leverer analyser der kan tvistes

### 2.5 Konkurrentovervågning
**Alle danske medier** via RSS. Bemærk: formålet er **ikke** at droppe historier andre har. Se §4.

---

## 3. Pitch-kortet

Buttlers leverance er ikke en artikel. Det er et **pitch-kort** — det du kan tage med til redaktionsmøde. Felter:

1. **Arbejdstitel** — rubrikagtig, ikke et emne
2. **Kerneværdi** — én sætning: *hvorfor kan læseren ikke undvære det?* Læsercentreret, ikke datacentreret
3. **Hvorfor nu** — nyhedskrogen, tidsvinduet
4. **Målgruppe-score** — se §3.1. Porten først, derefter vægtet score 0–100
5. **Datagrundlag** — kilde, tabel, **det færdige regnestykke**, og link til rådata. Aldrig et tal uden kildeangivelse og udregning
6. **Foreslåede kilder** — navn, titel, hvorfor netop dem, hvad de har udtalt om emnet før
7. **Konkurrentstatus + twist** — se §4
8. **Formatforslag** — nyhedshistorie / analyse / guide / how-to / listestof / feature / kommentar / **podcast-emne** / **videoidé**
9. **Risici og forbehold** — hvad kan vælte historien, hvad skal dobbeltchecks
10. **Feedback** — 👍 / 👎 + fritekstkommentar + tags

### 3.1 Scoringsmodellen

**Porten: privatøkonomi er overlæggeren.** Privatøkonomi-relevans er ikke en delscore, det er en adgangsbetingelse. Buttler giver 0–10. Under 6 → kortet dør, uanset hvor højt det ellers ville score. En fremragende historie om forsvarsbudgettet kommer ikke med.

**Derefter vægtet score, 0–100:**

| Delscore | Vægt | Hvad den måler |
|---|---|---|
| **Geografi** | 25 | Jysk, kommunal eller landsdels-vinkel. Findes den ikke, kan den konstrueres? |
| **Klassiske nyhedskriterier** | 25 | Aktualitet, væsentlighed, identifikation, konflikt, sensation — hver 0–5, vurderet *for denne målgruppe*, ikke generelt |
| **Liberalt islæt** | 20 | Skat, frihed, marked, det offentliges greb om privatøkonomien |
| **Pengepung** | 20 | Kan konsekvensen skrives i kroner for en konkret husstand? |
| **Holdbarhed** | 10 | Hvor hurtigt forfalder den? Lav score = skal laves i dag |

Geografi og liberalt islæt udgør tilsammen 45 % — det er bevidst, og det er den vægtning du bad om.

**Vægtene er data, ikke kode.** De ligger i `instructions.scoring` sammen med instruksfilen, versioneret og med godkendelseskrav. Den ugentlige selvjustering kan foreslå "geografi bør ned til 20, du har godkendt mange rene rentehistorier uden geografisk vinkel" — og du godkender eller afviser. Vi kan rulle tilbage til enhver tidligere vægtning.

---

## 4. Twist-engine

Når et andet medie har historien, scores den i stedet for at droppes. Buttler svarer på tre ting: *Hitter den hos min målgruppe? Kan den tvistes? Hvordan?*

Twist-taksonomi Buttler arbejder med:

| Twist | Mekanik |
|---|---|
| **Geografisk** | Landstal → Jylland, landsdel, kommune |
| **Pengepung** | Abstrakt tal → kroner for en konkret husstandstype |
| **Personificering** | Find en virkelig boligejer det rammer |
| **Tidsserie** | Sæt nyheden i 5- eller 10-års perspektiv |
| **Modsigelse** | Kilden sagde noget andet i 2023 |
| **Vinder/taber** | Fordelingsvinkel: hvem tjener, hvem betaler |
| **Hvad gør du nu** | Nyhed → handlingsanvisende guide |
| **Internationalt spejl** | Hvordan ser det ud i Sverige, Tyskland, Holland |
| **Formatskifte** | Andres nyhed → din analyse, podcast eller video |

---

## 5. Overblikket — døgnrytmen

Overblikket skal være klar **kl. 08.00**, hver dag. Kørslerne spredes, så der er tid til at fejle og prøve igen:

| Tid | Kørsel |
|---|---|
| 02.00 | **Indsamling** — poll alle kilder, gem rå signaler, hash og dedup |
| 04.00 | **Analyse** — kryds mod arkiv og afvisningshistorik, kør regnestykker i Python på faktiske data, score |
| 06.00 | **Kuratering** — vælg de 5–7 bedste, skriv pitch-kort, konkurrenttjek og twist-forslag |
| 07.30 | Overblikket låses |
| 08.00 | Du åbner dashboardet. Overblikket står der. |

Ingen notifikationer i Fase 1 — kun dashboardet.

**Kort der ikke bliver brugt** ryger ikke i skraldespanden. De flyttes til "Stadig aktuelle" og kan genopstå, hvis der kommer nye data. Et kort du pinner, bliver "Jeg arbejder på den", og Buttler holder øje med udviklingen i den.

**Og hvis der ikke er noget:** så siger Buttler det. To gode kort slår syv, hvoraf fem er fyld. En kollega der altid har syv idéer er en kollega du holder op med at tro på.

---

## 6. Fodre-fanen

Dit eget materiale ind i Buttlers hukommelse. Fanen hedder **Fodre** og understøtter:

- **Tekst** — indsæt eller upload en artikel du har skrevet
- **Link** — URL, Buttler henter selv indholdet
- **Video** — upload, transskriberes automatisk
- **Lyd** — podcastafsnit, upload, transskriberes automatisk
- **Noter og halve idéer** — hurtigt felt til det du tænker i bilen

Alt embeddes til pgvector og bruges til to ting: **dedup** (så Buttler ikke foreslår noget du allerede har skrevet) og **smagsprofil** (så den kan efterligne din vinkling).

**Privatliv:** RLS låst til din bruger alene. Ingen deling, ingen offentlige links, ingen anden adgang. Det er dit værktøj, ikke et produkt.

---

## 7. Læringsloopet

Dette afsnit er grunden til at projektet lykkes eller ikke lykkes.

1. **Feedback på alt.** 👍/👎 + kommentar + tags på pitch-kort, enkelte findings, datakilder, foreslåede kilder og drafts. Målet er 15 sekunder pr. kort.
2. **Afvisninger bliver træningsdata.** Hvert 👎 embeddes. Næste kørsel scorer nye fund mod din afvisningshistorik, *før* de vises. Buttler lærer dine nej'er, ikke kun dine ja'er.
3. **Ugentlig selvjustering.** Søndag aften kører Buttler et særligt run: læser ugens feedback og foreslår konkrete ændringer til sin egen instruksfil — "drop kilde X, 0 brugbare fund i 30 dage; vægt folketingssvar højere, 80 % godkendt". Du godkender eller afviser. Versioneret, så vi kan rulle tilbage.
4. **Hitrate på forsiden.** *"34 % brugbare kort denne uge, op fra 19 %."* Hvis tallet ikke stiger, virker loopet ikke — og det skal være synligt, ikke skjult.
5. **Dødsliste.** Kilder og emnetyper der aldrig leverer, slås fra automatisk efter din godkendelse.

---

## 8. Drafts — Buttler er aldrig afsender

Buttler finder den rigtige person: navn, titel, organisation, offentlige kontaktoplysninger, hvad de har udtalt før, og hvorfor netop de er de rigtige at ringe til. Den skriver udkastet i din stemme.

Derefter stopper den. Udkastet lægges som kladde til kopiering — senere eventuelt som kladde i din egen Gmail. **Buttler har ingen send-rettighed, hverken teknisk eller logisk.** Din finger, din afsender, dit ansvar. Det er den eneste presseetisk forsvarlige model.

---

## 9. Hårde principper

1. **Kildebeskyttelse.** Kilde-databasen skelner hårdt mellem kilder-til-citat og baggrundskilder. Baggrundskilder lagres udelukkende som pseudonym + emne. Ingen identificerbare oplysninger om anonyme kilder i en cloud-database. Nogensinde.
2. **Ingen scraping af konkurrenters betalingsindhold.** RSS, nyhedsbreve du lovligt modtager, og åbne kilder.
3. **Tal leveres med link og udregning**, aldrig kun et resultat. Beregninger kører i Python på faktiske data — en sprogmodel der regner i hovedet, hallucinerer.
4. **Intet publiceres på Buttlers ord.** Den leverer kildehenvisning, du verificerer.
5. **JP's AI-politik** skal afklares internt, før redaktionelt materiale køres gennem en ekstern model.

---

## 10. Teknisk arkitektur

```
Dashboard (Next.js 16 + shadcn)  →  Vercel
         ↕
Supabase (Postgres + pgvector + Auth + Realtime + Storage)
         ↕
Buttler worker (Node + Claude Agent SDK + cron)  →  Railway / Fly, always-on
```

**Hvorfor en separat worker:** et agent-run der læser 40 kilder, henter tidsserier, regner på dem og skriver syv pitch-kort tager 10–30 minutter. Serverless-funktioner dør længe før. Vercel kan hoste dashboardet, ikke agenten.

**Realtime:** worker skriver til Supabase, dashboardet abonnerer. Kort popper ind live. Det er den detalje, der får Buttler til at føles som en kollega der arbejder, frem for en rapport der ankommer.

**Værktøjer Buttler får:**
- Websøgning + sidehentning
- HTTP-kald til de danske API'er
- **Kodeudførsel (Python)** — til alle beregninger
- Læse- og skriveadgang til sin egen hukommelse i Supabase
- Ingen send-rettigheder til noget

**Datalag, tabeller:**

| Tabel | Indhold |
|---|---|
| `sources` | Kilderegistry: type, config, enabled, weight, hit_rate, last_polled |
| `signals` | Råt indtag: source_id, external_id, titel, rådata, url, hash |
| `observations` | Tidsserier: series_key, geo, periode, værdi — grundlaget for regnestykker |
| `series` | Godkendte koblinger fra indikator → faktisk tabel/serie-ID |
| `pitches` | Pitch-kort med scores som jsonb |
| `feedback` | Vote, kommentar, tags — på alle objekttyper |
| `corpus_items` | Dit eget materiale: type, transskription, embedding |
| `contacts` | Kilder, med `is_background`-flag der tvinger minimal lagring |
| `drafts` | Udkast til henvendelser |
| `agent_runs` | Logs, tokenforbrug, omkostning, status |
| `instructions` | Versioneret instruksfil + godkendelseshistorik |
| `briefs` | Dagens overblik: dato, pitch-ids, status |

---

## 11. Faseplan

| Fase | Indhold | Du får |
|---|---|---|
| **0** | Repo, Supabase-projekt, pgvector, shadcn, auth låst til din mail, skema | En tom men låst bygning |
| **1** | Kilderegistry + discovery-run + indsamling + observations | Data strømmer ind, du godkender serie-koblinger |
| **2** | Analyse- og kuratorkørsel, pitch-kort, overblikket kl. 08.00 | **En Buttler der arbejder** |
| **3** | Fodre-fanen med tekst/video/lyd + transskribering + dedup | Buttler kender dit arkiv |
| **4** | Feedback overalt + hitrate + ugentlig selvjustering | Buttler bliver bedre hver uge |
| **5** | Konkurrentovervågning + twist-engine | Andres historier bliver dine |
| **6** | Kilde-CRM + draft-generator | Henvendelser skrevet for dig |
| **7** | Chat med Buttler, mailadresse og nyhedsbreve, mobil | Fuld assistent |

Hver fase er brugbar alene. Vi stopper når det er nok.

---

## 12. Økonomi

Budget: 300–1.000 kr/md.

| Post | Pris |
|---|---|
| Claude API (4 kørsler/dag) | Største post, afhænger af dybde |
| Worker-hosting (Railway/Fly) | ~$5–20/md |
| Søge-API (Exa eller Tavily) | ~$20–50/md |
| Supabase | Gratis tier rækker i starten |
| Alle danske datakilder | Gratis, de fleste uden nøgle |
| X/Twitter API | **Udeladt** — ~$200/md |

Omkostningsdashboard bygges ind fra Fase 1, så forbruget aldrig overrasker.
