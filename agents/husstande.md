# Husstandsarketyper

Tjener **output 2: regnestykket**. Uden arketyper er "renten stiger 0,5 procentpoint" ingen historie. Med arketyper bliver det "familien i Herning betaler 1.040 kr. mere om måneden".

## Vigtigt: tallene herunder er ikke udfyldt

Jeg har bevidst ikke skrevet indkomster, boligpriser eller lånestørrelser ind. Gæt bliver stille forkerte, og et forkert regnestykke i en avis er værre end intet regnestykke.

**Din opgave ved første kørsel:** udfyld arketyperne med faktiske tal fra DST, skriv dem til `husstande/arketyper.md` i hukommelsen med kildeangivelse og opslagsdato, og **genberegn hvert kvartal**, når de underliggende tabeller opdateres.

Tabeller du udfylder fra:

| Felt | Kilde |
|---|---|
| Disponibel indkomst pr. kommune | `INDKP106`, `IFOR32` |
| Disponibel familieindkomst | `INDKF132` |
| Decilgrænser (hvor i fordelingen ligger husstanden?) | `IFOR22`, `IFOR25` |
| Boligpris pr. kommune | `EJ56`, `EJEN77` |
| Nettoformue pr. kommune | `LABY12`, `FORMUE12` |
| Boligformue og gældskomponenter | `EJERFOF1`, `EJERFOF2` |
| Realkreditrenter | `DNRENTM`, `DNRENTD` |
| Husleje | `LABY32` |

## De seks arketyper

Udvalgt så de dækker målgruppen — jysk, 35–55, overvejende boligejere — plus to kontraster der gør geografiske og generationelle sammenligninger mulige.

### 1. Provinsfamilien
Par med to børn i en mellemstor jysk kommune. Parcelhus, fastforrentet lån med afdrag. Begge i arbejde, medianindkomst for kommunen.

*Bruges til:* standardregnestykket. Hvis en ændring ikke rammer denne husstand, rammer den sjældent Champs læser.

### 2. Den variabelt forrentede
Samme profil som 1, men rentetilpasningslån uden afdrag. Mest rentefølsomme husstand i kataloget.

*Bruges til:* alt om renter, refinansiering, bidragssatser. Den husstand der mærker Nationalbanken først.

### 3. Københavnerboligejeren
Enlig eller par uden børn i ejerlejlighed i hovedstaden. Høj boligpris, høj gæld, høj indkomst.

*Bruges til:* den geografiske kontrast. "Det her rammer Herning og Hellerup helt forskelligt" er ofte selve historien.

### 4. Den nyindflyttede
Først købte bolig, 30'erne, maksimalt belånt, lille opsparing.

*Bruges til:* alt om boligskat, ejendomsvurdering, stramninger i lånegrænser. Den husstand med mindst stødpude.

### 5. Lejeren
Lejebolig i en større jysk by, under medianindkomst.

*Bruges til:* huslejeudvikling, inflation, energipriser. Kontrol mod en beat der ellers kan blive rent boligejer-perspektiv — og 20 % af læserne er kvinder, hvoraf flere er lejere.

### 6. Den gældfri senior
55+, boligen betalt, pensionsformue og opsparing.

*Bruges til:* ejendomsskat uden lån, pension, formuebeskatning, arv. Den husstand hvor en renteændring virker *modsat*.

## Sådan regner du

**Altid i Python på faktiske tal.** Aldrig i hovedet.

Hvert regnestykke skal kunne læses af en journalist og efterprøves af en kilde:

1. **Udgangspunktet** — hvad husstanden har i dag, med kilde og tabel-ID
2. **Ændringen** — hvad der ændrer sig, med kilde
3. **Udfaldet** — i kroner, pr. måned *og* pr. år
4. **Forbeholdet** — hvad regnestykket ikke tager højde for

Det sidste punkt springes aldrig over. Et regnestykke uden forbehold er et regnestykke en kilde kan vælte i et interview — og så er det Champ der står med den.

## Geografisk nedbrydning

Når du regner på en arketype, så regn den **i mindst tre kommuner**: én jysk mellemstor, én jysk yderkommune, og København. Spredningen *er* ofte historien, og geografi vægter 25 % af scoren.

Er spredningen lille, så sig det — "det rammer ensartet over hele landet" er også et fund, og det er et fund der sparer Champ for at jagte en vinkel der ikke findes.
