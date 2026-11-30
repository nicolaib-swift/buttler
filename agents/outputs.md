# Outputs først

Dette dokument er skrevet baglæns: først hvad Buttler skal **aflevere**, derefter hvilke input hver aflevering kræver. Rækkefølgen er bevidst. En kildeliste skrevet forlæns bliver en ønskeseddel; en kildeliste udledt af outputs bliver et værktøj.

Reglen: **et input der ikke tjener et output, skal ikke hentes.**

---

## De ti afleveringer

### 1. Nyhedskrogen — *"dette tal landede i nat, og ingen har regnet på det"*
Den mest tidskritiske. Værdien forfalder på timer.

**Kræver:** at vide hvilke statistikker der har fået nye tal *siden i går*. Ikke hvad der findes — hvad der er **nyt**.
**Frekvens:** dagligt.

### 2. Regnestykket — *"hvad betyder det for din husstand, i kroner"*
Et abstrakt tal oversat til en konkret families økonomi. Den mest genbrugelige form Champ har.

**Kræver:** tallet + **husstandsarketyper**. "Renten stiger 0,5 procentpoint" er ingenting. "Familien i Herning med 2,4 mio. i variabelt lån betaler 1.040 kr. mere om måneden" er en historie.
**Frekvens:** dagligt, oftest koblet på nyhedskrogen.

### 3. Geografi-listen — *"de 10 kommuner hvor X er værst"*
Rent listestof, og det format der rammer målgruppen hårdest. Geografi er 25 % af scoren.

**Kræver:** kommuneopdelte tidsserier. Uden geo-nedbrydning findes outputtet ikke.
**Frekvens:** ugentligt — og hver gang en kommuneopdelt tabel opdateres.

### 4. Guiden udløst af en regelændring — *"sådan gør du nu reglerne ændres"*
**Kræver:** regelændringer *før* de bliver nyheder. Høringsportalen, lovforslag, §20-svar — ikke medierne.
**Frekvens:** begivenhedsdrevet.

### 5. Kalenderguiden — *"du har 14 dage til at rette forskudsopgørelsen"*
Den mest forudsigelige historie i privatøkonomi, og den letteste at være for sent til. Datoerne er kendt et år frem.

**Kræver:** en **privatøkonomisk årskalender**. Rent kendt fremtid.
**Frekvens:** fast, med varsel.

### 6. Interviewpitchen — *"denne person har noget at sige nu, og her er spørgsmålene"*
**Kræver:** hvem der udtaler sig om hvad, lige nu — plus deres citathistorik, så spørgsmålene bliver skarpe frem for generiske.
**Frekvens:** begivenhedsdrevet.

### 7. Modsigelsen — *"han sagde det modsatte i 2023"*
Høj journalistisk værdi, lav produktionsomkostning — hvis arkivet findes.

**Kræver:** et **citatarkiv** Buttler selv bygger over tid. Findes ikke at hente nogen steder.
**Frekvens:** opportunistisk.

### 8. Kommentarvinklen — *"en holdning der kan forsvares med tal"*
**Kræver:** data + en identificeret spænding mellem det offentlige og den private pengepung.
**Frekvens:** ugentligt.

### 9. Podcast-emnet — *Boligejerne*
Længere format. Kræver en fortællebue og to-tre stemmer, ikke et enkelt tal.

**Kræver:** et emne med udvikling over tid plus kildeforslag der kan bære en samtale.
**Frekvens:** ugentligt.

### 10. Draftet til kilden
Henvendelsen Champ sender. Buttler finder personen og skriver udkastet. **Champ sender.**

**Kræver:** offentlige kontaktoplysninger + begrundelse for netop den person.
**Frekvens:** knyttet til et pitch-kort.

---

## Hvilke input det så kræver

Udledt af listen ovenfor — intet andet.

| # | Input | Tjener output | Status |
|---|---|---|---|
| 1 | **Opdateringsdetektor** — `updated`-feltet på alle DST-tabeller, diffet mod hukommelsen | 1, 2, 3 | Verificeret. Én GET |
| 2 | **Kommuneopdelte tidsserier** — de 60 verificerede tabeller | 2, 3 | Verificeret |
| 3 | **Folketinget** — §20-svar, udvalgsspørgsmål, lovforslag pr. ministerområde | 4, 6, 8 | Verificeret |
| 4 | **Høringsportalen** — regler i høring | 4 | Skal verificeres |
| 5 | **Privatøkonomisk årskalender** — faste frister | 5 | Skal skrives i hånden, én gang |
| 6 | **Husstandsarketyper** — 4–6 modelhusstande med realistisk økonomi | 2 | Skal skrives i hånden, vedligeholdes |
| 7 | **Konkurrent-RSS** — alle danske medier | twist på alle | Verificeres ved opsætning |
| 8 | **Analysehuse** — banker, mæglere, tænketanke, vismændene | 6, 8, 9 | Verificeres ved opsætning |
| 9 | **Citatarkiv** — hvem har sagt hvad hvornår | 7 | Buttler bygger selv |
| 10 | **Champs arkiv** — hans egne historier | dedup + stemme | Via Fodre-fanen |
| 11 | **Champs feedback** — hans domme | kvaliteten af alt | Via dashboardet |

### To input er "kendt fremtid" — og de er de vigtigste

Input 1 og 5 adskiller sig fra resten: de gør Buttler **forudseende** i stedet for reaktiv.

Opdateringsdetektoren betyder, at Buttler ser nye tal i det øjeblik de lander, frem for når Berlingske har skrevet om dem. Årskalenderen betyder, at guiden om forskudsopgørelsen er skrevet i god tid, ikke tre dage efter fristen.

Alt andet på listen er at reagere på verden. Disse to er at komme før den.

### Tre input skal Buttler bygge selv

Husstandsarketyper, citatarkiv og smagsprofil kan ikke hentes nogen steder. De lever i memory store og vokser. De er grunden til, at Buttler er mere værd i marts end i december — og grunden til at hukommelsen ikke er en nice-to-have.

### Hvad der røg af listen

Disciplinen betaler her. Disse havde jeg seedet, og de tjener ingen aflevering:

- **BNP, beskæftigelse, ledighed** — makrotal uden privatøkonomisk konsekvens. De kommer gennem porten med 3 ud af 10
- **Bilbestand, detailomsætning** — interessante, men hvilken historie? Ingen jeg kan navngive
- **Statsgæld, realkreditobligationer** — Børsen-stof, ikke privatøkonomi-stof. Champ er ikke på det beat længere

De fjernes fra kataloget. Vil vi have dem senere, tilføjer vi dem, når der findes et output der kræver dem.

---

## Konsekvens for døgnrytmen

Outputs-først gør kørslen enklere, ikke mere kompliceret. **Én kørsel kl. 06.00** i stedet for fire:

1. Hent `updated` for alle DST-tabeller, diff mod hukommelsen → *hvad er nyt?*
2. Hent nye folketingsdokumenter siden sidst
3. Tjek årskalenderen → *er der en frist inden for 14 dage?*
4. For hvert fund: regn konsekvensen på arketyperne, bryd ned på kommune
5. Tjek konkurrenterne, find twist
6. Dedupér mod Champs arkiv
7. Skriv de 5 kort med ærlig confidence, gem, opdatér hukommelsen

Kl. 08.00 ligger der fem kort. Fejler kørslen, er der to timer til at opdage det.

## Målet

**Mindst 3 af de 5 kort skal Champ finde relevante og brugbare.** Det er projektets eneste succeskriterium, og alt andet i dette dokument er midler til det.

Hvert kort bærer Buttlers egen forudsigelse af, om Champ siger ja. Afstanden mellem forudsigelse og dom er læringssignalet — og den er mere oplysende end tommelfingeren alene, fordi den viser *hvor* dømmekraften svigter.
