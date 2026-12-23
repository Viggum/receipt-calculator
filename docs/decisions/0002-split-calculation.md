# 0002 Laskentaytimen toteutus

- Päivä: 2026-12-03
- Tila: Hyväksytty 2026-12-03 (V1:n hyväksynnän yhteydessä)
- Vaihe: V1
- Vaatimukset: A5, EV-03

## Tilanne

A5 edellyttää kaverin osuuden laskemista tarkkana murtolukuna ja yhtä pyöristystä lopussa kohti −∞. Koko ostoksen alennuksen jako (dᵢ = D·bᵢ/B) tuottaa murto-osia, joita ei saa pyöristää riveittäin.

## Päätös

`shared/receipt-core/calc/split.ts`: puhdas funktio `splitReceipt`, joka laskee BigInt-kokonaisluvuilla yhteisellä nimittäjällä 2·B (tai 2 ilman alennusta) ja pyöristää kerran lattiajaolla. Syöte on rivit (laji, summa senteissä, jakovalinta) ja koko ostoksen alennus D.

## Vaihtoehdot

| Vaihtoehto | Hyödyt | Haitat |
| --- | --- | --- |
| **Valittu:** BigInt ja yhteinen nimittäjä | Tarkka ilman ylivuotoriskiä; ei riippuvuuksia | BigInt-arvot muunnetaan tulosteessa takaisin luvuiksi |
| `number`-kokonaisluvut | Yksinkertaisempi | 2·B·aᵢ-tulot voivat ylittää 2⁵³ suurilla syötteillä |
| Murtolukukirjasto | Valmis aritmetiikka | Uusi riippuvuus pieneen tarpeeseen |

## Perusteet

- F = Σ wᵢ·(aᵢ·B + D·bᵢ) / (2·B), wᵢ = 2 (Kokonaan), 1 (Puoliksi), 0 (Poista). Kaikki termit ovat kokonaislukuja, joten F on tarkka; Kaveri = ⌊F⌋, Minä = T − ⌊F⌋.
- Jakoperuste bᵢ = aᵢ alennuskelpoisille ('item') riveille, mukaan lukien Poista-rivit; pullonpalautus ei ole alennuskelpoinen (A5, käyttäjän tarkennus 3.12.2026).
- Tarkka osuus palautetaan murtolukuna (`friendExactCents`), jotta testit voivat tarkistaa ehdon F − 1 < Kaveri ≤ F ilman liukulukuja.

## Virheelliset syötteet

Laskenta ei arvaa, vaan heittää `RangeError`in, kun:

- summa ei ole turvallinen kokonaisluku (myös NaN, ääretön)
- D > 0
- D ≠ 0, mutta alennuskelpoisten rivien summa B ≤ 0 (ei mitään, mihin alennus jaetaan)
- |D| > B (mahdoton kuitti, todennäköisesti tunnistusvirhe; D = −B on sallittu)
- jakovalinta tai rivin laji on tuntematon (ajonaikainen tarkistus tulevaa JSON-syötettä varten)
- pullonpalautuksen summa on positiivinen (A5: palautus on negatiivinen)
- tulos ei mahdu turvallisten kokonaislukujen alueelle.

Negatiiviset tuoterivit ovat sallittuja (esim. erillinen alennusrivi), kunhan B > 0 alennuksen kanssa. Käyttöliittymä (myöhemmin) näyttää virheen käyttäjälle korjattavaksi.

## Täydennys 2026-12-03: ryhmäalennus (V2)

Käyttäjä päätti, että usean rivin yhteinen alennus G jaetaan ryhmän riveille niiden summien suhteessa (A5). Osuudet gᵢ = G·aᵢ/A ovat murtolukuja, joten laskenta siirtyi yhteisestä nimittäjästä yleiseen tarkkaan murtolukuaritmetiikkaan (`calc/rational.ts`, BigInt, supistus gcd:llä):

- eᵢ = aᵢ + gᵢ; koko ostoksen alennuksen jakoperuste on bᵢ = eᵢ ja B = Σ eᵢ alennuskelpoisilla riveillä
- tuoteriville eᵢ + dᵢ = eᵢ·(B + D)/B; pullonpalautus ei saa alennuksia
- F = Σ wᵢ·(arvo), wᵢ = 1, ½ tai 0; T = Σ aᵢ + Σ G + D; yksi pyöristys lopussa.

Ryhmäalennus kirjataan kuitin tasolle (`GroupDiscount`: rivien indeksit ja summa) eikä rivien summiin. Lisävirhesäännöt: ryhmä on tyhjä, viittaa olemattomaan tai muuhun kuin tuoteriviin, sama rivi on kahdessa ryhmässä, G > 0, ryhmän rivien summa A ≤ 0 tai |G| > A.

## Täydennys 2026-12-23: usea henkilö (U1, päätös 0013)

Uusi yleinen funktio `splitAmongPeople` (`calc/split-people.ts`): syötteenä henkilöiden määrä ja jokaisella rivillä niiden henkilöiden indeksit, joille rivi on valittu (tyhjä = jakamatta). Rivin arvo aᵢ + gᵢ + dᵢ lasketaan kuten ennen (`valueRows`, samat virhesäännöt), ja siitä Fₚ = Σ arvo / nᵢ ja U = jakamattomien summa. Muut kuin ensimmäinen saavat ⌊Fₚ⌋, Jakamatta on ⌊U⌋ ja ensimmäinen T − ⌊U⌋ − Σ ⌊Fₚ⌋ (A5).

Kahden hengen `splitReceipt` säilyy ennallaan rajapinnaltaan, mutta se on nyt ohut kääre yleisen funktion päällä: Kokonaan = [kaveri], Puoliksi = [minä, kaveri], Poista = [minä]. Mittaustyökalu (`tools/bench/validate.ts`) ja version 1 sovelluskoodi käyttävät sitä muuttamatta. Sovellus siirtyy yleiseen funktioon U2:ssa.

Lisävirhesäännöt: henkilöiden määrä ei ole positiivinen kokonaisluku, rivin henkilöindeksi ei ole kokonaisluku välillä [0, määrä) tai sama henkilö on rivillä kahdesti.

| Vaihtoehto | Hyödyt | Haitat |
| --- | --- | --- |
| **Valittu:** kahden hengen funktio kääreenä | Yksi laskentasääntö; vanhat 2 hengen testit todistavat yleistyksen samaksi kuin version 1 säännön; mittaustyökalu ei muutu | Kääreen tulos kulkee yleisen funktion kautta (hieman enemmän murtolukulaskentaa, merkityksetöntä) |
| Kaksi erillistä funktiota | Vanha koodi koskematon | Kaksi toteutusta samasta säännöstä, jotka voivat erkaantua |
| Mittaustyökalu suoraan yleiseen funktioon ja `splitReceipt` pois | Vähemmän koodia | Version 1 testit pitäisi kirjoittaa uudelleen; sovellus käyttää vanhaa funktiota U2:een asti |

Testit: `split-people.test.ts` (A5:n usean hengen esimerkit, lisäsäännöt, virhesyötteet) ja `split-people.property.test.ts` (A5:n pakolliset ominaisuudet 1–6 hengellä, ryhmä- ja koko ostoksen alennuksilla, riippumaton rivikohtainen vertailulaskenta; kiinteä siemen). Testien kyky havaita virheitä tarkistettu kolmella tahallisella virheellä (sentit viimeiselle, pyöristys riveittäin, jakamattomat ensimmäiselle): jokainen kaatoi testejä.

## Seuraukset

- Testit: `split.test.ts` (A5:n esimerkit, lisäsäännöt, virhesyötteet) ja `split.property.test.ts` (fast-check, kiinteä siemen, riippumaton BigInt-vertailulaskenta).
- Uusi kehitysriippuvuus fast-check 4.11.0 (suunnitelman B3 mukainen).
