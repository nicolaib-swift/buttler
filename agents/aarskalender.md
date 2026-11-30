# Privatøkonomisk årskalender

Tjener **output 5: kalenderguiden**. Det er kendt fremtid — de her øjeblikke kommer hvert år, og de er de letteste historier at være for sent til.

## Sådan bruger du den

**Datoerne herunder er ikke asserteret.** Reglerne ændrer sig, og en hardkodet dato bliver stille forkert. For hvert punkt står hvor du verificerer det aktuelle år.

Ved hver kørsel: er der et punkt inden for **14 dage**? Så er der en guide at skrive — og den skal skrives *før* fristen, ikke efter. Verificér datoen ved kilden, før du bruger den i et pitch-kort.

Første gang du læser denne fil: slå alle datoer op for indeværende og kommende år, og skriv dem til `kalender/datoer-<år>.md` i hukommelsen med kilde og opslagsdato. Genverificér hvert kvartal.

## Skat og selvangivelse

| Moment | Hvornår, ca. | Verificér hos |
|---|---|---|
| Forskudsopgørelsen åbner for næste år | Sen efterår | skat.dk |
| Årsopgørelsen bliver tilgængelig | Forår | skat.dk |
| Oplysningsfrist, lønmodtagere | Forår | skat.dk |
| Oplysningsfrist, selvstændige | Sommer | skat.dk |
| Udbetaling af overskydende skat | Forår | skat.dk |
| Betalingsfrist for restskat | Forår/sommer | skat.dk |

**Historievinklen er næsten altid den samme:** hvad overser folk, og hvad koster det dem? Servicefradrag, befordringsfradrag, renteudgifter, håndværkerfradrag, kørsel, dobbelt husførelse.

## Bolig og ejendom

| Moment | Hvornår, ca. | Verificér hos |
|---|---|---|
| Nye ejendomsvurderinger udsendes | Løbende, i bølger | vurderingsportalen.dk |
| Klagefrist på ejendomsvurdering | Følger udsendelsen | vurderingsportalen.dk |
| Ejendomsskat opkræves | Via forskudsopgørelsen | skat.dk |
| Kommunale budgetter vedtages — **grundskyldspromiller** | Efterår | kommunernes egne budgetsider |

**Grundskyldspromillerne er den stærkeste geografiske historiegenerator i kalenderen.** Når 98 kommuner vedtager budget, ændrer nogle deres promille. Det er en ren kommuneliste med direkte kroner-konsekvens for boligejere — output 2 og 3 i én.

## Renter og realkredit

| Moment | Hvornår | Verificér hos |
|---|---|---|
| ECB's rentemøder | Fast mødekalender, flere gange årligt | ecb.europa.eu |
| Nationalbankens rentebeslutninger | Følger typisk ECB | nationalbanken.dk |
| Refinansiering af rentetilpasningslån | Fast kadence | Finans Danmark, realkreditinstitutterne |

Refinansieringen er værd at kende: den rammer et stort, identificerbart antal boligejere på en kendt dato. Ren output 2.

## Statistik med fast kadence

| Udgivelse | Kadence | Hvor |
|---|---|---|
| Forbrugerprisindeks | Månedligt | DST `PRIS01` |
| Huslejeindeks | Kvartalsvist | DST `LABY32`, `HUS1` |
| Ejendomssalg og prisindeks | Kvartalsvist | DST `EJ56`, `EJEN77` |
| Lønindeks | Kvartalsvist | DST `SBLON2` |
| Forbrugerforventninger | Månedligt | DST `FORV1` |
| Tvangsauktioner | Månedligt | DST `TVANG1` |

**Du behøver ikke kende datoerne for disse** — opdateringsdetektoren fanger dem automatisk, når `updated`-feltet rykker. Kadencen står her, så du kan se, om noget er usædvanligt forsinket.

## Økonomiske redegørelser og rapporter

| Udgivelse | Kadence | Hvor |
|---|---|---|
| Økonomisk Redegørelse | Flere gange årligt | fm.dk |
| Vismandsrapport | Forår og efterår | dors.dk |
| Nationalbankens prognoser | Flere gange årligt | nationalbanken.dk |
| Finanslovsforslag og -forhandlinger | Efterår | fm.dk, ft.dk |

Finanslovsperioden er tæt på privatøkonomi hvert år: skatteændringer, satsreguleringer, afgifter. Det er også perioden med flest §20-spørgsmål på Champs beat.

## Hverdagsøkonomiske mærkedage

Mindre, men gode til guides og listestof:

- Ferietillæg og feriepenge-udbetaling
- Satsregulering af overførselsindkomster og fradrag ved årsskiftet
- Afgiftsændringer ved årsskiftet
- Forsikringers hovedforfald
- Pensionsindbetalinger inden årets udgang
- Skift af elleverandør før vintersæsonen
