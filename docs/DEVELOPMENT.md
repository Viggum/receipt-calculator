# Kehitys, testaus ja julkaisu

Kehittäjän ohjeet. Projektin esittely ja Kuittilaskurin käyttö: [README](../README.md). Tilanne: [PROGRESS.md](../PROGRESS.md) · Vaatimukset: [REQUIREMENTS.md](REQUIREMENTS.md) · Sovelluksen suunnitelma: [APP_IMPLEMENTATION_PLAN.md](APP_IMPLEMENTATION_PLAN.md) · Prototyypin suunnitelma: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · Päätökset: [decisions/](decisions/)

## Rakenne

```text
receipt-calculator/       Kuittilaskurin sivu ja koodi (/receipt-calculator/receipt-calculator/)
receipt-lab/              Kuittitestin sivu ja koodi (/receipt-calculator/receipt-lab/)
public/<sovellus>/        sovelluksen kiinteät tiedostot: manifest, sw.js, kuvakkeet
public/models/            tunnistusmallit, yhteiset; kukin sovellus tallentaa ne omaan välimuistiinsa
shared/pwa/               service workerin rekisteröinti, tallennustilan diagnostiikka, PWA-testit
shared/ui/                yhteiset tyylit (vaalea ja tumma tila)
shared/receipt-core/      tunnistus- ja laskentaydin (selain ja Node)
shared/receipt-browser/   selainpuolen tunnistus: työsäie, PDF, mallivarasto, loki (receipt-lab, receipt-calculator)
tools/icons/              kuvakkeiden generointi
tools/bench/              mittaustyökalu ja vastausten tarkistussivut
testdata/                 oikeat kuitit, AINA versionhallinnan ulkopuolella
.github/workflows/        julkaisu GitHub Pagesiin
```

Repositorion juuressa ei ole sivua. Sovellusportaali on oma repositorionsa [Viggum/pwa-apps](https://github.com/Viggum/pwa-apps) (<https://viggum.github.io/pwa-apps/>).

Rakenteen perustelut: [päätös 0001](decisions/0001-repository-and-pwa-structure.md) ja [päätös 0012](decisions/0012-portal-and-apps-in-own-repositories.md).

## Komennot

| Komento | Tekee |
| --- | --- |
| `npm ci` | Asentaa riippuvuudet lukkotiedoston mukaan |
| `npm run dev` | Kehityspalvelin: <http://localhost:5173/receipt-calculator/receipt-calculator/> (service worker ei käytössä) |
| `npm test` | Yksikkötestit (Vitest) |
| `npm run typecheck` | TypeScript-tarkistus |
| `npm run build` | Tyyppitarkistus ja tuotantokoonti hakemistoon `dist/` |
| `npm run preview` | Tuotantokoonnin esikatselu: <http://localhost:4173/receipt-calculator/receipt-calculator/> (service worker käytössä) |
| `npm run icons` | Generoi sovellusten kuvakkeet uudelleen |
| `npm run models` | Lataa tunnistusmallit ja kielidatan kansioon `models/` ja tarkistaa niiden SHA-256-summat |
| `npm run recognize -- --method M1 --run <ajo>` | Ajaa tunnistuksen (M1 PaddleOCR, M2 Tesseract, M4 liitetty teksti, M5 PDF) kuitteihin ja tallentaa tulokset kansioon `testdata/runs/<ajo>/` (ks. alla) |
| `npm run bench -- --run <ajo>` | Mittaa ajon tulokset oikeita vastauksia vasten (ks. alla) |
| `npm run review` | Tekee vastausten tarkistussivut kansioon `testdata/review/` |
| `npm run import-lab -- --file <vienti.json> --run <nimi>` | Purkaa Kuittitestin (iPhone) viennin ajoiksi `testdata/runs/<nimi>-1/`, `-2/`… mittausta varten (ks. "Testaus iPhonella") |

## Paikallinen kehitys

Vaatimukset: Node.js 24 LTS (`.nvmrc`), npm, Git.

```sh
npm ci
npm run dev
```

Avaa <http://localhost:5173/receipt-calculator/receipt-calculator/> tai `…/receipt-lab/`. Sovellusten alalaidan portaalilinkki (`/pwa-apps/`) toimii vain julkaistussa versiossa. Kehityspalvelimella CSP sallii lisäksi sisäiset tyylit, koska Vite syöttää CSS:n niin; tuotantokoonnissa CSP on täsmälleen sivun mukainen.

## Testaus tietokoneella

```sh
npm test
npm run build
npm run preview
```

Service workerin, päivitysilmoituksen ja välimuistien toimintaa voi kokeilla vain esikatselussa (`npm run preview`), ei kehityspalvelimella. Selaimen kehitystyökaluissa (Application → Service workers / Cache storage) näkyy, että kummallakin sovelluksella on oma service worker ja omat välimuistinsa.

### Testiaineisto ja mittaus

Kaikki kuitteihin liittyvä on paikallisessa kansiossa `testdata/`, joka ei koskaan mene GitHubiin (TS-06):

```text
testdata/receipts/        kuittien kuvat ja PDF:t
testdata/answers/<id>.json  oikeat vastaukset (muoto: tools/bench/answer.ts)
testdata/runs/<ajo>/      tunnistusajon tulokset, yksi <id>.json kuittia kohden
testdata/reports/         mittausraportit
testdata/livetext/        Live Text -tekstit kuvakuiteista, <id>.txt (M4; ohje kansion README:ssä)
testdata/review/          vastausten tarkistussivut
```

**Vastausten tarkistus:** `npm run review` ja avaa `testdata/review/README.md` VS Codessa esikatseluna (Ctrl+Shift+V). Jokaisella sivulla on kuitti ja luetut rivit rinnakkain sekä tarkistettavat kohdat. Kun vastaus täsmää kuittiin, muuta sen JSON-tiedostossa `"verified": false` → `true`. Vain tarkistettuja vastauksia käytetään mittauksissa.

**Tunnistusajo:** `npm run recognize -- --method M1 --run <ajo> [--set dev|test|all]`. M1 (PaddleOCR) ja M2 (Tesseract) tunnistavat kuvakuitit ja vaativat ensin mallit (`npm run models`, noin 25 Mt, ei versionhallintaan). M5 lukee PDF-kuittien tekstikerroksen, M4 kansion `testdata/livetext/` tekstit. Esikäsittelyn ja M1:n kokeiluvalitsimet (oletukset: päätös 0007), esimerkiksi `--max-side <px>`, `--min-short-side <px>`, `--max-pixels <n>`, `--contrast`, `--gray`, `--binarize`, `--deskew`, `--auto-crop`, `--det-max-width`, `--strip-height`; M2:lle `--dpi <n>`. Valitsimet ja käytetyt asetukset tallentuvat ajon tiedostoon `_timings.json`; luettelo: `tools/bench/recognize-cli.ts`. Konsoliin ei tulosteta tuotenimiä, ja testijoukosta tulostetaan vain koostetut luvut. Yksittäisen kuitin virhe ei keskeytä ajoa.

**Mittaus:** `npm run bench -- --run <ajo> [--set dev|test|all] [--include-unverified] [--tag <merkintä>]`. `--tag` rajaa mittauksen merkinnän mukaan (esim. `--tag pdf-text`), ja se on sallittu vain kehitysjoukolle. Oletuksena kehitysjoukko (`dev`). Testijoukosta raportoidaan vain koostetut luvut, jotta tunnistusta ei viritetä sen mukaan. `--run truth` vertaa vastauksia itseensä ja todentaa, että työkalu toimii: rivi- ja kenttämittareiden pitää olla 100 %, ja loppusumman täsmäys näyttää, kuinka moni vastaus summautuu kuittiin tulostettuun loppusummaan. Mittarit ja niiden määritelmät: suunnitelman kohta B5; tulokset lukumäärinä ja 95 %:n luottamusvälein (Wilson).

## Testaus iPhonella

Testaus tehdään aina julkaistusta versiosta kotinäytöltä avattuna. Kotinäytön sovelluksella on omat, Safarista erilliset tietonsa.

1. Julkaise (ks. alla) ja odota, että Actions-ajo on valmis.
2. Avaa Safarissa sovelluksen oma sivu: Kuittilaskuri portaalista <https://viggum.github.io/pwa-apps/> tai suoraan `https://viggum.github.io/receipt-calculator/receipt-calculator/`, Kuittitesti osoitteesta `https://viggum.github.io/receipt-calculator/receipt-lab/` (ei portaalin listalla).
3. Jaa → **Lisää Koti-valikkoon** sovelluksen omalla sivulla (ei portaalissa).

**Kuittilaskurin lopputesti (S6, EV-04):**

1. Päivitä Kuittilaskuri uusimpaan versioon: Asetukset ja tiedot → Versio → **Tarkista päivitykset** → **Uusi versio saatavilla – päivitä**, ja tarkista versionumero. Paina Loki-kohdassa **Tyhjennä loki**, jotta lukutilasto alkaa alusta.
2. Lue vähintään 10 eri kuittia koko polku läpi: lue, tarkista ja korjaa, jaa. Mukaan PDF, kuvakaappaus ja valokuvia. Älä siirry toiseen sovellukseen luvun aikana; jos jouduit sulkemaan sovelluksen, kerro se.
3. Syötä lisäksi [kolmen hengen testikuitti](#kolmen-hengen-testikuitti) käsin ja tarkista, että tulos täsmää.
4. Avaa Asetukset ja tiedot → Loki ja lähetä lukutilaston teksti. "Luettu N kertaa" sisältää myös uudelleenyritykset. Hyväksymisehto: "Kaatumisia: 0". Taustalla suljetut ja virheet käydään läpi erikseen.

**Eristys:** V0:n eristystesti tehtiin `counter`-testisovelluksella, joka poistettiin 22.12.2026 (päätös 0012). Jos eristystä pitää todentaa uudelleen, käytä samaa menetelmää Kuittilaskurilla ja Kuittitestillä: kotinäytön sovelluksen Tallennustila-listassa ei saa näkyä rivejä "MUU SOVELLUS", ja yhden sovelluksen versionnosto antaa päivitysilmoituksen vain siinä.

Safarissa (ei kotinäytöllä) molemmat sovellukset näkevät toistensa tiedot, koska alkuperä on sama; diagnostiikkalista merkitsee ne. Tämä on odotettua.

**V6:n tunnistustesti (Kuittitesti):** Safarin etävianetsintä vaatii Macin, joten sovelluksessa on oma loki, kaatumisen tunnistus ja tulosten vienti (päätös 0008).

1. Siirrä kuittitiedostot puhelimen Tiedostot-sovellukseen sellaisinaan (esim. iCloud Drive tai USB). Käytä samoja tiedostoja kuin tietokoneella (`testdata/receipts/original/rNN.*` ja PDF:t), jotta tavut ovat samat. Kuvakirjastosta valittu kuva voi muuttua (HEIC → JPEG, pienennys).
2. Avaa Kuittitesti kotinäytöltä. Ensimmäinen tunnistus lataa mallit (noin 13 Mt); voit ladata ne myös etukäteen.
3. Kirjoita kuitin tunniste (esim. `r05`), valitse tiedosto ja paina **Tunnista**. Aja jokainen kuitti vähintään kolme kertaa. Vain onnistuneet ajot saavat ajokertanumeron (1, 2, 3…). "Tyhjennä ajot" aloittaa numeroinnin alusta, joten vie tulokset ennen tyhjennystä.
4. **Vie tulokset (JSON)** → jaa tiedosto tietokoneelle (esim. iCloud Drive tai sähköposti itselle). Tulokset säilyvät puhelimessa enintään 24 tuntia. Vientitiedosto sisältää kuittien rivit: tallenna se kansioon `testdata/`, ei repositorioon.
5. Tietokoneella: `npm run import-lab -- --file testdata/<vienti>.json --run iphone` (uusi vienti uudella nimellä, olemassa olevaa ajoa ei korvata) ja sen jälkeen `npm run bench -- --run iphone-1 --set dev` (sekä `-2` ja `-3`). Ajat ja muisti: `testdata/runs/iphone-timings.json`.

Jos sivu kaatuu tai iOS lataa sen uudelleen kesken ajon, seuraava avaus näyttää ilmoituksen ja kirjaa ajon kaatuneeksi.

### Kolmen hengen testikuitti

Tarkistaa, että jako kolmelle menee iPhonella samoin kuin laskentaytimen testeissä. Kesto noin 5 minuuttia. Kaikki tarvittava on tässä kohdassa.

1. Avaa Kuittilaskuri kotinäytöltä. Tarkista alareunan **Asetukset ja tiedot** -kohdasta, että versio on vähintään 0.10.2 (tarvittaessa **Tarkista päivitykset** ja päivitä). Jos alkunäkymässä on keskeneräinen laskelma, sen voi jättää: uusi korvaa sen.
2. Paina **Syötä tuotteet käsin**. Uuden tuotteen lomake avautuu.
3. Syötä alla olevan taulukon yhdeksän tuotetta. Jokaisesta: kirjoita **Nimi** ja **Hinta €**, paina **Valmis**, ja seuraavaa varten **Lisää tuote**. Älä valitse vielä Kenelle-kohdasta mitään. Viimeisellä rivillä valitse ensin **Tyyppi: Pullonpalautus**, ja summa 0,40 näkyy listassa miinusmerkkisenä.
4. Lisää henkilöt valintatilassa:
   - Paina henkilökapselien vieressä olevaa **+**, kirjoita sen viereen avautuvaan kenttään `Mika` ja paina näppäimistön **Seuraava**. Napauta kapselia **Mika**, napauta tuotteet, joissa Mika-sarakkeessa on ✓, ja paina palkin **Valmis**.
   - Tee sama nimellä `Jenna`.
   - Napauta henkilökapselia **Minä**, napauta Minän tuotteet ja paina **Valmis**.
5. Paina tilarivin **Kuitin summa puuttuu**, syötä `18,22` ja paina **Valmis**. Tilarivillä pitää lukea "Täsmää kuitin summaan 18,22 €".

| Tuote (nimi vapaa) | Hinta € | Minä | Mika | Jenna |
| --- | --- | --- | --- | --- |
| MAITO | 1,19 | ✓ | | |
| RUISLEIPÄ | 1,79 | ✓ | ✓ | |
| KANANFILEE | 5,49 | | ✓ | ✓ |
| BANAANI | 1,00 | | | ✓ |
| JUUSTO | 2,89 | ✓ | | ✓ |
| TOMAATTI | 1,99 | | | |
| JOGURTTI | 1,98 | ✓ | ✓ | ✓ |
| SUKLAA | 2,29 | | ✓ | |
| PULLONPALAUTUS (tyyppi Pullonpalautus) | 0,40 | ✓ | | |

TOMAATTI jää tahallaan jakamatta.

**Oikea tulos** alapalkissa (suurenna napauttamalla):

| Rivi | Summa |
| --- | --- |
| Minä | 3,79 € |
| Mika | 6,59 € |
| Jenna | 5,85 € |
| Jakamatta (1 tuote) | 1,99 € |
| Kuitti yhteensä | 18,22 € |

Nimien alla pitää lukea Minä 5 tuotetta, Mika 4 tuotetta ja Jenna 4 tuotetta. Samat luvut tarkistetaan laskentaytimen testeissä (`receipt-calculator/src/views/calculation-texts.test.ts`, vaatimusten A5 usean hengen esimerkit).

Lisäksi samalla kertaa (U3):

- ⋯ → **Jaa kaikki kaikille tasan**: Minä 6,08 €, Mika 6,07 €, Jenna 6,07 €. Paina ilmoituksen **Kumoa**: oikea tulos palaa.
- Avaa jokin tuote ja muuta summaa: lomake ja näppäimistö pysyvät näkyvissä, ja Kenelle-valinta ei sulje näppäimistöä. Palauta summa ja paina **Valmis**.
- Sulje sovellus kokonaan ja avaa uudelleen: alkunäkymässä on **Jatka edellistä**, ja se palauttaa saman tuloksen.

Kirjaa tulos: täsmäsikö yhteenveto, ja mikä ei toiminut odotetusti.

### Rajauksen testi (U4)

Tarkistaa, että vinossa kuvattu kuitti rajataan ja tunnistetaan ja että täysikokoinen valokuva ei kaada sovellusta. Kesto noin 10 minuuttia. Tarvitset yhden paperikuitin.

1. Avaa Kuittilaskuri kotinäytöltä. Tarkista **Asetukset ja tiedot** -kohdasta, että versio on vähintään 0.11.0.
2. Paina **Kuvaa tai valitse kuitti** → **Ota kuva**. Kuvaa kuitti tarkoituksella vinosti: puhelin kallellaan ja kuitti pöydällä niin, että ympärillä näkyy pöytää. Valitse **Käytä kuvaa**.
3. Rajausnäkymä avautuu tummana, ja kulmat ovat kuvan reunoilla. Vedä jokainen kulma kuitin kulmaan. Kulma liikkuu sormen mukana mutta ei hyppää sormen alle. Kokeile vetää kulma vastakkaisen kulman yli: se pysähtyy.
4. Paina **Tunnista**. Laskelmasivulla pitää olla kuitin rivit, ja tunnistuksen pitää onnistua ilman, että sovellus sulkeutuu.
5. ⋯ → **Rajaa kuva uudelleen**: kulmat ovat siellä, mihin ne jätit. Paina **Peruuta**: laskelma on ennallaan.
6. Lisää henkilö `Mika` ja valitse hänelle yksi tuote. Sitten ⋯ → **Rajaa kuva uudelleen**, siirrä yhtä kulmaa hieman ja paina **Tunnista**. Ilmoitus "Kuitti luettu uudelleen." näkyy, Mika on yhä henkilöissä, ja tuotteet ovat jakamatta. Paina ilmoituksen **Kumoa**: edellinen laskelma palaa, ja Mikan tuote on valittuna.
7. Kääntö: ⋯ → **Rajaa kuva uudelleen** → **Käännä** kerran: kuva ja kulmat kääntyvät 90°. Paina **Käännä** vielä kolme kertaa, jolloin kuva on taas pystyssä samoilla kulmilla, ja paina **Peruuta**.
8. Keskeytä: valitse sama kuva kuvakirjastosta, paina **Tunnista** ja heti **Keskeytä**. Rajausnäkymän pitää palata samoilla kulmilla. Paina **Peruuta**.
9. Valitse jokin PDF-kuitti Tiedostoista: rajausnäkymää ei tule, ja ⋯-valikossa ei ole **Rajaa kuva uudelleen**.
10. **Asetukset ja tiedot → Loki**: rivillä "Luku alkaa" lukee "rajattu". Kaatumisia: 0.

Kirjaa tulos: tunnistuiko vino kuitti, kuinka kauan tunnistus kesti (loki), ja mikä ei toiminut odotetusti.

### Viimeistelyn testi (U5)

Tarkistaa versioiden 0.12.0 ja 0.12.1 muutokset: alennus rivillä, pehmeä avautuminen ja sulkeutuminen sekä rajauksen zoom. Kesto noin 5 minuuttia. Tarvitset pitkän kuitin (paperi tai kuvakaappaus) ja kuitin, jossa on tuotteen oma alennus.

1. **Asetukset ja tiedot → Versio → Tarkista päivitykset**, päivitä ja tarkista, että versio on vähintään 0.12.1. Asetukset aukeavat ja sulkeutuvat liukuen.
2. Valitse pitkän kuitin kuva. Levitä kahta sormea kuvan päällä: kuva suurenee sormien kohdalta, ja kulmien kahvat pysyvät samankokoisina. Sivu itse (otsikko ja painikkeet) ei suurene.
3. Siirrä zoomattua kuvaa yhdellä sormella kulmien ulkopuolelta. Vie jokainen kulma vuorollaan näkyviin ja vedä se kuitin kulmaan. Nipistä kuva takaisin pieneksi: kulmat ovat siellä, mihin ne jätit.
4. Paina **Tunnista**. Kuitin rivit löytyvät, eikä sovellus sulkeudu.
5. Napauta tuotetta: valikko aukeaa liukuen. Napauta uudelleen: se sulkeutuu liukuen samaa tahtia. Avaa yksi tuote ja napauta heti toista: edellinen sulkeutuu ja seuraava aukeaa yhtä aikaa. Avaa näkymän alin tuote ja sivun viimeinen rivi (**Kuitin loppusumma**): rivi työntää sivua avautuessaan, eli sivu liikkuu samaan aikaan eikä vasta rivin auettua, ja rivi jää kokonaan näkyviin.
6. Avaa ja sulje ⋯-valikko, ja pienennä ja suurenna yhteenveto kahvasta.
7. Avaa **Lisää tuote**: näppäimistö avautuu, ja nimikenttä jää sen yläpuolelle. Paina **Peruuta**.
8. Alennetun tuotteen hinnan alla lukee pienellä ja haaleana "alennus" ja määrä. Muilla tuotteilla sitä ei ole.

Version 0.13.0 muutokset (noin 5 minuuttia):

1. Kopioi kuitin kuvakaappaus Kuvat-sovelluksessa ja paina **Liitä leikepöydältä**. iOS näyttää Liitä-kuplan; hyväksy se. Rajaus avautuu. Kokeile myös kuplan hylkäämistä ja leikepöytää, jossa on tekstiä: sovellus kertoo, ettei kuvaa liitetty. Jos leikepöydällä on PDF, ilmoitus ohjaa valitsemaan sen kohdasta **Kuvaa tai valitse kuitti** (iOS ei anna PDF:ää leikepöydältä).
2. Avaa tuote: näkyvissä ovat nimi, hinta ja Kenelle. Avaa ja sulje **Lisätiedot**.
3. Lisää tuote nimellä Pullonpalautus ja hinnalla 0,40: rivillä lukee -0,40 €.
4. Suurenna yhteenveto kahvasta ja lue kuitti uudelleen: yhteenveto on taas pienenä.

Versioiden 0.14.0–0.15.2 muutokset (noin 5 minuuttia, pitkä kuitti, jossa on tarkistettavia tuotteita):

1. Alkunäkymä: jokaisen rivin kuvake, teksti ja nuoli ovat samoilla linjoilla.
2. Kuitissa tarkistettavilla tuotteilla on vain oranssi piste. Paina **N tuotetta tarkistettava**: syy ja **Oikein** tulevat ensimmäisen alle. Paina **Oikein**: sivu siirtyy seuraavaan, eikä ilmoitus peitä sen painiketta. **Kumoa** palaa edelliseen.
3. Avaa tarkistettavana oleva tuote, korjaa hintaa ja paina **Valmis**: seuraava tarkistettava tulee näkyviin.
4. Vieritä kuitin keskelle: henkilökapselit pysyvät yläpalkin alla. Paina kapselien vieressä olevaa **+**. Nimikenttä avautuu kapselien jatkoksi, ja sivu pysyy paikallaan. Kirjoita nimi ja paina **Seuraava**: uusi henkilö on kapseleissa, mutta tuotteiden valinta ei avaudu. Napauta kapselia: valinta avautuu, ja tuotteiden napautus muuttaa hänen summaansa alapalkissa.
5. Paina **+** uudelleen, kirjoita nimi ja napauta heti tuotetta: henkilö lisätään ja näppäimistö sulkeutuu, mutta tuote ei avaudu eikä tule valituksi. Paina vielä **+**, kirjoita jotain ja paina **✕**: ketään ei lisätä.
6. Lisää henkilöitä, kunnes kaikki eivät mahdu: kapselit vierivät, ja **+** pysyy reunassa. Napauta alapalkkia mistä tahansa: se suurenee, ja kaikki summat näkyvät. Toinen napautus pienentää sen.
7. Toista kohta 4 sivun lopussa ja vain vähän vieritettynä: tuotteet ja yläpalkki eivät liiku missään vaiheessa. Napauta sitten valitun henkilön nimeä yläpalkissa: sivu ei liiku silloinkaan.
8. Paina **Lisää tuote**: lomake avautuu ja sivu liikkuu samalla liikkeellä, ja **Nimi**-kenttä on näkyvissä näppäimistön yläpuolella.
9. Huomiomerkki näkyy vasta, kun versiota 0.15.1 uudempi on julkaistu: alkunäkymän rivillä **Asetukset ja tiedot** on oranssi huutomerkki, ja päivityspainike on asetuksissa ensimmäisenä. Päivityksen jälkeen merkki on poissa.

Kirjaa tulos: mikä ei toiminut odotetusti, ja nykikö jokin liike.

## Julkaisu ja päivitys

**Kertaluonteiset asetukset GitHubissa** (julkinen repositorio [Viggum/receipt-calculator](https://github.com/Viggum/receipt-calculator)):

1. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Settings → Advanced Security: **Dependabot alerts** päälle (TS-07).

**Julkaisu:** push `main`-haaraan käynnistää työnkulun [.github/workflows/deploy.yml](../.github/workflows/deploy.yml): `npm ci` → `npm test` → `npm run build` → julkaisu. Epäonnistunut testi estää julkaisun.

**Yhden sovelluksen päivitys:** muuta sovelluksen koodia ja kasvata sen `public/<sovellus>/sw.js`:n `VERSION` (Kuittitestissä ja Kuittilaskurissa myös `<sovellus>/src/app-version.ts`; testi pitää ne samoina). Käyttäjä saa päivitysilmoituksen vain siinä sovelluksessa. Kuittilaskurin Asetukset ja tiedot -kohdan **Tarkista päivitykset** hakee uuden version heti (`setupServiceWorker`-funktion `checkButton`); muuten tarkistus tehdään käynnistyessä ja kun sovellus palaa etualalle. Sivu haetaan aina ensin verkosta, joten koodimuutokset näkyvät verkossa ollessa myös ilman versionnostoa; versionnosto kuitenkin tarvitaan, sillä vain se siivoaa sovelluksen välimuistin (ilman sitä vanhat koontitiedostot jäävät välimuistiin) ja näyttää uuden version numeron. GitHub Pagesin HTTP-välimuisti voi viivästää muutoksen näkymistä noin 10 minuuttia.

**Ennen jokaista committia:** `git status` – ei `testdata/`-sisältöä, oikeita kuitteja, henkilötietoja eikä salaisuuksia.

## Uusi sovellus

Uusi sovellus tehdään omaan repositorioonsa (päätös 0012), ja portaaliin ([Viggum/pwa-apps](https://github.com/Viggum/pwa-apps)) lisätään sille linkki. Tähän repositorioon lisätään sovellus vain, jos se käyttää kuittiytimen koodia.

Säännöt, jotka koskevat kaikkia repositorioita, koska kaikki GitHub Pages -sivut jakavat saman alkuperän (`viggum.github.io`) ja siten välimuistit ja tallennustilan:

- Sovelluksen tunniste on yksilöllinen kaikkien repositorioiden kesken, eikä se saa alkaa toisen sovelluksen tunnisteella ja viivalla (esim. `receipt` ja `receipt-lab` eivät käy yhdessä), koska välimuistien nimet alkavat `<tunniste>-` ja tallennusavaimet `<tunniste>:` (TS-04).
- Manifestin `id` on absoluuttinen polku (`/<repositorio>/<sovellus>/`), koska se tulkitaan sivuston alkuperää vasten; `start_url` ja `scope` ovat `./`.
- Jokaisella sivulla on CSP; tunnistettu tai käyttäjän teksti näytetään `textContent`illa, ei `innerHTML`:llä (TS-02).

## GitHub Pagesin rajat

Sivusto enintään 1 Gt, kaista pehmeästi 100 Gt/kk, julkaisu enintään 10 min, Git hylkää yli 100 Mt tiedostot. Yksityiskohdat ja seuraukset malleille: [päätös 0001](decisions/0001-repository-and-pwa-structure.md#github-pagesin-rajat-tarkistettu-2026-12-03).
