# 0013 Versio 2: useampi henkilö, yhden sivun laskelma ja rajaus ennen tunnistusta

- Päivä: 2026-12-23
- Tila: Hyväksytty 2026-12-23 (käyttäjä)
- Vaihe: Versio 2 (U0–U5)
- Vaatimukset: A1, A2, A3, A5, VR-02, VR-03, VR-09–VR-17

## Tilanne

S6:n lopputesti iPhonella oli seuraavana, mutta käyttäjä päätti 23.12.2026 muuttaa ennen sitä sovelluksen rakennetta, toiminnallisuutta ja ulkoasua. Visuaaliset ideat ovat kansiossa `design-ideas/` (paikallinen). Luonnoksista otetaan vain osa ideoista.

Käyttäjän toiveet:

- Kuitti jaetaan useammalle henkilölle. Henkilöt lisätään helposti nimellä, ilman kuvia.
- Henkilöä napauttamalla valitaan hänen tuotteensa. Jos tuote valitaan usealle, sen hinta jaetaan heidän kesken.
- Tuotteen tietoja korjataan tuotteen omasta alasvetovalikosta.
- Yhteenveto on samalla sivulla, ei erillisiä yhteenveto- tai vahvistusnäkymiä.
- Kuittikuva sommitellaan ja rajataan ennen tunnistusta.
- Ulkoasu on modernimpi.

## Päätös

Tuote jaetaan tasan niiden henkilöiden kesken, jotka on valittu sille. Tuote, jota ei ole valittu kenellekään, näytetään omana Jakamatta-rivinään. Osuudet pyöristetään kukin kerran alaspäin, ja listan ensimmäinen (oletuksena "Minä") maksaa ylimääräiset sentit (A5 yleistettynä; tarkennettu U0:ssa, ks. alla). Kaikki tehdään yhdellä sivulla. Kuvan valinnan jälkeen avautuu rajausnäkymä. Ulkoasu hyväksytään klikattavalla mallilla ennen toteutusta.

## Käyttäjän valinnat 23.12.2026

| Kysymys | Valinta |
| --- | --- |
| Tuote, jota ei ole valittu kenellekään | Kuuluu käyttäjälle, ja yhteenveto näyttää "N tuotetta jakamatta" (muutettu U0:ssa, ks. alla) |
| Nimien muistaminen | Nimet ovat vain laskelmassa ja poistuvat sen mukana (enintään 24 h); pysyvää nimilistaa ei ole |
| Kamera | iOS:n oma kamera tai kuvavalinta kuten nyt, sitten rajausnäkymä; ei sovelluksen omaa kameranäkymää |
| Ulkoasu | Ensin klikattava HTML-malli, joka hyväksytään ennen toteutusta |
| Rajaukset (A2) | Kuittihistoria, ryhmät, profiili, saldot usean kuitin yli, maksulinkit ja jakaminen jäävät edelleen pois |

## Tarkennukset U0:ssa (23.12.2026, käyttäjän päätökset mallin pohjalta)

Ne korvaavat yllä olevan ehdotuksen siltä osin kuin ne eroavat siitä. Vaatimukset (A1, A3, VR-09, VR-09a, VR-13, VR-14, A5) on päivitetty näiden mukaan.

- **Ei "Sinä"-henkilöä eikä maksajaa.** Kaikki henkilöt ovat nimettyjä ja tasavertaisia. Kokeiltu ja hylätty välivaihe oli maksaja, jolle muut maksavat. Käyttäjän perustelu: oikeassa käytössä kaikki tietävät, kuka maksoi; oleellista on nähdä kaikkien osuudet.
- **Laskelma alkaa henkilöllä "Minä".** Nimen voi muuttaa laskelmakohtaisesti, eikä sitä tallenneta laskelman ulkopuolelle.
- **Ylimääräiset sentit maksaa listan ensimmäinen** (oletuksena "Minä"); muiden osuudet pyöristetään alaspäin. Sama kuin aiempi sääntö "ylimääräisen sentin maksan minä", joten kahden hengen tulos ei muutu. Hylätty vaihtoehto: suurimman jäännöksen menetelmä (sentit niille, joiden tarkka osuus on lähimpänä seuraavaa senttiä).
- **Jakamattomat tuotteet omana Jakamatta-rivinään** yhteenvedossa (summa ja määrä). Osuudet ja Jakamatta yhteensä ovat kuitin summa. Hylätty vaihtoehto: jakamattomat listan ensimmäiselle.
- **Yhteenveto ei näytä, kuka maksaa kenelle,** eikä nimiä taivuteta.

## Vaihtoehdot

| Vaihtoehto | Hyödyt | Haitat |
| --- | --- | --- |
| **Tasajako valituille (ehdotus)** | Ei säädettävää; 3 henkeä hoituu itsestään; kaksi henkeä toimii kuten nyt | Epätasainen jako (esim. 2:1) ei onnistu |
| Prosentit tuotekohtaisesti (luonnos A) | Joustava | Paljon napautuksia; prosenttien pitää summautua 100:aan; pyöristys monimutkaistuu |
| Osuuskerroin (esim. 2 osaa) | Joustava ja silti yksinkertainen | Lisää käyttöliittymää tarpeeseen, jota ei ole vielä ilmennyt. Voidaan lisätä myöhemmin samaan tietomalliin. |

| Vaihtoehto | Hyödyt | Haitat |
| --- | --- | --- |
| **iOS:n kamera + rajausnäkymä (ehdotus)** | Paras kuvanlaatu; yksinkertainen; sama polku kuvakirjastolle ja kuvakaappauksille | Kehystä ei näy kuvatessa |
| Oma kameranäkymä (luonnokset) | Kehys ohjaa kuvaamista | Selvästi työläämpi; kameran lupien käytös kotinäytön PWA:ssa pitäisi selvittää ja testata erikseen |

## Vaatimusmuutokset (viety REQUIREMENTS.md:hen 23.12.2026)

**A1:** "minun ja yhden kaverin kesken" → "minun ja yhden tai useamman henkilön kesken". Tulos näyttää, mitä kukin maksaa minulle.

**A2:**

- Kohta "henkilölistaa tai nimien syöttämistä" korvataan kohdalla "pysyvää henkilölistaa; nimet syötetään laskelmaan ja ne poistuvat sen mukana".
- Kohta "prosenttiosuuksia tai useamman kuin kahden henkilön jakoa" korvataan kohdalla "prosenttiosuuksia tai epätasaisia osuuksia; tuote jaetaan sille valittujen henkilöiden kesken tasan".
- Kuittihistoria, saldot sekä jakaminen ja maksut pysyvät ennallaan.

**A3:** Ulkoasun kuvaus päivitetään hyväksytyn mallin mukaan (U0). Suomi sekä tumma ja vaalea tila järjestelmän mukaan säilyvät.

**A4:**

| ID | Uusi vaatimus |
| --- | --- |
| VR-02 | Kuvan valinnan jälkeen avautuu rajausnäkymä, ja tunnistus alkaa Tunnista-painikkeesta. PDF ohittaa rajauksen. |
| VR-03 | Rajausnäkymässä on neljä vedettävää kulmaa (perspektiivin oikaisu) ja 90° kääntö. Kuvan voi rajata uudelleen ja tunnistaa uudestaan, kun kuva on vielä muistissa. |
| VR-09 | Laskelmassa ovat aina käyttäjä ("Sinä") ja ne henkilöt, jotka käyttäjä lisää nimellä. Henkilön voi lisätä, nimetä uudelleen ja poistaa. Samaa nimeä ei voi olla kahdesti. |
| VR-09a | Henkilön napautus avaa valintatilan, jossa napautetaan hänen tuotteensa. Tuotteen alasvetovalikossa voi valita samat henkilöt. Tuote jaetaan valittujen kesken tasan. Tuote, jota ei ole valittu kenellekään, on käyttäjän oma, ja jakamattomien tuotteiden määrä näytetään. |
| VR-10 | Pikatoiminnot: Jaa kaikki kaikille tasan, Tyhjennä jako, Tyhjennä laskelma. |
| VR-11 | Pikatoiminnot muuttavat vain jakoa; käsin tehdyt korjaukset ja lisätyt tuotteet säilyvät. |
| VR-12 | Henkilön poiston ja pikatoiminnot voi perua (Kumoa). Kun henkilö poistetaan, hän poistuu tuotteiltaan. |
| VR-13 | Yhteenveto on samalla sivulla tuotteiden kanssa ja päivittyy heti: kuitin summa, jokaisen henkilön osuus ja jakamattomien tuotteiden määrä. Erillisiä yhteenveto- tai vahvistusnäkymiä ei ole. |
| VR-14 | Tärkein tieto on se, mitä kukin muu maksaa käyttäjälle. Negatiivinen osuus näytetään muodossa "Maksat Mikalle X €". |
| VR-06 | Tarkennus: tuotteen tiedot muokataan tuotteen omassa alasvetovalikossa samalla sivulla. |
| VR-15–VR-17 | Ennallaan; tallennettavaan laskelmaan kuuluvat myös henkilöiden nimet. |

**A5, kaverin osuus yleistettynä:**

- Henkilön p tarkka osuus on Fₚ = Σ (aᵢ + dᵢ) / nᵢ niiltä riveiltä i, joille p on valittu. nᵢ on rivin i valittujen henkilöiden määrä.
- Muut henkilöt maksavat ⌊Fₚ⌋.
- Käyttäjä maksaa T − Σ ⌊Fₚ⌋.
- Ryhmäalennukset, koko ostoksen alennus ja pullonpalautus jaetaan kuten nyt.

Kahden hengen tapauksessa tulos on täsmälleen sama kuin nykyisessä säännössä: Kokonaan = vain kaveri, Puoliksi = Sinä ja kaveri, Poista = vain Sinä. Nykyiset esimerkit pysyvät siis testitapauksina.

Ominaisuustestit:

- Osuuksien summa on aina T.
- Jokaiselle muulle pätee Fₚ − 1 < osuus ≤ Fₚ.
- Kun mitään ei ole jaettu, muut maksavat 0.
- Kun kaikki tuotteet on valittu yhdelle muulle henkilölle, hän maksaa T.
- Kun kaikki tuotteet on valittu kaikille n:lle, jokainen muu maksaa ⌊T/n⌋, ja käyttäjä maksaa loput (enintään n − 1 senttiä yli tarkan osuutensa).

## Vaiheet (viety APP_IMPLEMENTATION_PLAN.md:hen, C10)

Jokaisen vaiheen lopussa ajetaan testit, tyyppitarkistus ja koonti sekä code-reviewer. Sen jälkeen päivitetään PROGRESS.md ja odotetaan käyttäjän hyväksyntää.

1. **U0 Ulkoasumalli.** Klikattava HTML-malli kiinteällä esimerkkidatalla, ei tunnistusta. Mukana:
   - laskelmasivu: henkilörivi, tuotelista ja alasvetovalikko, henkilön valintatila ja kiinteä yhteenveto
   - rajausnäkymä
   - vaalea ja tumma tila.

   Malli on paikallinen (`design-ideas/`), ja iPhonella sitä katsotaan kehityspalvelimen kautta lähiverkossa. Valmis, kun käyttäjä hyväksyy ulkoasun. Sen jälkeen A3 ja C4 päivitetään.
2. **U1 Laskentaydin usealle henkilölle.** Uusi yleinen funktio (`shared/receipt-core/calc/`) sekä A5:n esimerkki- ja ominaisuustestit. Nykyistä kahden hengen funktiota käyttää myös mittaustyökalu (`tools/bench/validate.ts`); U1:ssä ratkaistaan, toteutetaanko se yleisen funktion avulla. Valmis, kun kaikki uudet ja vanhat laskentatestit menevät läpi.
3. **U2 Laskelman tila ja tallennus.**
   - Henkilöt sekä rivien henkilövalinnat.
   - Pikatoiminnot ja kumoaminen.
   - Tallennusmuodon versio 2. Vanhan muodon laskelmaa ei muunneta vaan se poistetaan: se on enintään 24 tuntia vanha.

   Valmis, kun VR-09–VR-17:n säännöt on katettu testeillä.
4. **U3 Laskelmasivu.** Uusi ulkoasu mallin mukaan: henkilörivi, valintatila, alasvetovalikko ja kiinteä yhteenveto. Nykyinen tarkistus- ja jakonäkymä korvataan. Valmis, kun kolmen hengen kuitti jaetaan iPhonella kotinäytöltä ja tulos vastaa laskentaytimen testejä.
5. **U4 Rajaus ennen tunnistusta.** Tämä korvaa siirretyn S5:n.
   - Rajausnäkymä: kulmat ja kääntö.
   - Perspektiivin oikaisu puhtaana funktiona Nodessa testattuna.
   - Uudelleenrajaus laskelmasivulta.

   Valmis, kun vinossa kuvattu kuitti rajataan ja tunnistetaan iPhonella ja 12 Mpx:n kuva ei kaada sovellusta.
6. **U5 Viimeistely ja lopputesti.** S6:n lopputesti uudella versiolla: vähintään 10 kuittia koko polku läpi ilman kaatumisia. Lisäksi tehdään repositoriosiirron R4 (uudelleenasennus iPhonelle). Valmis, kun käyttäjä hyväksyy sovelluksen käyttöön.

## Perusteet

- Tasajako valituille vastaa käyttäjän ehdotusta ja on yksinkertaisin tapa, jossa kolmen hengen jako ei vaadi säätöä. Laskenta pysyy kokonaislukuina ja tarkkoina murtolukuina, ja pyöristys tehdään kerran per henkilö.
- Jakamaton tuote kuuluu käyttäjälle. Näin unohdettu tuote ei koskaan siirry toisen maksettavaksi, ja käyttäjä maksaa myös pyöristyssentit, kuten nyt.
- Malli ennen toteutusta, koska luonnokset vastasivat toiveita vain osittain. Ulkoasun muutokset ovat halvimpia ennen koodia.

## Seuraukset

- S6 (lopputesti) ja R4 siirtyvät vaiheeseen U5. Toteutettu S0–S4 jää pohjaksi: tunnistus, tarkistuksen säännöt, tallennuksen 24 h ja PWA-rakenne säilyvät.
- Uusia riippuvuuksia ei tarvita. Jos laskelmasivun koodi monimutkaistuu ilman kehystä, Preactista kysytään lupa erikseen (C9 kohta 2).
- Tallennettu laskelma sisältää nimiä (henkilötietoa) enintään 24 tuntia ja vain laitteella. Lokiin ei kirjata nimiä.
- Mittaustyökalun käyttämä kahden hengen laskenta säilyy toimivana.
