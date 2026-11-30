# Datakilder — teknisk reference

Alle endpoints herunder er verificeret mod live-API 2026-11-30. Alle er gratis og uden nøgle.

**Tabel-ID'er er ikke frit opfundne.** `BM011` lyder som boligmarkedsstatistik og findes ikke. Står et ID ikke på denne liste, så slå det op i kataloget først — gæt ikke.

---

## 1. Opdateringsdetektoren — start altid her

```
GET https://api.statbank.dk/v1/tables?lang=da&format=JSON
```

Returnerer alle ~2.330 aktive tabeller med felterne `id`, `text`, `unit`, `updated`, `firstPeriod`, `latestPeriod`, `variables`.

**`updated` er guldet.** Diff det mod `kilder/sidst-set.md` i hukommelsen, og du ved præcis hvilke statistikker der har fået nye tal siden sidste kørsel. Det er én HTTP-kald og det er hele nyhedsdetektionen.

Gør det **først** i hver kørsel, før noget andet. Et nyt tal i en kommuneopdelt tabel er dagens bedste lead.

## 2. Data og metadata

```
GET  /v1/tableinfo/{id}?lang=da&format=JSON     — variable, værdier, enheder
POST /v1/data/{id}/JSONSTAT                     — hent faktiske tal
GET  /v1/subjects?lang=da&format=JSON           — emnetræ
```

Kald altid `tableinfo` før `data` på en tabel du ikke har brugt før — variabelkoderne er ikke til at gætte.

`variables` indeholder `område` eller `kommune` → tabellen kan brydes ned geografisk. Det er dét felt du leder efter.

## 3. Tabelkataloget

Beskåret efter output-disciplinen i `outputs.md`. Hvert tema tjener en navngiven aflevering.

### Bolig — output 2, 3
| ID | Indhold | Geo |
|---|---|---|
| `EJ56` | Prisindeks for ejendomssalg | kommune |
| `EJ5` | Prisindeks for ejendomssalg | land |
| `EJEN77` | Ejendomssalg | kommune |
| `EJ121` | Sæsonkorrigerede ejendomssalg, fri handel | region |
| `EJERFOF1` `EJERFOF2` | **Formue i fast ejendom + gældskomponenter** | kommune |
| `TVANG1` | Tvangsauktioner, månedligt | land |
| `TVANG2` | Tvangsauktioner, kvartalsvist | land |
| `TVANG3` | Tvangsauktioner | kommune |
| `BYGV22` `BYGV33` | Fuldført byggeri, boliger | kommune |
| `BYGV90` | Boligbyggeri, forsinkelseskorrigeret | land |
| `LABY32` | Huslejeindeks | kommune |
| `HUS1` | Huslejeindeks | region |
| `SILC1B` `SILC4B` | Boligbyrde, andel personer | land |

### Renter og realkredit — output 2
Nationalbankens tal, spejlet i DST. Deres eget API er ikke offentligt — dette er vejen ind.

| ID | Indhold |
|---|---|
| `DNRENTD` | Rentesatser, **dagsobservationer** |
| `DNRENTM` | Rentesatser, månedsobservationer |
| `MPK3` | Rentesatser, ultimo |
| `DNRUURI` | Udestående realkreditudlån |
| `DNRNURI` | Nye realkreditudlån |
| `DNRIURQ` | Realkreditudlån, kvartalsvist |

### Priser og inflation — output 2, 8
| ID | Indhold |
|---|---|
| `PRIS01` | Forbrugerprisindeks, månedligt |
| `PRIS03` | **Husstandsopdelte forbrugerprisindeks** — inflation pr. husstandstype |
| `PRIS8` `PRIS9` | Årsgennemsnit og årlig inflation |
| `PRIS04` | Nettoprisindeks |
| `PRIS07` | EU-harmoniseret (HICP) — til international sammenligning |
| `FORV1` | Forbrugerforventninger |

`PRIS03` er den mest undervurderede tabel i kataloget: inflation brudt ned på husstandstype i stedet for gennemsnitsdanskeren. Det er output 2 i ren form.

### Indkomst og formue — output 2, 3
| ID | Indhold | Geo |
|---|---|---|
| `INDKP106` | Disponibel indkomst | kommune |
| `IFOR32` | Gns. ækvivaleret disponibel indkomst | kommune |
| `INDKF132` | Disponibel familieindkomst | kommune |
| `IFOR41` | Indkomstfordeling | kommune |
| `IFOR22` `IFOR25` | **Decilgrænser** — "hvad skal du tjene for at være i top 10 i din kommune" | kommune |
| `LABY12` | Nettoformue, median | kommune |
| `LABY11` | Nettoformue, 18 år+ | kommune |
| `LABY14` | Negativ nettoformue, andel | kommune |
| `FORMUE12` | Formue | kommune |
| `SBLON2` `SBLON10` | Standardberegnet lønindeks | land |
| `PENFOR11` `PENFOR12` | Pensionsformue, før og efter skat | land |

### Skat — output 4, 5, 8
| ID | Indhold |
|---|---|
| `EJDSK3` | Grundskyld |
| `SKTRYK` | Skattetryk |

### Forbrug — output 2
| ID | Indhold |
|---|---|
| `NKHC021` | Husholdningers forbrug, 15 grupper |
| `NAN3` `NKN3` | Forbrug, disponibel indkomst og opsparing |

### Fjernet fra kataloget
BNP, ledighed, beskæftigelse, bilbestand, detailomsætning, statsgæld, realkreditobligationer, erhvervstillid. De tjener ingen navngiven aflevering og kommer ikke gennem privatøkonomi-porten. Se `outputs.md`.

---

## 4. Folketinget — output 4, 6, 8

OData v3, ingen nøgle. Dansk Æ/Ø/Å skal URL-encodes: `Aktør` → `Akt%C3%B8r`.

```
GET https://oda.ft.dk/api/Sag
GET https://oda.ft.dk/api/Dokument
GET https://oda.ft.dk/api/Akt%C3%B8r
GET https://oda.ft.dk/api/Sagstype        — opslagstabel
GET https://oda.ft.dk/api/Dokumenttype    — opslagstabel
GET https://oda.ft.dk/api/Akt%C3%B8rtype  — opslagstabel (id 1 = Ministerområde)
```

OData-parametre: `$filter`, `$select`, `$orderby`, `$top`, `$expand`, `$inlinecount`.

### Ministerområder — verificeret 2026-11-30

| Aktør-id | Navn | Opdateret |
|---|---|---|
| **21450** | **Skatte- og Vækstministeriet** | 2026-11-27 |
| **2** | **Finansministeriet** | 2026-06-03 |
| 21440 | By-, Land- og Transportministeriet | 2026-10-27 |
| 20983 | Social- og Boligministeriet | 2026-06-03 |
| 20628 | Økonomiministeriet | 2026-06-03 |
| 21464 | Erhvervsministeriet | 2026-08-05 |

**Listen rummer både nuværende og nedlagte ministerier med samme navn og forskellige ID'er** — fx findes `Skatteministeriet` (204) stadig ved siden af `Skatte- og Vækstministeriet` (21450). Brug `opdateringsdato` som indikator, og spørg Champ ved tvivl. Ved regeringsrokade: slå listen op igen frem for at rette i denne fil.

### Hvad du henter
§20-spørgsmål og -svar, udvalgsspørgsmål og -svar, lovforslag, beslutningsforslag, samrådsspørgsmål, aktstykker.

**Filtrér ikke på nøgleord i indtaget.** Læs alt inden for ressortområderne og vurdér bagefter. En nøgleordsliste kan kun finde det, nogen har tænkt på i forvejen.

Brug `opdateringsdato desc` + `kilder/sidst-set.md` til at hente kun det nye.

---

## 5. Øvrige kilder

| Kilde | Tjener | Status |
|---|---|---|
| Høringsportalen — regler i høring | output 4 | Verificér endpoint ved første brug |
| Retsinformation | output 4 | Verificér |
| ECB Data Portal — renter, HICP | output 2, 5 | Verificér |
| Eurostat — internationalt spejl | twist | Verificér |
| De Økonomiske Råd (dors.dk) | output 8, 9 | RSS/web |
| Nationalbankens analyser | output 8 | RSS/web |
| Finans Danmark — boligstatistik, bidragssatser | output 2 | Web |
| Bankøkonomer: Nykredit, Danske, Sydbank, Jyske, AL | output 6, 9 | RSS |
| Mæglerkæder: Home, Nybolig, Danbolig, EDC | output 2, 6 | Web |
| Tænketanke: Cepos, AE-rådet, Kraka, Rockwool | output 8 | RSS |
| Danske medier — konkurrenttjek | twist på alle | RSS |

**Ikke dækket af nogen API, skal hentes manuelt eller fra web:** ejendomsvurderinger (Vurderingsstyrelsen), afdragsfrihed og bidragssatser (Finans Danmark), elpriser (Forsyningstilsynet), liggetider og udbudsmængde (Boligsiden), kommunale grundskyldspromiller (kommunernes budgetter).

De sidste to er ærgerlige, for de er stærke historiegeneratorer. Mangler de, så sig det i stedet for at lade som om tallet findes.
