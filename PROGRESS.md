# Projektin tilanne

Päivitetty: 30.12.2026 · Päivittäjä: Claude Code

## Yhteenveto

| Osa-alue | Tila |
| --- | --- |
| Vaatimusmäärittely (A1–A11) | ✅ Valmis ja hyväksytty |
| Toteutussuunnitelma (B1–B10) | ✅ Valmis ja hyväksytty |
| Aliagenttimäärittelyt | ✅ Valmis |
| Ohjelmointi | ✅ Prototyyppi V0–V8 valmis; päätös 0011: paikallinen tunnistus luonnoksena |
| **Seuraava vaihe** | **Versio 2 (päätös 0013), U5 Viimeistely ja lopputesti** 🔄. Käyttäjän kolme muutosta (27.12.2026) on julkaistu versiossa 0.12.0; iPhone-palaute 28.12.2026: toimii muuten, mutta sivu liikkui vasta valikon auettua. Korjaus (0.12.1) toimii iPhonella (käyttäjä 30.12.2026). Käyttäjän kahdeksan huomiota julkaistiin versiossa 0.13.0. Sen palaute 30.12.2026 (tarkistus toi visuaalista hälyä, alkunäkymä epäyhtenäinen, henkilöt alapalkkiin käyttäjän luonnoksen mukaan) julkaistiin versiossa 0.14.0. Uuden henkilön nimikenttä yläreunassa tuntui huonolta (käyttäjä 30.12.2026), ja alapalkissa (0.14.1) vielä huonommalta, joten henkilöt ovat taas yläreunassa pieninä kapseleina ja alapalkki on pelkkä yhteenveto (0.15.0); käyttäjä: "toimii muuten ihan hyvin". Sivun hyppy nimeä lisättäessä ja huomiomerkki uudesta versiosta julkaistiin versiossa 0.15.1; käyttäjä 1.1.2027: "vaikuttaa toimivan". Uuden nimen lisääminen ei enää avaa tuotteiden valintaa (0.15.2), testattu tietokoneella. **Seuraava askel:** 0.15.2:n julkaisu käyttäjän luvalla ja sen testi iPhonella (`docs/DEVELOPMENT.md`, "Viimeistelyn testi (U5)"), sitten lopputesti. Työ jatkuu myös pilvessä: CLAUDE.md, "Pilvi-istunto". Useampi henkilö, yhden sivun laskelma ja rajaus ennen tunnistusta (vaiheet U0–U5, `docs/APP_IMPLEMENTATION_PLAN.md` C10). S6:n lopputesti ja R4 siirretty U5:een. |

Merkinnät: ✅ valmis ja hyväksytty · 🔄 käynnissä · 🟡 toteutettu, odottaa testausta tai hyväksyntää · ⏳ ei aloitettu · ⏸️ siirretty myöhemmäksi · ❌ hylätty tai lopetettu

Testauksen tasot merkitään erikseen: **T** = testattu tietokoneella, **i** = testattu iPhonella kotinäytön PWA:na.

## Vaiheet

| Vaihe | Nimi | Tila | Hyväksytty |
| --- | --- | --- | --- |
| V0 | Pohja ja PWA-eristäminen | ✅ | 3.12.2026 |
| V1 | Laskentaydin | ✅ | 3.12.2026 |
| V2 | Testiaineisto ja mittaustyökalu | ✅ | 3.12.2026 |
| V3 | Jäsennin puhtaalla tekstillä (M5, M4) | ✅ | 3.12.2026 |
| V4 | Kuvantunnistus tietokoneella (M1, M2) | ✅ | 3.12.2026 |
| V5 | Esikäsittelykokeet | ✅ | 3.12.2026 |
| V6 | Testisovellus iPhonella | ✅ | 3.12.2026 |
| V7 | Selaimen kuva–kielimalli (M3), rajattu kokeilu | ✅ muistikoe tehty, M3 ei jatkoon | 3.12.2026 |
| V8 | Tulosraportti ja päätös | ✅ | 3.12.2026 |

Kuittilaskuri (`docs/APP_IMPLEMENTATION_PLAN.md`):

| Vaihe | Nimi | Tila | Hyväksytty |
| --- | --- | --- | --- |
| S0 | Pohja ja yhteinen tunnistus | ✅ | 3.12.2026 |
| S1 | Laskelman tila ja tallennus | ✅ | 3.12.2026 |
| S2 | Syöttö ja tunnistus | ✅ | 3.12.2026 |
| S3 | Tarkistus ja korjaus | ✅ | 3.12.2026 |
| S4 | Jako ja tulos | ✅ | 3.12.2026 |
| S5 | Käsin rajaus | ✅ toteutettu U4:ssä | 27.12.2026 |
| S6 | Viimeistely ja hyväksyntä | 🟡 lopputesti → U5 | – |

Kuittilaskuri, versio 2 (`docs/APP_IMPLEMENTATION_PLAN.md` C10, päätös 0013):

| Vaihe | Nimi | Tila | Hyväksytty |
| --- | --- | --- | --- |
| U0 | Ulkoasumalli | ✅ | 23.12.2026 |
| U1 | Laskentaydin usealle henkilölle | ✅ | 23.12.2026 |
| U2 | Laskelman tila ja tallennus | ✅ | 23.12.2026 |
| U3 | Laskelmasivu | ✅ | 23.12.2026 |
| U4 | Rajaus ennen tunnistusta | ✅ | 27.12.2026 |
| U5 | Viimeistely ja lopputesti | 🔄 | – |

## Vaiheiden tarkistuslistat

Yksityiskohdat: `docs/IMPLEMENTATION_PLAN.md`, kohta B6.

### V0 Pohja ja PWA-eristäminen

- [x] Kehitysympäristö tarkistettu: Node.js 24.16.0, npm 11.13.0, Git 2.54.0
- [x] Repositorion pohja: `git init` (haara `main`, ei committeja), `.gitignore` (`testdata/`, `node_modules/`, `dist/`, `.env`), `package-lock.json`; Vite 8.4.1, Vitest 5.1.2, TypeScript 7.0.2 tarkkoina versioina — **T** (`git check-ignore` todennettu)
- [x] Vite-monisivukoonti, `base` = `/pwa-apps/` — **T** (koonti, `vite preview`: kaikki polut 200 oikeilla sisältötyypeillä)
- [x] Portaali (`/pwa-apps/`) ja asennusohje (PR-01, PR-05) — **T** (koonti; ei manifestia eikä service workeria, testattu)
- [x] `receipt-lab` ja `counter`: manifest, kuvakkeet, service worker, CSP (PR-02, PR-03, TS-01) — **T** yksikkötesteillä ja koonnilla; selaimessa ajamatta
- [x] GitHub Actions -julkaisu GitHub Pagesiin — toimii: https://viggum.github.io/pwa-apps/ (julkaisut 9bc4ca3 ja d4fe4be onnistuivat). Historia: toteutettu (`.github/workflows/deploy.yml`, actionit lukittu commit-tunnisteisiin), repositorio [Viggum/pwa-apps](https://github.com/Viggum/pwa-apps) luotu 3.12.2026; ensimmäisessä ajossa `npm ci`, `npm test` ja `npm run build` onnistuivat GitHubissa, julkaisu pysähtyi, koska Pages-lähdettä ei ole vielä asetettu (käyttäjä)
- [x] README: kehitys, testaus, julkaisu, päivitys, uuden sovelluksen lisäys (A11, PR-07)
- [x] GitHub Pagesin koko- ja tiedostorajat tarkistettu ja kirjattu (päätös 0001)
- [x] PWA/iOS-tarkistuslista käyty läpi koodin tasolla (code-reviewer); iPhone-kohdat avoinna
- [x] **Hyväksymiskriteeri (i):** molemmat sovellukset asentuvat iPhonen kotinäytölle erikseen — **i** 3.12.2026
- [x] **Hyväksymiskriteeri (i):** toisen sovelluksen päivitys ei muuta toista — **i** 3.12.2026 (menettely: README, "V0:n eristystesti")
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] Käyttäjän hyväksyntä 3.12.2026

iPhone-testi 3.12.2026 (**i**, iPhone 11 Pro Max, kotinäytön PWA:t, käyttäjän raportoima):

- Molemmat sovellukset asentuivat kotinäytölle erikseen omilla kuvakkeillaan.
- Tietojen eristys: Kuittitestin tallennustilassa ei näkynyt Laskurin tietoja ("Ei tallennettuja tietoja.").
- Päivitysten eristys: Laskuri 0.1.0 → 0.1.1 julkaistiin yksinään. Laskuri tarjosi päivitystä, versio nousi 0.1.1:een, lukema säilyi ja vanha välimuisti `counter-shell-0.1.0` poistui. Kuittitesti pysyi versiossa 0.1.0 ilman päivitysilmoitusta.
- Ei vielä testattu iPhonella: toiminta ilman verkkoyhteyttä. WebAssembly CSP:n kanssa, moduulityösäikeet ja pdf.js toimivat (V6, **i**).

Testit 3.12.2026 (**T**): `npm test` 50/50 läpi, `npm run typecheck` ja `npm run build` onnistuvat. Service workerin välimuistisäännöt ja manifestin tunnisteet todennettu myös mutaatiokokeella (testi kaatuu virheelliseen koodiin). Sivuja ei ole vielä ajettu oikeassa selaimessa (service workerin rekisteröinti, päivitysilmoitus).

Katselmoinnin havainnot ja käsittely:

- Kriittinen: manifestin `"id": "./"` tulkitaan alkuperää vasten → sama tunniste kaikille sovelluksille. **Korjattu:** `id` = `/pwa-apps/<sovellus>/`, testi laskee tunnisteen määrittelyn mukaan.
- `tsconfig.json` ei olisi tarkistanut uusia sovelluksia → `include: ["**/*.ts"]`. **Korjattu.**
- Välimuisti kasvaa ilman versionnostoa → README ja päätös 0001: versionnosto kuuluu jokaiseen julkaisuun. **Dokumentoitu.**
- Sivu ja `shared/`-koodi päivittyvät verkosta ilman päivityspainiketta; "hallittu päivitys" koskee service workeria ja välimuistia. **Dokumentoitu** (päätös 0001).
- Tunnisteiden etuliitetörmäys (`receipt` vs. `receipt-lab`) → nimeämissääntö README:hen ja testi. **Korjattu.**
- `isStorable`-testit puuttuivat (virhe-, uudelleenohjattu ja opaque-vastaus). **Lisätty.**
- `APP_ID` kolmessa paikassa → `appDir` johdetaan `APP_ID`:stä, testi `main.ts`:n tunnisteelle. **Korjattu.**
- Actionit versiotunnisteilla → lukittu commit-tunnisteisiin. **Korjattu.**
- `theme-color` poikkesi manifestista → yhtenäistetty. **Korjattu.**

### V1 Laskentaydin

- [x] A5:n säännöt puhtaina funktioina kokonaisluvuilla: `shared/receipt-core/calc/split.ts` (BigInt, tarkka murtoluku, yksi pyöristys kohti −∞) — **T**
- [x] Esimerkkitestit: A5:n viisi esimerkkiä + kaksi käsin laskettua alennus- ja puolitustapausta (`split.test.ts`) — **T**
- [x] Ominaisuustestit (fast-check 4.11.0, siemen 20261203, 500 ajoa/testi): summa = T, F − 1 < kaveri ≤ F, kaikki Poista = 0, kaikki Kokonaan = T, riippumaton vertailulaskenta, komplementtiominaisuus (`split.property.test.ts`) — **T**
- [x] Negatiiviset summat ja koko ostoksen alennus (jakoperuste bᵢ = aᵢ eli hinta tuotealennuksen jälkeen pantteineen, käyttäjän tarkennus 3.12.2026) — **T**
- [x] **Hyväksymiskriteeri (T):** kaikki testit läpi — `npm test` 99/99 (laskenta 52), `npm run typecheck` ja `npm run build` onnistuvat 3.12.2026
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] Käyttäjän hyväksyntä 3.12.2026

V1:llä ei ole käyttöliittymää, joten iPhonella ei ole testattavaa; laskentaydin otetaan sovellukseen myöhemmin.

Mutaatiokoe: pyöristys kohti nollaa (6 testiä kaatui) ja Poista-painon muutos (9 kaatui) havaittiin.

Toteutuksen ja katselmoinnin havainnot:

- Test-engineerin testit paljastivat virheen pääagentin toteutuksessa (|D| > B -tarkistus laukesi myös ilman alennusta). **Korjattu.**
- Virhesyötteet (RangeError): ei-turvallinen kokonaisluku, tuntematon jakovalinta tai rivin laji, positiivinen pullonpalautus, D > 0, D ≠ 0 kun B ≤ 0, |D| > B, tuloksen ylivuoto. Perustelut: päätös 0002.
- Katselmointi: laskennasta ei virheitä (esimerkki 5 ja oma tapaus laskettu käsin). Vertailulaskenta oli sama kaava kuin toteutus → tehty riippumattomaksi riveittäisin murtoluvuin ja lisätty komplementtiominaisuus. **Korjattu.** Puuttuvat käsin lasketut alennus- ja puolitusesimerkit, tuntemattoman jakovalinnan ja lajin testit sekä positiivisen pullonpalautuksen käsittely. **Korjattu.** Dokumentaatio ja siistimiset. **Korjattu.**

### V2 Testiaineisto ja mittaustyökalu

- [x] Oikeiden vastausten JSON-muoto: `tools/bench/answer.ts`; yhteiset tietorakenteet `shared/receipt-core/types.ts` (B3)
- [x] 16 kuittia `testdata/`-kansiossa (14 erillistä kuittia; 2 kuittia sekä kuvakaappauksena että valokuvana), kehitysjoukko 11 ja testijoukko 5
- [x] Vastausluonnokset tehty (test-engineer, 16 kpl), käyttäjä tarkistanut 16/16 (3.12.2026); käyttäjän korjaukset: r06 loppusumma 3,99 (kortti, 4,00 oli käteispyöristys), r09 alennukset rivikohtaisia, r12 bonuskuponki maksutapa
- [x] Mittaustyökalu tuottaa B5:n mittarit (lukumäärät ja 95 %:n luottamusvälit): `npm run bench`, tulkinnat päätöksessä 0004 — **T** (synteettiset testit ja truth-ajo: 0 korjausta, rivitarkkuus 77/77, loppusumman täsmäys 15/16)
- [x] Vastausten tarkistussivut: `npm run review` → `testdata/review/`
- [x] **Hyväksymiskriteeri (T):** ≥ 12 tarkistettua kuittia ja raportti toimii — 16 tarkistettua; `npm run bench -- --run truth --set all`: 0 korjausta, loppusumman täsmäys 16/16 (3.12.2026)
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] Käyttäjän hyväksyntä 3.12.2026

Testit 3.12.2026 (**T**): `npm test` 185/185, `npm run typecheck` ja `npm run build` onnistuvat.

Aineiston puutteet (B5): Prisma 1 ja K-Market 1 kuitti (tavoite 3–4 / ketju), lisäksi Lidl 4, K-Supermarket 3, K-Citymarket 2 ja 3 muuta kauppaa. Ei pullonpalautuksia eikä skannattuja PDF:iä; punnittava tuote vain yhdessä kuitissa. Kuvat ovat WhatsAppin pienentämiä (960 × 1280 – 1536 × 2048): alkuperäiset tarvitaan ennen kuvantunnistuksen mittauksia (V4).

Toteutuksen ja katselmoinnin havainnot:

- Käyttäjän päätökset: kaksoiskuvat (kuvakaappaus + valokuva) molemmat mukaan samaan joukkoon; usean rivin yhteinen alennus jaetaan ryhmän riveille (A5 täydennetty, laskenta laajennettu tarkoilla murtoluvuilla, päätös 0002).
- Katselmointi: laskenta oikein (2 omaa käsin laskettua tapausta), TS-06 kunnossa (tuotenimiä ei versionhallintaan menevissä tiedostoissa). Korjattu: ryhmäkorjausten epäjohdonmukainen laskenta, tarkistussivujen Markdown-suojaus (TS-02), nimen vakiointi (NFC, välilyönnit), vastausten tarkistus laskentaytimellä, päällekkäinen koodi, `.ts`-tuonnit sovelluksiin, puuttuva `group-discount`-merkintä, dokumentit (B3, B10, päätös 0004).
- Jätetty: `tools/bench/node-shim.d.ts` (Noden tyypit käsin, koska `@types/node` ei ole riippuvuus); globaali `process` näkyy myös selainkoodin tyyppitarkistukselle. Ratkaistaan, kun Noden rajapintoja tarvitaan enemmän (V3–V4).
- Testijoukon suoja: ocr-specialist ei lue testijoukon vastauksia, tarkistussivuja eikä raporttien testijoukon osia (päätös 0004).

### V3 Jäsennin puhtaalla tekstillä (M5, M4)

- [x] pdfjs-dist 6.5.438 lisätty (käyttäjän lupa 3.12.2026)
- [x] Mittaustyökaluun suodatin `--tag` (esim. `--tag pdf-text`), vain kehitysjoukolle — **T**
- [x] PDF-tekstikerros pdf.js:llä: `shared/receipt-core/engines/pdf-text.ts`, pdf.js annetaan parametrina (päätös 0005) — **T** (Node, legacy-build); selaimessa ajamatta (V6)
- [x] Rivien muodostus (`layout/`), yleinen jäsennin avainsanoineen JSON-datana (`parser/`), tarkistukset ja liput (`validate/`) — **T**
- [x] Ajotyökalu `npm run recognize -- --method M5|M4 --run <nimi> --set dev` → `testdata/runs/<nimi>/`; testijoukosta vain koostetut luvut — **T**
- [x] M4-sovitin liitetylle tekstille (`engines/pasted-text.ts`) — **T** vain keksityllä tekstillä
- [ ] Live Text -liitetyn tekstin kokeilu oikeilla teksteillä → siirretty V4:n alkuun (käyttäjän hyväksyntä 3.12.2026); ohje `testdata/livetext/README.md`, tekstit odottavat käyttäjää
- [x] **Hyväksymiskriteeri (T):** PDF-kuiteissa rivitarkkuus ≥ 95 % kehitysjoukossa — 10/10 (95 %:n luottamusväli 72–100 %), 3.12.2026
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] Käyttäjän hyväksyntä 3.12.2026

Testit 3.12.2026 (**T**): `npm test` 274/274, `npm run typecheck` ja `npm run build` onnistuvat.

Mittaus 3.12.2026 (**T**, `--set dev --tag pdf-text`, 2 kuittia, 10 riviä): rivitarkkuus 10/10, kuitit 0–1 korjauksella 2/2, kaikki kentät 10/10, loppusumman täsmäys 2/2. Merkintöjen kattavuus ja väärät hälytykset eivät ole määriteltyjä (ei virheitä eikä merkintöjä, 0/0). Aika: 0,3 s (sis. pdf.js:n kylmän latauksen) ja 24 ms.

**Näytön heikkous:** kehitysjoukossa on vain 2 PDF-kuittia ja 10 riviä, ja jäsennin on kehitetty niiden pohjalta. Raja täyttyy muodollisesti, mutta luottamusvälin alaraja on 72 %. Merkintöjen kattavuutta ei voitu mitata. Varsinainen jäsentimen koetus tapahtuu Live Text -teksteillä (V3) ja kuvantunnistuksella (V4). Lisää PDF-kuitteja tarvitaan, erityisesti testijoukkoon.

Toteutuksen ja katselmoinnin havainnot:

- Testeissä oli aluksi kehitysjoukon kuittien rivejä (nimet, hinnat, painot, päivämäärä). **Korjattu:** kaikki arvot keksittyjä; pääagentin vertailuskripti tarkistaa nimet, hinnat, painot, päivämäärät ja kellonajat vastauksia ja PDF:iä vasten ennen committia.
- Maksutapasana tuoterivillä (esim. lahjakortti) lopetti tuotealueen → tuotealue päättyy vasta loppusummaan tai ALV-riviin; tällainen rivi merkitään `possible-payment`. **Korjattu.**
- Ryhmäalennuksen ryhmä jäi auki ilman lippua → sulkeutuu otsikon kappalemäärään; tarkistamaton ryhmä merkitään `group-unverified`/`group-mismatch`. **Korjattu.**
- Liitetyssä tekstissä tilavuus ("0,33 l") tulkittiin hinnaksi → ALV-koodit rajattu, yksiköt datana. **Korjattu.**
- `--tag` olisi voinut rajata testijoukon yhteen kuittiin, ja ajotyökalu tulosti testijoukon kuittikohtaisia lukuja → `--tag` vain kehitysjoukolle, testijoukosta vain koosteet (päätös 0004 täydennetty). **Korjattu.**
- Syötteen rajat (PDF 20 Mt / 20 sivua, 20 000 tekstilaatikkoa, 100 000 merkkiä) ja neliöllinen hintasarakkeen haku → rajat ja n log n. **Korjattu.**
- Tuhaterotin lyhensi hinnan hiljaa → luetaan oikein, välilyöntierotin merkitään. **Korjattu.** Toinen pantti samalle tuotteelle, `no-text-layer`-varoitus ytimeen, rikkinäinen PDF ei kaada ajoa. **Korjattu.**
- Päätös 0005: pdfjs-distin valinnainen natiivipaketti `@napi-rs/canvas` asentuu kehityskoneelle, ei sovellukseen. **Dokumentoitu.**
- Avoinna V6:een: pdf.js:n moderni build ja worker iOS 26:lla, CSP `worker-src` (päätös 0005). Kiertyneitä PDF-sivuja ei tueta.

### V4 Kuvantunnistus tietokoneella (M1, M2)

- [x] Live Text (M4) -mittaus oikeilla teksteillä (siirretty V3:sta) — **T**: valokuvat 13/30, kuvakaappaukset 0/15; rivien järjestys ei ratkea ilman sijainteja, ei jatketa pääreittinä
- [x] Riippuvuudet (käyttäjän lupa 3.12.2026): onnxruntime-web 1.31.1, tesseract.js 7.0.0, jpeg-js 0.4.4 (kehitys); `models/` versionhallinnan ulkopuolelle
- [x] M1:n toteutustapa: oma ohut esi- ja jälkikäsittely onnxruntime-webin päälle, ei valmista PaddleOCR-kirjastoa eikä OpenCV:tä (käyttäjän päätös 3.12.2026)
- [x] Alkuperäiset kuvat (13) ja Live Text -tekstit (13) käyttäjältä 3.12.2026; pääagentti tunnisti ja nimesi ne (kuvat vertaamalla WhatsApp-versioihin, tekstit sisällön ja tilarivin perusteella); vastaukset osoittavat alkuperäisiin kuviin
- [x] M1 ja M2 mittaustyökaluun, mitattu WhatsApp-kuvilla (päätös 0006) — **T**
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] **Hyväksymiskriteeri (T):** M1:n ja M2:n mittarit raportissa (WhatsApp- ja alkuperäiset kuvat), parempi valittu iPhone-testeihin: **M1 PaddleOCR** (päätös 0006)
- [x] tesseract.js siirretty kehitysriippuvuudeksi (vain vertailukohta)
- [x] Käyttäjän hyväksyntä 3.12.2026

Testit 3.12.2026 (**T**): `npm test` 332/332, `npm run typecheck` ja `npm run build` onnistuvat. M5 (PDF) edelleen 10/10.

Mittaus 3.12.2026 (**T**, kehitysjoukko; valokuvia 7 / 30 riviä, kuvakaappauksia 2 / 15 riviä; pääagentti toisti ajot):

| Ajo | Rivit valokuva | Rivit kaappaus | Kuitit 0–1 korj. valokuva | Merkintöjen kattavuus valokuva | Tunnistus/kuitti (mediaani) | Muistihuippu Node (alaraja) |
| --- | --- | --- | --- | --- | --- | --- |
| M1 WhatsApp-kuvat | 22/30 (56–86 %) | 15/15 | 4/7 | 5/9 | 3,1 s | 0,6 Gt |
| M1 alkuperäiset, 2400 px | 19/30 (46–78 %) | 15/15 | 3/7 | 5/16 | 4,9 s | 1,2 Gt |
| M2 WhatsApp-kuvat | 6/30 | 15/15 | 2/7 | 21/23 | 0,6 s | 0,3 Gt |
| M2 alkuperäiset | 3/30 | 10/15 | 2/7 | 23/24 | 0,9 s | 0,6 Gt |
| M4 Live Text | 13/30 | 0/15 | 1/7 | 36/36 | – | – |

Havainnot: alkuperäisillä kuvilla M1 ei löydä alennusten miinusmerkkiä 2400 px:n koolla; pidemmän sivun vertailussa (1280–3200 px) erot 1–3 riviä ilman suuntaa. M1:n virheet ovat pääosin tunnistusvirheitä (miinusmerkki, l/1 nimissä, haalistunut hinta), jäsennysvirheitä yhdessä kuitissa. Merkintöjen kattavuus jää M1:llä heikoksi, koska merkkivirheillä on korkea luottamus. Tulokset alustavia (7 valokuvaa).

Katselmoinnin havainnot ja käsittely (ei kriittisiä):

- Tesseractin keskeytys jumittui → tunnistus kilpailee AbortSignalin kanssa. **Korjattu.**
- PNG-purkupommi (rajaton inflate) → tarkka enimmäiskoko, Nodessa `maxOutputLength`; jpeg-js:n rajat. **Korjattu.**
- Tekstialueiden enimmäismäärä pudotti alaosan hiljaa → lasketaan vain hyväksytyt, varoitus `too-many-text-regions`. **Korjattu.**
- Mallien tarkistussumma vain latauksessa → myös jokaisella käyttökerralla (crypto.subtle). **Korjattu.**
- Tesseractin `corePath`/`workerPath` olisivat voineet osoittaa CDN:ään → pakollisia. **Korjattu.** DPI asetettu (300). **Korjattu.**
- Pystytekstisääntö → asetus, mitattu, oletus päällä. **Korjattu.**
- tesseract.js `dependencies`-osiossa → siirretty kehitysriippuvuudeksi. **Korjattu.**
- Muistihuippu on alaraja (näyte ei ehdi WebAssembly-ajon aikana). **Dokumentoitu.**
- Avoinna V5/V6: muisti iPhonella (pikselikatto tai suikalointi), mallien tarjoilu selaimeen, CSP ja WebAssembly.

### V5 Esikäsittelykokeet

- [x] Koko, pienennystapa, kontrasti, harmaasävy, kynnystys, terävöitys, suoristus, rajaus, pikselikatto ja suikalointi testattu yksi kerrallaan M1:llä — **T**
- [x] Merkintöjen kynnysten kalibrointi — **T**
- [x] **Hyväksymiskriteeri (T):** paras yhdistelmä valittu mittareiden perusteella ja käytössä oletuksena (päätös 0007)
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] Käyttäjän hyväksyntä 3.12.2026

Testit (**T**): `npm test` 363/363, `npm run typecheck` ja `npm run build` onnistuvat.

Mittaus (**T**, kehitysjoukko, alkuperäiset kuvat, M1; pääagentti toisti oletusajon):

| | V4-oletus | V5-oletus |
| --- | --- | --- |
| Rivit oikein, valokuvat (7 / 30 riviä) | 19/30 | 21/30 (52–83 %) |
| Rivit oikein, kuvakaappaukset (2 / 15 riviä) | 15/15 | 15/15 |
| Korjauksia, valokuvat | 22 | 13 |
| Alennusrivit oikein | 5/9 | 9/9 |
| Merkintöjen kattavuus, valokuvat | 5/16 | 10/10 |
| Väärät hälytykset (oikein olleita merkityistä), valokuvat | – | 9/19 |
| Tunnistus/kuitti, mediaani | 4,5 s | 2,5 s |
| WebAssembly-muisti | 899 Mt | 132 Mt |

M5 (PDF) 10/10 ja M4 (Live Text) 13/30 ennallaan. Valinta alustava: 7 valokuvaa, oletukset valittu samalla aineistolla (arvio testijoukolla V8:ssa).

Toteutuksen ja katselmoinnin havainnot:

- Tunnistusagentti ajoi vahingossa pääagentin vertailuskriptin, joka lukee myös testijoukon vastaukset; tulosteessa näkyi kaksi testijoukon hintaa tunnisteineen. Niitä ei käytetty mihinkään. **Korjattu:** skripti peittää testijoukon arvot ja tunnisteet, ja agentteja on kielletty ajamasta sitä.
- Suikaleiden saumassa rivi saattoi kadota tai tulla kahdesti → laatikot yhdistetään päällekkäisyyden perusteella, testi oletusreitillä. **Korjattu.**
- Alennussanasto ei tunnistanut yhdyssanoja (OSTOSALENNUS, BONUSETU) → korjattu, vääriä osumia testattu. **Korjattu.** Avoinna: loppusumman jälkeinen positiivinen ostosalennus näkyy vain summien erotuksena.
- 1 px korkea kuva kaatui → koko vähintään 1. **Korjattu.**
- Pitkä vierityskuvakaappaus pieneni liikaa → lyhyempi sivu vähintään 1080 px, kuva enintään 10 Mpx. **Korjattu.**
- Paikannuksen kiinteä leveys olettaa, että kuitti täyttää kuvan; esikäsittelyä ei voi keskeyttää kesken; hylättyjen vaihtoehtojen asetukset ovat yhä koodissa. **Siirretty V6:een ja V8:aan** (päätös 0007).

### V6 Testisovellus iPhonella

- [x] Tunnistus työsäikeessä (uusi säie ajoa kohden), edistyminen vaiheittain, keskeytys lopettaa säikeen heti, jumiutumisvahti 120 s: `receipt-lab/src/recognition/` — **T** yksikkötesteillä (viestien tarkistus, asetukset, vaiheajat, ajo valemoottorilla, säikeen lopetus kaikilla poluilla valetyösäikeellä) ja koonnilla; selaimessa ajamatta
- [x] PDF-kuitit (M5) selaimessa: pdf.js:n moderni koonti ja sen worker omasta koonnista, ladataan vasta PDF:lle (päätös 0005:n avoin kohta) — **T** koonnilla; selaimessa ajamatta
- [x] Ajanotot: mallien lataus (`modelDownloadMs`), luku välimuistista (`modelReadMs`), mallien käynnistys (`loadMs`) ja tunnistuksen vaiheet erikseen; WebAssembly-muisti — toteutettu; selaimessa ajamatta
- [x] Lokinäkymä (localStorage, ei kuittisisältöä) ja kaatumisen tunnistus (ajomerkintä, kaatunut ajo kirjataan virheeksi) — **T** yksikkötesteillä
- [x] Mallit omalta sivustolta (`public/receipt-lab/models/`, lisenssi ja lähdetiedot), tila ja koko, poisto ja uudelleenlataus, SHA-256 joka käytöllä — **T** yksikkötesteillä oikeilla mallitiedostoilla
- [x] Tulosten vienti JSON-tiedostona (jakovalikko tai lataus) ja `npm run import-lab` → mittaustyökalu; ajot säilyvät laitteella enintään 24 h — **T** yksikkötesteillä
- [x] CSP `'wasm-unsafe-eval'` vain receipt-labiin, service worker 0.2.0 tallentaa `.wasm`/`.mjs`:n, ei malleja eikä kuvia — **T** yksikkötesteillä
- [x] Kolmannen osapuolen ilmoitukset (`public/receipt-lab/THIRD-PARTY-NOTICES.txt`), päätös 0008, README:n testiohje
- [x] Selaintesti: ohitettu tietokoneella, testattu suoraan iPhonella (mallien lataus, kuva- ja PDF-tunnistus, vienti jakovalikolla) — **i**. Peruutusta, mallien poistoa ja kaatumisilmoitusta ei raportoitu erikseen testatuiksi
- [x] **Hyväksymiskriteeri (i):** jokainen kuitti ajettu ≥ 3 kertaa, tulokset vastaavat tietokoneen tuloksia — **i** 3.12.2026: kaikki 16 kuittia × 3 (13 kuvaa, 3 PDF:ää), 48 ajoa, 0 virhettä; ks. alla
- [x] code-reviewer-katselmointi tehty ja havainnot käsitelty (ks. alla)
- [x] Käyttäjän hyväksyntä 3.12.2026

Testit 3.12.2026 (**T**): `npm test` 434/434 läpi (1 vain receipt-labia koskeva testi ohitetaan counterissa), `npm run typecheck` ja `npm run build` onnistuvat. Koonnissa ei ole ulkoisia ajonaikaisia osoitteita eikä evalia; ONNX Runtimen WebAssembly 14,8 Mt (pakattuna 3,9 Mt), tunnistuksen työsäie 115 kt, pdf.js 444 kt + worker 1,3 Mt (ladataan vain PDF:lle). Kehitysjoukon M1-tulokset ennallaan muistimittauksen siirron jälkeen (valokuvat 21/30, WASM 132 Mt).

Katselmoinnin havainnot ja käsittely (hyväksytty huomautuksin, ei kriittisiä):

- 24 h laskettiin viimeisestä tallennuksesta, ei ajon alusta → ajokohtainen raja latauksessa, tallennuksessa ja ennen vientiä, testit. **Korjattu.**
- Service worker: epäonnistunut välimuistiin kirjoitus (tila täynnä) kaatoi myös vastauksen (15 Mt:n WASM) → vastaus palautetaan aina, testi. **Korjattu.**
- Kaatumisen tunnistus: päivityspainike ajon aikana ja iOS:n taustasulku näkyivät kaatumisina → päivitys estetty ajon ajaksi, taustalla olo kirjataan ja erotetaan kaatumisesta, testi. **Korjattu.**
- Säikeen lopetus ilman testejä, ei aikakatkaisua → valetyösäietestit kaikille poluille, jumiutumisvahti 120 s ilman viestiä. **Korjattu** (ocr-specialist). Avoinna (i): taustalla olo voi laukaista vahdin turhaan.
- Epäonnistuneet ajot kuluttivat ajokertanumeroita, tuonti korvasi aiemman ajon → vain onnistuneet numeroidaan, tuonti ei korvaa, README. **Korjattu.**
- `'wasm-unsafe-eval'` luultavasti tarpeeton, koska meta-CSP ei koske työsäiettä → kirjattu päätökseen 0008, säilytetään, kokeillaan myöhemmin. **Dokumentoitu.**
- ONNX Runtimen WebAssemblyyn käännettyjen kirjastojen ilmoitusliite puuttuu (GitHub ei ole tavoitettavissa kehitysympäristöstä) → **avoinna**, lisätään ennen lopullista sovellusta.
- Kommentit (`sw.js`, `protocol.ts`). **Korjattu.**

iPhone-testi 3.12.2026 (**i**, iPhone 11 Pro Max, kotinäytön PWA, versio 0.2.0; selaimen tunniste kertoo Safari 27.2:n): 13 kuvakuittia × 3 = 39 ajoa, 0 epäonnistumista, 0 kaatumista. Tunnistus kokonaisuudessaan mediaani 4,1 s ja enintään 9,0 s (enimmäisaika ensimmäisellä ajolla, kun mallit käynnistyivät kylmiltään 4,0 s; muuten mallien käynnistys 0,4 s). WebAssembly-muisti enintään 126 Mt. Käyttäjän arvio: nopeus hyvä, saa olla hitaampikin, jos tarkkuus paranee.

PDF-kuitit (**i**, sama päivä): 3 × 3 ajoa, 0 virhettä, PDF:n luku mediaani 0,1 s (ensimmäisellä kerralla pdf.js:n lataus 0,7 s, yhteensä 1,4 s). Kaikki 9 ajoa täsmälleen samat kuin tietokoneella (ajo `pc-v6-m5`); kehitysjoukon PDF:t 10/10 riviä.

Vertailu tietokoneeseen (sama koodi, ajo `pc-v6`):

- Saman kuitin kolme iPhone-ajoa olivat keskenään täsmälleen samat kaikissa 13 kuitissa (deterministinen).
- PNG-kuvat (kuvakaappaukset) täsmäsivät tietokoneeseen tavulleen. JPEG-valokuvista osa poikkesi muutaman rivin osalta (kehitysjoukko: 12/27 ajoa täsmälleen samat; testijoukko vain koostetusti: 0/12 täsmälleen samat, rivejä samat 84/114). Todennäköinen syy on JPEG-purku: selain (Safari) ja tietokoneen jpeg-js tuottavat hieman eri pikselit.
- Tarkkuus on sama: kehitysjoukon valokuvat iPhone 21/30 riviä (kaikki kolme ajoa) ja tietokone 21/30, kuitit 0–1 korjauksella 3/7 molemmissa, merkintöjen kattavuus 11/11 ja 10/10, väärät hälytykset 8/19 ja 9/19; kuvakaappaukset 15/15 molemmissa.

Avoinna: hylättyjen esikäsittelyvaihtoehtojen asetukset ovat yhä ydinkoodissa (mittaustyökalu käyttää niitä); karsinta V8:ssa, jos ratkaisu valitaan.

### Tarkkuusanalyysi V6:n jälkeen (käyttäjän pyyntö 3.12.2026, ennen V7:ää)

Kehitysjoukon valokuvat (7 kuittia, 30 riviä, ajo `pc-v6`; iPhonen tarkkuus sama). Virheellisiä vastausrivejä 9; kaikki oli merkitty tarkistettaviksi.

| Syy | Rivejä | Vaikuttaa summaan | Esimerkki virhetyypistä |
| --- | --- | --- | --- |
| Tekstin paikannus ei löytänyt riviä | 0 | – | kaikki teksti löytyi tekstilaatikoista |
| Jäsennin: hinnan perässä luettu ALV-koodi esti hinnan tunnistuksen | 1 | kyllä (hinta puuttui) | ALV-kirjain luettiin numeroksi |
| Jäsennin: nimi omalla rivillään, määrä ja hinta seuraavalla rivillä (`1 @ hinta`), loppusumman arvo eri rivillä kuin otsikko | 1 (+1 ylimääräinen rivi) | kyllä (maksurivi tulkittiin tuotteeksi) | toinen kauppaketju kuin aiemmissa |
| Merkkien luku: l ↔ 1 yksiköissä (ml, l, rl) | 3 | ei | |
| Merkkien luku: suomen kirjain luettu vieraaksi merkiksi (ä → ã) | 1 | ei | |
| Merkkien luku: yksittäinen merkki väärin tai alku puuttuu (rypistynyt kuitti) | 2 | ei | |
| Haalistunut rivi: nimi lukukelvoton myös vastauksessa, hinta luettiin väärin | 1 | kyllä (hinta puuttui) | |

Johtopäätökset: paikannus ei ole pullonkaula, joten isompi paikannusmalli ei ole perusteltu. 7/9 virhettä on nimissä ja hinta on oikein; 3/9 vaikuttaa summaan. Ehdotetut korjaukset (odottavat käyttäjän päätöstä): jäsentimen yleiset rivirakenteet, tunnistuksen merkistön rajaus suomen/ruotsin/englannin merkkeihin, yksikkösanojen korjaus numeron perässä, epävarmojen rivien toinen lukukerta vaihtoehtoisella rajauksella.

Toteutus 3.12.2026 (päätös 0009, hyväksytty 3.12.2026): korjaukset 1–3 oletuksiksi, toinen lukukerta hylätty ja poistettu. Kehitysjoukko (**T**, ajo `pc-acc2`): valokuvat 26/30 riviä (oli 21/30), korjauksia 5 (oli 13), kuitit 0–1 korjauksella 6/7 (oli 3/7), merkintöjen kattavuus 4/4, väärät hälytykset 13/17, loppusumma täsmää 5/7; kuvakaappaukset 15/15; PDF 10/10. Aika ennallaan (mediaani 2,6 s tietokoneella), WebAssembly-muisti 132 Mt. Testit 467/467 (1 ohitettu), typecheck ja build läpi. Sovellusversio 0.3.0. iPhonella ajamatta.

iPhone-tarkistus 3.12.2026 (**i**, versio 0.3.0, 16 kuittia × 1, ajo `iphone-v03-1`): 0 virhettä, 0 kaatumista; kuvat mediaani 4,1 s, enintään 7,9 s; WebAssembly-muisti 126 Mt. Kehitysjoukko iPhonella: valokuvat 24/30 riviä (ennen korjauksia 21/30; tietokoneella nyt 26/30), kuitit 0–1 korjauksella 4/7 (ennen 3/7; tietokone 6/7), merkintöjen kattavuus 7/7, väärät hälytykset 11/18, loppusumma täsmää 3/7; kuvakaappaukset 15/15; PDF 10/10 (täsmälleen samat kuin tietokoneella).

Ero tietokoneeseen johtuu JPEG-purun pikselieroista: kahdessa valokuvassa iPhone luki yksittäisen merkin toisin (alennuksen miinusmerkki puuttui → väärä rivisumma ja ylimääräinen rivi; hinta luettiin väärin → hinta puuttuu). Kaikki virheet olivat merkittyjä. Johtopäätös: korjaukset siirtyvät iPhonelle osittain (+3 riviä, tietokoneella +5), ja rajatapausten valokuvat ovat herkkiä pienille pikselieroille. Koska B7:n kriteerit koskevat iPhonea, V8:n testijoukko mitataan iPhonen ajoista, ei tietokoneen.

Katselmointi (code-reviewer, hyväksytty huomautuksin) ja käsittely:

- Tärkeä: merkistön rajaus muutti à:n ä:ksi ja rikkoi määrärivit (`2 KPL à 1,04`) → à ja muut kuittimerkit sallittu, testi purusta jäsentimeen. **Korjattu.**
- Yläosasta yhdistetty nimi ilman merkintää → uusi merkintä `name-from-header`. **Korjattu.**
- ALV-koodisääntö liian laaja → `^[48]$`. **Korjattu.**
- Toisen lukukerran vikoja ja ylläpitokuorma → poistettu kokonaan. **Korjattu.**
- Työsäie hyväksyi tuntemattoman merkistöasetuksen → vain tunnetut arvot, testi. **Korjattu.**
- Testeissä oli kehitysjoukon kuittien arvoja (pääagentin vuototarkistus) → korvattu keksityillä. **Korjattu.**
- Jo ennestään ollut: ensimmäinen tuoterivi saattoi kadota hiljaa, jos hinta oli vähän sarakkeen vieressä (pääagentin löytö) → hinta hyväksytään merkinnällä `price-off-column`, testit. **Korjattu.**

### V7 Selaimen kuva–kielimalli (M3), rajattu kokeilu

- [x] Selvitys (ocr-specialist, lähteineen): pienin realistinen ehdokas Florence-2-base-ft (0,23 B, int8 noin 275 Mt, MIT, koulutettu englanniksi). Muut ehdokkaat (Granite-Docling, GLM-OCR, PaddleOCR-VL, Florence-2-large) liian suuria tai eivät tue suomea. ORT:n WebGPU-polulla tunnettuja kaatumisia iOS 26:lla. Selainprosessin muistiraja 4 Gt:n iPhonella arviolta 1,4–2 Gt (ei varmistettu lähteestä).
- [x] Käyttäjän päätös 3.12.2026: pelkkä muistikoe, malli Hugging Facesta (päätös 0010)
- [x] Muistikoe toteutettu: koesivu `receipt-lab/vlm.html` (oma CSP, ainoa ulkoinen yhteys), oma ohut toteutus ORT 1.31.1:n päälle (WASM, 1 säie), mallit omassa välimuistissa SHA-256-tarkistuksin, työsäie ajoa kohden, kaatumisen tunnistus. Ei uusia npm-paketteja — **T** yksikkötesteillä ja koonnilla
- [x] Mittaus tietokoneella (**T**, kehitysjoukon kuvat r04, r05, r15): WebAssembly-muistin huippu 508 Mt (kuvaenkooderi), prosessin RSS enintään 1,0 Gt; kuvaenkooderi 12,6–13,7 s, dekooderi 25–28 ms/token, ajo yhteensä 18,5–23,5 s. Tekstin laatu heikko: 768 × 768 -venytys tekee kuitin pienestä tekstistä lukukelvotonta. Arvio iPhonelle 35–60 s kuvaa kohden
- [x] Katselmointi (code-reviewer, tietoturva): hyväksytty huomautuksin, ei kriittisiä. Korjattu (**T** testeillä ja koonnilla):
  - Koe vaatii valmiiksi ladatun mallin, ja ohje kehottaa käynnistämään sovelluksen uudelleen latauksen jälkeen, jotta latauksen muisti ei sekoitu mittaukseen.
  - Ajo, jonka aikana sivu oli taustalla, kirjataan taustakeskeytykseksi (`background`) eikä virheeksi.
  - `huggingface.co` rajattu lukitun revision polkuun. Uusi testi varmistaa, ettei kokeen työsäikeen koodi lataa mitään verkosta (työsäie ei saa sivun CSP:tä).
  - Lopetusehto lasketaan viimeisistä viidestä loppuun asti kulkeneesta ajosta; perutut ja taustakeskeytykset eivät lasketa.
  - Mallin poisto lukitsee sivun poiston ajaksi.
  - Ei korjattu: roolien yleinen tyypitys (pieni) ja yhteinen loki pääsivun kanssa (tarkoituksellinen).
- [x] Muistikoe iPhonella (**i**, versio 0.4.0, 5 ajoa):
  - Neljä ajoa onnistui, ja yksi (ajo 4) kaatui: sivu latautui uudelleen kesken ajon samalla kuvalla, jonka kolme aiempaa ajoa olivat kestäneet.
  - WebAssembly-muistin huippu oli joka ajossa 508 Mt, sama kuin tietokoneella.
  - Ajo kesti yhteensä 24,6–28,7 s. Siitä kuvaenkooderi vei 17,9–18,3 s, tekstienkooderi 2,2 s ja 64 tokenin tuotto 2,0 s (31 ms/token). Ensimmäinen ajo on hitaampi, koska istuntojen luonti vie silloin 3,6 s.
  - Viides ajo tehtiin eri kuvalla. Muisti ja ajat eivät muuttuneet, koska malli skaalaa jokaisen kuvan kokoon 768 × 768.
- [x] Tarkkuusmittaus: **ei tehdä** (käyttäjän päätös 3.12.2026). Syyt ovat kaatumisriski B7:n 20 ajon ehtoa vasten, hitaus ja heikko tekstin laatu (päätös 0010, "Tulos ja jatkopäätös").
- [x] **Lopetusehto:** kaatuminen tai uudelleenkäynnistys ≥ 2/5 ajossa. **Ei täyttynyt (1/5).** B7:n pakollinen ehto (0 kaatumista 20 peräkkäisessä ajossa) ei kuitenkaan todennäköisesti täyttyisi: jos kaatumisen todennäköisyys on noin 1/5, 20 ajoa ilman kaatumista onnistuu noin 1 %:n todennäköisyydellä.
- [x] Tulos kirjattu (Mittaustulokset)
- [x] Käyttäjän hyväksyntä 3.12.2026: V7 päätetään muistikokeeseen

### V8 Tulosraportti ja päätös

- [x] V7:n koesivu poistettu (versio 0.5.0, **T** testeillä ja koonnilla). Poistettiin koesivu, työsäie, `vlm-probe`-työkalu, Florence-2 mallilistalta ja CSP-poikkeus. Uusi testi varmistaa, ettei millään sivulla ole ulkoista `connect-src`:tä. Pääsivu poistaa käynnistyessään puhelimeen jääneen V7-mallin (noin 275 Mt) ja kokeen tallennetut ajot. Pääsivun tunnistuskoodi on palautettu iPhonella testattuun 0.3.0:n tilaan, joten testijoukko mitataan jo testatulla polulla. Katselmointi (code-reviewer): hyväksytty huomautuksin. Korjattu: välimuisti poistetaan ennen avaimia. Siivouskoodi (`legacy-cleanup.ts`) poistetaan, kun iPhone on ajanut 0.5.0:n ja tallennustilan näkymä on vahvistanut, että malli on poistettu.
- [x] Mittarit testijoukolla tietokoneella (**T**, ajo `pc-v8-app`: valokuvat M1:llä ja PDF M5:llä, kuten sovelluksessa):
  - Kuitit 0–1 korjauksella 1/5 (20 %).
  - Rivitarkkuus 10/22 (45 %, 95 %:n luottamusväli 27–65 %).
  - Merkintöjen kattavuus 20/21 (95 %).
  - Loppusumma täsmää 1/5:ssä.
  - 14 ylimääräistä ja 5 puuttuvaa riviä.
  - Kehitysjoukossa tulos oli 26/30 riviä, joten jäsennin ei yleisty kehitysjoukon ulkopuolisiin kuitteihin.
- [x] Mittarit testijoukolla iPhonella: **ei ajettu** (käyttäjän päätös 3.12.2026, koska tulos ei voinut muuttaa johtopäätöstä). Poikkeama kirjattu päätökseen 0011.
- [x] Vertailu B7:n kriteereihin. Pakolliset ehdot kuitit 0–1 korjauksella (20 %) ja rivitarkkuus (45 %) eivät täyty. Laskenta, merkinnät (95 %), kaatumattomuus (kehitysjoukko 0/64) ja aika (4,1 s) täyttyvät. PDF-kuitit ovat oikein myös testijoukossa.
- [x] Käyttäjän päätös 3.12.2026: pilvitunnistusta (B9) ei oteta käyttöön, joten A9:n kirjautumisvaatimusta ei tarvitse muuttaa.
- [x] Suositus ja päätösdokumentti: `docs/decisions/0011` (ehdotus). Suositus A: kuittilaskuri paikallisella tunnistuksella niin, että tunnistus on luonnos ja käyttäjä tarkistaa merkityt rivit ja summien erotuksen. EV-01 ja EV-02 muuttuvat tavoitteiksi (vaatii luvan).
- [x] **Käyttäjän päätös 3.12.2026: vaihtoehto A.** Kuittilaskuri tehdään paikallisella tunnistuksella, ja tunnistus on luonnos, jonka käyttäjä tarkistaa. EV-01 ja EV-02 ovat nyt tavoitteita (päätös 0011).

### S0 Pohja ja yhteinen tunnistus

- [x] Selainpuolen tunnistus siirretty yhteiseksi (`shared/receipt-browser/`). Mallivarasto saa sovellustunnisteen parametrina (välimuisti `<sovellus>-models-pp-ocrv5-mobile-2`), ja mallit ovat yhteisessä hakemistossa `public/models/`. Loki ja ajomerkintä tallennetaan sovelluksen etuliitteellä (`appStorage`). Kuittitestin avaimet pysyvät ennallaan. — **T**
- [x] Kuittitesti käyttää siirrettyä koodia, versio 0.6.0. Mallit ladataan kerran uudelleen uudesta osoitteesta (13 Mt), ja vanha välimuisti (`receipt-lab-models-pp-ocrv5-mobile`) poistuu, kun lataus onnistuu. — **T** yksikkötesteillä (myös tarkalla vanhalla nimellä) ja koonnilla; selaimessa ajamatta
- [x] Kuittilaskurin pohja: `receipt-calculator` (manifest, service worker 0.1.0, kuvakkeet, CSP, lisenssit, linkki portaalissa) ja PWA-testit kolmelle sovellukselle. CSP:ssä ei vielä ole `'wasm-unsafe-eval'`:ta; se lisätään S2:ssa, kun tunnistus otetaan käyttöön (samalla päivitetään `pwa-structure.test.ts`). — **T** (499 testiä, tyyppitarkistus, koonti)
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä. Korjattu:
  - T-merkinnän tarkennus.
  - Testi vanhan välimuistin tarkalla nimellä.
  - Lokifunktiot hyväksyvät vain `appStorage`n tekemän säilön (tyyppi `AppStore`), joten etuliitteetöntä avainta ei voi tallentaa vahingossa.
  - Päätökseen 0008 merkintä siirrosta.
  - CSP-poikkeama kirjattu.
- [x] iPhone (**i**, käyttäjä 3.12.2026: toimii):
  - Kuittilaskuri asentuu kotinäytölle erikseen.
  - Kuittitesti päivittyy versioon 0.6.0, lataa mallit ja tunnistaa kuvan ja PDF:n.
  - Tallennustilassa ei näy vanhaa mallivälimuistia (`receipt-lab-models-pp-ocrv5-mobile`) eikä V7-mallia.
- [x] Käyttäjän hyväksyntä 3.12.2026

### S1 Laskelman tila ja tallennus

- [x] V7:n siivouskoodi poistettu Kuittitestistä, koska iPhone vahvisti mallin poistuneen (versio 0.6.1). — **T**
- [x] Laskelman tila (`receipt-calculator/src/state/`):
  - Rivit, korjaukset, lisäykset ja poistot, alennukset ja painettu summa sekä jakovalinnat ja pikatoiminnot (VR-06, VR-07, VR-09–VR-11).
  - Kumoaminen (VR-12).
  - Yhteenveto, joka laskee jaon aina laskentaytimellä: T, erotus ja tarkistettavat rivit (VR-08, VR-13).
  - Summia ei koskaan lasketa uudelleen. — **T**
- [x] Tallennus (`src/storage/`): yksi laskelma avaimella `receipt-calculator:calculation`, enintään 24 h lukemisesta. Vanha, virheellinen tai tulevaisuuteen päivätty tallennus poistetaan. Kuvaa ja tunnistuksen sisäistä dataa ei tallenneta (VR-15–VR-18). — **T**
- [x] Testit: A5:n esimerkit ja ominaisuudet tilan kautta (fast-check), muokkaus, rajat, kumoaminen, tallennus ja korruptoitunut data. Yhteensä 534 testiä läpi, tyyppitarkistus ja koonti onnistuvat.
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä. Korjattu:
  - Tallennuksen jäsennin hylkää tunnisteet, jotka eivät ole `nextId`:tä pienempiä, päällekkäiset ryhmätunnisteet ja rivin, joka on kahdessa ryhmässä.
  - Vanhentuva tunnistuksen erotusvaroitus suodatetaan pois.
  - Jakovirhe palautetaan vakaana koodina (`splitProblem`).
  - T otetaan laskentaytimestä.
  - Ryhmäalennukset mukana ominaisuustesteissä, ja testi kohdistuksesta poiston jälkeen.
  - Kellon siirrolle 5 minuutin toleranssi.
  - Määrän yläraja 10 000, jotta tarkistuksen tulo pysyy turvallisena kokonaislukuna.
  - Avaimen nimi `calculation` päivitetty suunnitelmaan C5.
- [ ] Muistiin myöhempiin vaiheisiin (katselmointi):
  - S3: tarvitaanko ryhmäalennuksen lisäys ja sen rivien vaihto?
  - S4: Tyhjennä nollaa myös kumoamishistorian.
- [x] Käyttäjän päätös 3.12.2026: 24 tuntia lasketaan kuitin lukemisesta.
- [x] Käyttäjän hyväksyntä 3.12.2026

### S2 Syöttö ja tunnistus

- [x] Aloitusnäkymä: yksi "Kuvaa tai valitse kuitti" (kamera, kuva tai PDF), luku alkaa heti valinnasta, vihje sähköisestä kuitista ja "Jatka edellistä" (VR-01, VR-02, VR-15). — **T**
- [x] Lukeminen (`src/recognition/read-receipt.ts`): PDF tekstikerroksesta, kuva työsäikeessä; puuttuvat mallit ladataan ensin ja latauksen koko näytetään (EV-06). Edistyminen vaiheittain suomeksi, Keskeytä (VR-04, VR-19). — **T**
- [x] Virheet suomeksi (`read-messages.ts`): keskeytys, mallien lataus, tila täynnä, puuttuvat tai vioittuneet mallit, jumiutuminen, muisti, kuva, PDF, salasana-PDF, ei rivejä. "Yritä uudelleen" samalla tiedostolla vain, kun siitä voi olla apua; "Vaihda kuva" aina (VR-05). — **T**
- [x] Väliaikainen tulosnäkymä: rivit, tarkistettavat rivit, alennukset, yhteensä ja erotus loppusummaan (hintoja ei muuteta). Laskelma tallennetaan 24 tunniksi; kuvaa ei tallenneta (VR-15–VR-17, TS-03). Varsinainen tarkistus tulee S3:ssa. — **T**
- [x] Kaatumisen tunnistus (ajomerkki, taustalle siirtymisen erottelu) ja loki ilman kuitin sisältöä. Päivityspainike estää uuden luvun ennen uudelleenlatausta. — **T**
- [x] Asetukset ja tiedot: mallien tila, poisto ja uudelleenlataus (VR-20), versio 0.2.0 ja päivitys, tallennustila, loki. — **T**
- [x] CSP:hen `'wasm-unsafe-eval'` (tunnistus), `pwa-structure.test.ts` päivitetty. Muotoilu siirretty `shared/ui/format.ts`:ään (Kuittitesti käyttää samaa).
- [x] Testit: lukemisen kulku valeriippuvuuksilla (PDF, kuva, mallien lataus, keskeytys, virheet), virheluokittelu, tulostekstit, versio = sw.js. Yhteensä 571 testiä läpi, tyyppitarkistus ja koonti onnistuvat.
- [x] Savutesti tietokoneella (headless Chrome, koonnin esikatselu, paikalliset testikuitit): PDF 9 riviä; kuva mallien latauksella noin 5 s, 8 riviä; keskeytys ja uudelleenyritys; "Jatka edellistä" uudelleenlatauksen jälkeen; kaatumisilmoitus. Tallennusavaimet ja välimuistit vain sovelluksen etuliitteellä. — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei vakavia. Korjattu:
  - Tiedoston viaksi luokitellaan PDF:ssä vain tiedoston rakennevirheet ja kokorajat; esim. pdf.js:n latausvirhe sallii uudelleenyrityksen.
  - Poistettu lupaus "toimii ilman verkkoa" (WebAssembly ja pdf.js tallentuvat välimuistiin vasta käytettäessä ja vaihtuvat päivityksessä; EV-09 sallii verkon).
  - Puuttuvat tai vioittuneet mallit omana virheenään ("yritä uudelleen, ladataan uudestaan").
  - `try` alkaa heti varatun tilan jälkeen; Keskeytä näyttää "Keskeytetään…"; päivityspainike asettaa varatun tilan; OOM tunnistetaan muistivirheeksi.
  - Tiedostonvalinnan painikkeet näyttävät estetyiltä varattuna; kosketusalue vähintään 44 px.
- [x] Muistiin S6:een (katselmointi): tiedostonvalinnan label-painikkeiden VoiceOver-roolit; edistymispalkki alkaa nollasta mallien latauksen jälkeen (oma vaiheensa). Käsitelty S6:ssa.
- [x] iPhone-tarkistus kotinäytön PWA:na 3.12.2026 (hyväksymisehto): päivitys 0.2.0:aan, kuva mallien latauksella, PDF, keskeytys ja uudelleenyritys sekä "Jatka edellistä" uudelleenavauksen jälkeen toimivat (käyttäjä: "Kaikki toimii"). — **i**
- [x] Käyttäjän hyväksyntä 3.12.2026

### S3 Tarkistus ja korjaus

- [x] Tarkistusnäkymä (`src/views/review.ts`) korvaa S2:n väliaikaisen tuloslistan:
  - Ylimpänä yhteenveto: yhteensä (rivit ja alennukset), kuitin loppusumma (muokattavissa, voi merkitä tuntemattomaksi) ja erotus selityksineen (VR-08). — **T**
  - Merkityt rivit korostettuina syineen; "Tarkista seuraava (N)" käy ne läpi kuitin järjestyksessä, kukin kerran. — **T**
  - Rivin muokkaus napauttamalla: tyyppi, nimi, määrä ja yksikkö, yksikköhinta, alennus, pantti, summa; poisto ja lisäys (VR-06, VR-07). Summaa ei lasketa itsestään; määrä × hinta -ristiriita ja hinta ilman alennusta ja panttia näytetään vihjeenä. — **T**
  - Koko ostoksen alennuksen lisäys, muokkaus ja poisto; ryhmäalennuksen summan muokkaus ja poisto (VR-06). — **T**
  - Kumoa-painike ja ilmoitus Kumoa-painikkeella poiston jälkeen; tallennus jokaisen muutoksen jälkeen (C5). — **T**
  - "Syötä kuitti käsin" aloitusnäkymässä ja virhenäkymässä; tyhjä laskelma korvaa edellisen vasta ensimmäisestä rivistä. — **T**
- [x] Euromäärät sentteinä merkkijonoaritmetiikalla (`input-parse.ts`); alennus ja pullonpalautus aina ≤ 0, pantti ≥ 0 kirjoitetusta etumerkistä riippumatta (iPhonen desimaalinäppäimistössä ei ole miinusta), ei −0:aa. Rajoitus: negatiivista tuoteriviä (hyvitys) ei voi kirjoittaa iPhonen näppäimistöllä. — **T**
- [x] `extendedCents` vietiin ulos laskentaytimen tarkistuksista (vihjeen laskenta sama kuin merkinnässä).
- [x] Testit: jäsennys (myös fast-check: sentit → teksti → sentit), lomake, etumerkit, vihjeet, yhteenveto ja tarkistuskierros. Yhteensä 601 testiä läpi, tyyppitarkistus ja koonti onnistuvat. Versio 0.3.0; palautteen muutosten jälkeen 602 testiä, versio 0.4.0.
- [x] Savutesti tietokoneella (headless Chrome, koonnin esikatselu, paikallinen PDF-kuitti), 28 kohtaa: muokkaus ja erotus, vihje, peruutus, kumoaminen, poisto ja kumoaminen ilmoituksesta, lisäys ja validointi, pullonpalautus, loppusumma, ostoksen alennus, säilyminen uudelleenlatauksessa, peruttu käsin syöttö ei korvaa laskelmaa, käsin syöttö, tarkistuskierros, HTML-nimi tekstinä. Löysi ja korjattiin: tyhjästä alennuksesta −0, ja dialogin myöhässä tuleva `close`-tapahtuma katkaisi tarkistuskierroksen. — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä. Korjattu:
  - Käsin syöttö ei poista tallessa olevaa laskelmaa ennen ensimmäistä riviä.
  - Summakentän nimi "Rivin summa € alennuksen ja pantin kanssa" ja vihje hinnasta ilman niitä (A5).
  - Kumoa-painike vain ilmoituksissa, joihin liittyy kumottava toiminto; ilmoitus myös, kun ryhmäalennus poistetaan nollalla tai rivi poistuu ryhmästä.
  - Ilmoitus kotipalkin yläpuolelle; otsikko "Yhteensä (rivit ja alennukset)"; käyttämätön tyyppi ja päällekkäinen sisennys poistettu.
- [x] Käyttäjän päätös 3.12.2026: uuden ryhmäalennuksen lisäystä ei tarvita nyt; puuttuvan ryhmäalennuksen voi kirjata ryhmän tuoterivin alennukseksi. Harkitaan käytön perusteella.
- [x] C4: jako samassa tarkistusnäkymässä (käyttäjän ohje S4:n alussa).
- [x] iPhone-tarkistus kotinäytön PWA:na 3.12.2026 (versio 0.3.0): korjaus, poisto ja kumoaminen, lisäys, loppusumma ja säilyminen toimivat (käyttäjä: "Kaikki vaikuttaa toimivan oikein"). — **i**
- [x] iPhone-palaute 3.12.2026 ja muutokset (versio 0.4.0):
  - Rivin avaaminen avasi heti Tyyppi-valikon (iOS avaa valikon, kun se saa kohdistuksen). Kohdistus nyt otsikossa. — **T**
  - Summat rivien ja alennusten alle (käyttäjän valinta). — **T**
  - "Näytä kuitti": kuva tai PDF muistissa sovelluksen ollessa auki, ei tallennusta (käyttäjän päätös; suunnitelma C2, C5 ja C9 kohta 5 päivitetty). Kuva blob-osoitteesta (CSP `img-src 'self' blob:`, testi), PDF piirretään pdf.js:llä kankaalle ilman fontteja; suurennus; muisti vapautetaan suljettaessa. Uudelleenavauksen jälkeen kuvaa ei tarjota. — **T** (savutesti: PDF piirtyy tekstinä, kuva näkyy, vapautus, ei tarjota uudelleenlatauksen jälkeen)
- [x] Katselmointi (code-reviewer, tietoturvaa koskeva muutos): hyväksytty huomautuksin, ei vakavia; kuva tai PDF ei päädy pysyvään tallennukseen ja CSP on rajattu. Korjattu: kankaiden muisti vapautetaan heti suljettaessa (leveys ja korkeus nollaan), piirtoleveys enintään 1600 px ja kaikki sivut yhteensä enintään 8 Mpx, käynnissä oleva piirto perutaan suljettaessa, tiedostoviite vapautetaan kun laskelma vaihtuu, otsikon kohdistusreunus pois. Ei korjattu: JPX/JBIG2-kuvia sisältävä PDF voi näkyä ilman kuvia (pdf.js:n wasm-purkajia ei ladata); sähköisissä kuiteissa teksti on tekstiä. — **T** (savutesti kahdella PDF:llä ja valokuvalla)
- [x] iPhone 3.12.2026, versio 0.4.0: "Toimii hyvin" (käyttäjä ei testannut kaikkia kohtia). — **i** (osittain)
- [x] Käyttäjän hyväksyntä 3.12.2026 (tulkittu viestistä "Toimii hyvin" ja S4:n aloituspyynnöstä)

### S4 Jako ja tulos

- [x] Käyttäjän ohje 3.12.2026: "poisto ja puolitus tuoteriveille helposti ja minimalistisesti: roskis-toggle vasempaan reunaan ja ½ on/off oikeaan". Ratkaisee C4:n avoimen kysymyksen: jako tehdään samassa tarkistusnäkymässä.
- [x] Jakovalinnat riveillä (VR-09): roskakori = "Poista" (rivi ei kuulu kaverille, jää kuittiin ja summiin, himmennetään), ½ = Puoliksi, kumpikin pois = Kokonaan (oletus). Valinnat poissulkevat; uusi painallus palauttaa Kokonaan. Myös pullonpalautuksille (A5). — **T**
- [x] Ilmoitus Kumoa-painikkeella poiston ja puolituksen jälkeen; myös Kumoa-painike (VR-12). — **T**
- [x] Pikatoiminnot (VR-10, VR-11): Kaikki kokonaan, Kaikki puoliksi, Palauta valinnat (korjaukset ja lisätyt rivit säilyvät), Tyhjennä laskelma (vahvistus, tallennus poistetaan, kumoamishistoria nollataan; VR-17 ja S1:n muistiinpano). — **T**
- [x] Kiinteä tulospalkki alareunassa (VR-13, VR-14): "Kaveri maksaa X €" suurimpana, alla kuitin summa ja oma osuus; negatiivinen muodossa "Maksat kaverille X €"; mahdoton jako selitetään eikä lukua näytetä. Tulos aina laskentaytimestä (A5). — **T**
- [x] Testit: tulospalkin tekstit kaikilla A5:n viidellä esimerkillä ja mahdoton jako; muuttumaton pikatoiminto palauttaa saman olion. Yhteensä 608 testiä läpi, tyyppitarkistus ja koonti onnistuvat. Versio 0.5.0.
- [x] Savutesti tietokoneella (headless Chrome, iPhone-kokoinen näyttö): A5:n viisi esimerkkiä käsin syötettyinä antavat laskentaytimen testien tulokset (hyväksymisehto, **T**); painikkeet, kumoaminen, pikatoiminnot, mahdoton jako, valinnan säilyminen muokkauksessa ja uudelleenlatauksessa, tyhjennys. S3:n savutesti edelleen läpi. — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei vakavia. Korjattu: käsin aloitetussa, vielä tallentamattomassa laskelmassa pikatoiminto tai Tyhjennä ei enää korvaa eikä poista aiempaa tallennettua laskelmaa (muuttumaton pikatoiminto ei ole kumoamisaskel eikä tallennus; savutestissä); tulospalkki ei ole live-alue (VoiceOver ei lue sitä jokaisen muutoksen jälkeen); yliviivaus pois "ei kaverille" -riviltä (pelkkä himmennys); viides A5-esimerkki yksikkötesteihin. — **T**
- [ ] iPhone-tarkistus kotinäytön PWA:na: A5:n esimerkkejä käsin, painikkeet ja tulospalkki. (Ei erikseen; katetaan S6:n lopputestissä.)
- [x] Käyttäjän hyväksyntä 3.12.2026 (tulkittu viestistä "Siirrytään suoraan S6:een")

### S6 Viimeistely ja hyväksyntä

- [x] Käyttäjän päätös 3.12.2026: "Siirrytään suoraan S6:een". S4 hyväksytty, S5 (käsin rajaus) siirretty käyttöönoton jälkeiseksi (suunnitelma C6 sallii).
- [x] Lukutilasto asetuksissa (`src/diagnostics/read-log.ts`): luvut, kuvat ja PDF:t, onnistuneet, virheet, keskeytykset, kaatumiset (sovellus sulkeutui kesken luvun etualalla), taustalla suljetut, luvut ilman kirjattua lopputulosta sekä kuvan lukuajan mediaani ja pisin. Lasketaan lokista, joka ei sisällä kuitin sisältöä; lokiviestit ja niiden jäsennys samassa moduulissa. Lopputestin näyttö (EV-04, EV-05). — **T**
- [x] Saavutettavuus: tiedostonvalinnan painikkeet `role="button"` (S2:n muistiinpano), lukuvaihe `aria-live`, virheteksti `role="alert"`; 44 pt kosketusalueet, `aria-pressed` jakopainikkeissa (S4). — **T** (VoiceOver vaatii iPhonen)
- [x] Kevyet siirtymät (ilmoitus, ikkunat, painikkeet), vain kun `prefers-reduced-motion` ei pyydä vähennystä (A3). — **T**
- [x] Ei korjata: edistymispalkki alkaa nollasta mallien latauksen jälkeen (vaiheen nimi vaihtuu samalla; kertaluonteinen).
- [x] README: Kuittilaskurin käyttö, lopputesti iPhonella, päivitysohje (app-version.ts).
- [x] PWA- ja iOS-tarkistuslista (IMPLEMENTATION_PLAN, liite) Kuittilaskurille: base-polku, oma manifest (id, start_url, scope, standalone, kuvakkeet), apple-touch-icon ja otsikko, service worker omasta hakemistosta omalla scopella, välimuistit sovelluksen tunnisteella ja vain omien vanhojen poisto, ei kuvia/PDF:iä/blob:-osoitteita välimuistiin, mallien versioitu välimuisti koolla ja poistolla, localStorage-avaimet etuliitteellä (ei IndexedDB:tä), CSP ja WebAssembly testattu iPhonella (S2), textContent, portaalin asennusohje, kotinäytöltä testattu, päivityspolku testattu iPhonella (0.2.0 → 0.4.0). — **T**, osin **i**
- [x] Katselmointi (code-reviewer): ei vakavia havaintoja. Korjattu: lukuaika vain kuvista (PDF alle sekunnin vääristi mediaania) ja koko odotusaika ilman ensimmäistä mallien latausta (EV-05); kaatuminen ja taustalla sulkeutuminen erikseen, hyväksymisehto "Kaatumisia: 0"; luvut ilman lopputulosta näkyvät ("kesken tai tuntematon"); virheteksti asetetaan vasta näkymän avautuessa (VoiceOver lukee ilmoituksen); lukuvaiheen teksti päivittyy vain vaiheen vaihtuessa (ei jatkuvaa luentaa); piilotettu tiedostokenttä `aria-hidden`; lopputestin ohjeeseen versiotarkistus, A5-esimerkki käsin ja tilastotekstin lähetys. — **T** (VoiceOver-kohdat vaativat iPhonen)
- [x] Testit 611 läpi, tyyppitarkistus ja koonti onnistuvat; S3:n ja S4:n savutestit läpi katselmoinnin korjausten jälkeen (lukutilasto: "… onnistui 2. Kaatumisia: 0. Kuvan lukuaika …"). Versio 0.6.0. — **T**
- [x] Käyttäjän palaute iPhonelta ennen lopputestiä (3.12.2026, suunnitelma C9 kohta 6), versio 0.7.0:
  - "Tarkista: …" poistettu riviltä. Oranssi merkki ja otsikon vieressä "N tarkistettavaa"; syy näkyy rivin muokkauksessa.
  - "Tarkista seuraava", "Kumoa" ja "Näytä kuitti" poistettu yläreunasta. Kuitti avautuu rivien alle ("Näytä kuitti" / "Piilota kuitti"), ja kuva tai sivut vapautetaan, kun kuitti piilotetaan tai näkymästä poistutaan.
  - Jakopainikkeista ei enää näytetä ilmoitusta, koska uusi napautus perii valinnan (VR-12). Rivin poistosta ja pikatoiminnoista näytetään edelleen Kumoa-ilmoitus.
  - Merkityt ja merkitsemättömät rivit ovat nyt linjassa: merkki piirretään reunaan siirtämättä sisältöä.
  - Testit 612 läpi. Savutestit läpi iPhone-kokoisella näytöllä: rivit linjassa, kuitti rivien ja alennusten välissä, PDF piirtyy, kuvan blob-osoite vapautuu ja lukutilasto toimii. Kuvakaappaukset tarkistettu. — **T**
- [x] Jatkopalaute (3.12.2026, suunnitelma C9 kohta 7), versio 0.8.0:
  - "Alkuun" alareunasta korvattu ‹-painikkeella vasemmassa yläkulmassa.
  - Jako-osio poistettu; pikatoiminnot (VR-10) ⋯-valikossa oikeassa yläkulmassa.
  - Erotus-rivi vain, kun summat eroavat; täsmätessä ✓ loppusumman perässä.
  - Testit 612 läpi. Savutestit läpi: ‹ vie alkuun ja piiloutuu; pikatoiminnot valikon kautta ja valikko sulkeutuu; Tyhjennä toimii; Erotus piilossa täsmätessä ja näkyvissä erotuksen kanssa. Kuvakaappaukset tarkistettu. — **T**
- [x] ⋯-valikko kevyemmäksi (3.12.2026, suunnitelma C9 kohta 8), versio 0.9.0: pieni ponnahduslista painikkeen alla, rivillä ikoni ja teksti, ulkopuolinen napautus sulkee (popover). "Palauta valinnat" yhdistetty "Kaikki kokonaan" -toimintoon käyttäjän luvalla (VR-10 ja VR-11 muutettu, REQUIREMENTS-muutoshistoria). Savutestit: valikko avautuu painikkeen alle kolmella rivillä ja sulkeutuu ulkopuoliseen napautukseen, pikatoiminnot ja kumoaminen toimivat, Tyhjennä toimii. Kuvakaappaus tarkistettu. — **T**
- [x] README muutettu projektin esittelyksi (käyttäjän palaute 4.12.2026); kehitys-, testaus- ja julkaisuohjeet siirretty tiedostoon `docs/DEVELOPMENT.md` sellaisinaan. Linkit tarkistettu.
- [ ] Lopputesti iPhonella (EV-04): vähintään 10 kuittia koko polku läpi ilman kesken luvun sulkeutumista; mukana PDF, kuvakaappaus ja valokuvia. Ohje: `docs/DEVELOPMENT.md`, "Kuittilaskurin lopputesti".
- [ ] Käyttäjän hyväksyntä käyttöön

### R Siirto omaan repositorioon (päätös 0012)

- [x] Käyttäjän hyväksyntä 22.12.2026: päätös 0012 ja vaatimusmuutokset A8, PR-01, PR-02, PR-06
- [x] R1: `c:\Github\receipt-calculator` kloonattu historioineen; portaali ja `counter` poistettu; `base` ja manifestien `id`:t `/receipt-calculator/…`; sovellusten portaalilinkki `/pwa-apps/`; versiot 0.9.1 (Kuittilaskuri) ja 0.6.2 (Kuittitesti); dokumentit päivitetty. Testit 584 läpi (ennen 613; erotus täsmälleen portaalin ja `counter`-sovelluksen 29 testiä, kaksi testiä nimetty uudelleen), tyyppitarkistus ja koonti onnistuvat, koonnissa ainoa `/pwa-apps/`-viittaus on sovellusten portaalilinkki. Esikatselu headless Chromella: molemmat sovellukset avautuvat ja service worker rekisteröityy omalla scopellaan (`/receipt-calculator/<sovellus>/`), ei epäonnistuneita pyyntöjä (paitsi selaimen oma `/favicon.ico` palvelimen juuresta, ennallaan). — **T**
- [x] R1: paikalliset `testdata/` ja `models/` (yhteensä 3547 tiedostoa) siirretty tähän kansioon; Git ei näe niitä
- [x] R1 katselmointi (code-reviewer): hyväksytty huomautuksin. Korjattu: mallivälimuistin versio `-2` → `-3` (avaimet ovat osoitteita, ja polku muuttui); päätöksen 0012 Seuraukset tarkennettu (jaettu tallennustila, vanhan ja uuden välimuistin poisto molempiin suuntiin); R1:n kriteerin ja PROGRESS-merkinnän sanamuoto portaalilinkistä; PWA-tarkistuslistan polku; DEVELOPMENT: portaalilinkki toimii vain julkaistussa versiossa. Avoin: PR-07 (ks. Avoimet kysymykset). — **T**
- [x] R2 (22.12.2026, käyttäjän lupa): julkinen repositorio [Viggum/receipt-calculator](https://github.com/Viggum/receipt-calculator) luotu ja pushattu; Pages-lähde "GitHub Actions" ja Dependabot alerts otettu käyttöön `gh`:lla. Julkaisu onnistui (testit ja koonti läpi Actionsissa). Julkaistu sivusto headless Chromella: molemmat sovellukset avautuvat, service worker rekisteröityy omalla scopellaan, sw.js versio 0.9.1, mallit ja manifest 200, ei epäonnistuneita pyyntöjä (paitsi selaimen oma `/favicon.ico` sivuston juuresta). — **T** (julkaistu versio)
- [x] R3 (22.12.2026, käyttäjän lupa): `Viggum/pwa-apps` siivottu staattiseksi portaaliksi (commit `56f6009`: `index.html`, `portal/portal.css`, README, CLAUDE.md, `.nojekyll`), Pages-lähde "Deploy from a branch" (`main`, `/`). Julkaistu portaali headless Chromella: kaksi sovellusta (Kuittilaskuri, Reseptikirja), kuvakkeet latautuvat, linkit uusiin osoitteisiin, ei manifestia eikä service workeria, CSP ennallaan. Vanhat `/pwa-apps/receipt-calculator/`, `/receipt-lab/` ja `/counter/` palauttavat 404. Paikalliset `node_modules/` ja `dist/` poistettu `pwa-apps`-kansiosta. — **T** (julkaistu versio)
- [ ] R4: iPhonella uudelleenasennus (siirretty U5:een)

### U0 Ulkoasumalli

- [x] Käyttäjän hyväksyntä 23.12.2026: päätös 0013, vaatimusmuutokset (A1, A2, A4, A5) ja vaiheet U0–U5
- [x] Kansio `design-ideas/` visuaalisille ideoille (kuvat paikallisia, vain README versionhallinnassa); käyttäjän luonnokset A ja B lisätty
- [x] Klikattava malli `design-ideas/mockup/` (paikallinen): alku, rajaus (vedettävät kulmat, kääntö), näennäinen tunnistus, laskelmasivu (henkilörivi, lisäys, valintatila, nimen muutos, poisto ja Kumoa, alasvetovalikko, jakopalkit, kiinteä yhteenveto, ⋯-valikko), vaalea ja tumma tila. Laskenta A5:n mukaan (esimerkissä Mika 6,59, Jenna 5,85, Sinä 5,78, yhteensä 18,22; täsmää käsin laskettuun). Kuvakaappaukset 414 px leveydellä tarkistettu — **T** (piirto; vuorovaikutus testaamatta)
- [x] Käyttäjän päätökset 23.12.2026 mallin pohjalta: ei erityistä "Sinä"-henkilöä eikä maksajaa. Kaikki henkilöt ovat nimettyjä ja tasavertaisia; laskelma alkaa henkilöllä "Minä" (nimettävissä, ei tallenneta laskelman ulkopuolelle). Yhteenveto näyttää jokaisen osuuden. Ylimääräiset sentit maksaa listan ensimmäinen (muiden osuudet alaspäin, kuten aiempi "minä maksan sentin"). Jakamattomat tuotteet omana rivinään "Jakamatta" (osuudet + jakamatta = kuitin summa). Malli päivitetty; esimerkissä Minä 3,79, Mika 6,59, Jenna 5,85, jakamatta 1,99, yhteensä 18,22 — **T** (kuvakaappaus, käsin laskettu)
- [x] Viety vaatimuksiin U0:n hyväksynnän yhteydessä: VR-09 (ei "Sinä"-henkilöä, oletus "Minä", vähintään yksi henkilö), VR-09a ja VR-13 (jakamattomat omana rivinään), VR-14 (kaikkien osuudet, ei "kuka maksaa kenelle"), A1, A5 ("minä" → listan ensimmäinen, jakamattomat eivät kuulu kenellekään, ominaisuustestit), päätös 0013
- [x] Käyttäjä katsonut mallin
- [x] Käyttäjän hyväksyntä 23.12.2026; A3 ja C4 päivitetty mallin mukaan

### U1 Laskentaydin usealle henkilölle

- [x] `splitAmongPeople` (`shared/receipt-core/calc/split-people.ts`): rivin henkilöt (tyhjä = jakamatta), osuudet tarkkoina murtolukuina, muut ⌊Fₚ⌋, Jakamatta ⌊U⌋, ylimääräiset sentit listan ensimmäiselle (A5). Rivien arvot (ryhmä- ja koko ostoksen alennus) yhteisessä `valueRows`-funktiossa samoin virhesäännöin kuin ennen. — **T**
- [x] Mittaustyökalun kysymys ratkaistu: `splitReceipt` säilyy rajapinnaltaan ennallaan kahden hengen kääreenä yleisen funktion päällä (Kokonaan = [kaveri], Puoliksi = [minä, kaveri], Poista = [minä]); `tools/bench/validate.ts` ja version 1 sovelluskoodi eivät muutu. Päätös 0002, täydennys 23.12.2026. — **T**
- [x] Testit: 20 esimerkki- ja virhetestiä (`split-people.test.ts`; mukana U0:n mallin kuitti: Minä 3,79, Mika 6,59, Jenna 5,85, jakamatta 1,99, yhteensä 18,22) ja 13 ominaisuustestiä (`split-people.property.test.ts`, 1–6 henkeä, ryhmä- ja koko ostoksen alennukset, riippumaton vertailulaskenta, siemen 20261223). A5:n kaikki pakolliset ominaisuudet katettu, myös kahden hengen tulos = version 1 sääntö. Vanhat laskentatestit ennallaan ja läpi kääreen kautta. — **T**
- [x] Testien kyky havaita virheitä: kolme tahallista virhettä ytimessä (sentit viimeiselle, pyöristys riveittäin, jakamattomat ensimmäiselle) kaatoivat 27, 30 ja 8 testiä. — **T**
- [x] Koko testisarja 617 läpi (ennen 584, +33 uutta), tyyppitarkistus ja koonti onnistuvat. — **T**
- [x] A5: usean hengen esimerkkitaulukko lisätty (suunniteltu U1:een); sääntöihin ei muutoksia
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä eikä tärkeitä havaintoja; `splitReceipt`in käytös todettu samaksi (ainoa ero useamman virheen syötteen virheviestin järjestys), A5:n esimerkit laskettu käsin. Korjattu: viidennen esimerkin sanamuoto (kaksi henkeä), testin nimi, testi osuuden ylivuodolle, kun T on alueella, `valueRows` ei enää exportattu, henkilömäärän ylärajan puute kirjattu `TODO(decision)` (ks. Avoimet kysymykset). Muutoshistorian hyväksyjä päivitetään hyväksynnässä. — **T**
- [x] Käyttäjän hyväksyntä 23.12.2026 (myös A5:n esimerkkitaulukko); muutoshistorian hyväksyjä päivitetty

### U2 Laskelman tila ja tallennus

- [x] Käyttäjän päätös 23.12.2026: enintään 20 henkilöä, nimi 1–30 merkkiä (VR-09 päivitetty)
- [x] Toteutustapa: version 1 tila, yhteenveto ja tallennus siirretty kansioon `receipt-calculator/src/v1/`, jota nykyinen näkymä käyttää U3:een asti (sovellus toimii ennallaan); uusi tila suunnitelman C3 paikoilla `src/state/` ja `src/storage/`. U3 poistaa `src/v1/`:n. Kumoamishistoria (`history.ts`) yleistetty molemmille. — **T**
- [x] Tila (`src/state/calculation.ts`): henkilöt (alussa "Minä", lisäys, nimen muutos, poisto, vähintään yksi, nimet uniikkeja kirjainkoosta riippumatta, väri pysyy), rivin henkilöt (valinta, yhden henkilön vaihto, tyhjä = jakamatta), pikatoiminnot Jaa kaikki kaikille tasan ja Tyhjennä jako (muuttavat vain jakoa, ei muutosta → sama olio). Tunnistetut ja lisätyt rivit alkavat jakamattomina (malli). — **T**
- [x] Yhteenveto (`src/state/summary.ts`) U1:n `splitAmongPeople`illa: jokaisen osuus ja rivimäärä, Jakamatta (summa ja rivit), erotus, ongelman syy. — **T**
- [x] Tallennusmuoto 2 (`src/storage/calculation-store.ts`): henkilöt ja rivien henkilöt tarkistetaan luettaessa; version 1 laskelma poistetaan muuntamatta. — **T**
- [x] Testit: tila 25 (+ kumoaminen 4), yhteenveto 18 (A5:n kahden hengen esimerkit henkilöinä, mallin kuitti, usean hengen esimerkit, ominaisuudet 1–6 hengellä), tallennus 29. VR-09–VR-17 katettu (VR-13:n ja VR-14:n esitys on U3:a). Neljä tahallista virhettä (poisto ei poista riveiltä, nimet kirjainkoon mukaan, henkilöjärjestystä ei tarkisteta, viimeisen poisto sallittu) kaatoivat testejä. Koko sarja 691 läpi, tyyppitarkistus ja koonti onnistuvat. — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä eikä tärkeitä havaintoja; `src/v1/`-siirto todettu pelkiksi polkumuutoksiksi. Korjattu: ryhmäalennuksen rivi vain kerran ja yhdessä ryhmässä jo luonnoksesta (muuten tallennettu laskelma olisi hylätty), henkilöiden nimet Unicode NFC -muotoon (hajotettu "ä" = "ä"), tallennetun `nextId`:n tekninen yläraja 2³¹. Uusi ominaisuustesti: mikä tahansa tilafunktioilla tehty laskelma palautuu tallennuksesta samana (300 satunnaista muutossarjaa). Korjausten testit kaatuvat ilman korjauksia. Koko sarja 696 läpi, tyyppitarkistus ja koonti onnistuvat. — **T**
- [x] Käyttäjän hyväksyntä 23.12.2026

### U3 Laskelmasivu

- [x] Käyttäjän päätös 23.12.2026: Tyhjennä laskelma ilman vahvistusta, Kumoa-ilmoitus alkunäkymässä (palauttaa ja tallentaa laskelman)
- [x] Laskelmasivu U0:n mallin mukaan (`src/views/calculation-view.ts`): yläpalkki (‹, ketju ja lukuaika, ⋯), tilarivi (loppusumma ja tarkistettavat), henkilörivi (lisäys, valintatila nimen muutoksella ja poistolla), tuoterivit jakopalkkeineen, rivin alasvetovalikko (kentät Valmis-painikkeesta, Kenelle heti), alennukset ja kuitin loppusumma omana listanaan, kiinteä yhteenveto (pienennettävä), ⋯-valikko (Jaa kaikki kaikille tasan, Tyhjennä jako, Näytä kuitti, Tyhjennä laskelma), Kumoa-ilmoitus. Toteutuksen tarkennukset kirjattu suunnitelman C4:ään. Version 1 näkymä ja `src/v1/` poistettu. Versio 0.10.0. — **T**
- [x] Tekstit ja yhteenvedon esitys (`src/views/calculation-texts.ts`), pullonpalautuksen tuotekentät tyhjennetään lomakkeelta (`row-form.ts`), kuittinäkymä omaan moduuliinsa (`receipt-viewer.ts`). — **T**
- [x] Testit: näkymien tekstit 23 ja rivilomake (yhteensä 55): U0:n mallikuitti (Minä 3,79, Mika 6,59, Jenna 5,85, Jakamatta 1,99, yhteensä 18,22), A5:n esimerkit, ostoksen alennus jakamattomilla riveillä, mahdoton jako. Kolme tahallista virhettä (Jakamatta-ehto, `changesRow`, pullonpalautuksen kentät) kaatoivat testejä. Koko sarja 667 läpi (version 1 testit poistettu), tyyppitarkistus ja koonti onnistuvat. — **T**
- [x] Savutesti koonnista Chromella (414 × 896, kosketus, vaalea ja tumma tila), 59 tarkistusta: mallikuitti käsin kolmelle → osuudet vastaavat laskentaytimen testejä, valintatila, rivin muokkaus ja virheet, erotus, henkilön poisto ja nimen muutos, pikatoiminnot ja Kumoa, ostoksen alennus, pienennetty yhteenveto, kosketusalueet ≥ 44 px, jatkaminen uudelleenlatauksen jälkeen, Tyhjennä laskelma + Kumoa, PDF- ja kuvatiedoston luku ja Näytä kuitti, tarkistettavat rivit, tallennusavaimet. Uuden henkilön kentästä poistumisen tarkistus kaatui tahallisella virheellä. — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä. Korjattu: kosketusalueet 44 px (tilamerkit, yhteenvedon kahva, pienet painikkeet), ⋯-valikko ei enää sulje Kumoa-ilmoitusta eikä vierityksen vuoksi sulkeudu, virheellisestä muokkauksesta pääsee pois rivin napautuksella, avoin muokkaus suljetaan ennen pikatoimintoa ja ilmoitus ennen muokkausta (Kumoa ei hukkaa kenttiä), nimikentästä poistuminen ei avaa valintatilaa, vieritys noudattaa vähennetyn liikkeen asetusta. Ei muutettu: nimen 30 merkin `maxlength` laskee UTF-16-yksiköitä (tila tarkistaa merkit oikein); `calculation-view.ts` (~920 riviä) voisi jakaa osiin myöhemmin. — **T**
- [x] Kolmen hengen kuitti jaettu iPhonella kotinäytön PWA:na (versio 0.10.0, ohje `docs/DEVELOPMENT.md` "Kolmen hengen testikuitti"): tulos täsmää laskentaytimen testeihin (käyttäjä 23.12.2026). — **i**
- [x] iPhone-palautteen korjaukset (versio 0.10.1): yhteenveto ponnahti näppäimistön päälle uuden tuotteen eteen → piilotetaan, kun tekstikentässä on fokus; käsin syötettäessä määrä ja yksikköhinta tuntuivat pakollisilta → lomakkeessa ensin nimi, summa ja tyyppi, muut kentät painikkeesta tai kun rivillä on niitä (C4). Testit 668 läpi (uusi lomaketesti), savutesti 63/63 (4 uutta tarkistusta). — **T**
- [x] Toinen iPhone-palaute (versio 0.10.2): lomakkeen rivit eivät olleet tasassa pitkän summaselitteen vuoksi → kuuden sarakkeen asettelu, selite omana huomautuksenaan, valintakentät samaan 44 px korkeuteen; loppusumman avaus avasi näppäimistön ja kenttä jäi sen taakse → avaus ei kohdista kenttään, kirjoitettaessa sivun loppuun tilaa ja kenttä vieritetään näkyviin (`keepFocusedFieldVisible`); uusi **Tarkista päivitykset** -painike (aiemmin vain automaattinen tarkistus käynnistyessä ja etualalle palatessa). Testit 668 läpi, savutesti 66/66, päivitystarkistus koonnilla 6/6 (ei uutta versiota → "Käytössä on uusin versio"; muutettu `sw.js` → päivityspainike → uusi versio käytössä). — **T**
- [x] Korjaukset iPhonella (versio 0.10.2): yhteenveto ei peitä uutta tuotetta, tuotteen voi syöttää nimellä ja summalla, lomakkeen rivit tasassa, loppusummakenttä näkyy näppäimistön yläpuolella, Tarkista päivitykset toimii (käyttäjä 23.12.2026) — **i**
- [x] Käyttäjän hyväksyntä 23.12.2026. Käyttäjä havaitsi muutamia pieniä epäkohtia, jotka katsotaan myöhemmin (avoimet kysymykset).

### U4 Rajaus ennen tunnistusta

- [x] Käyttäjän päätökset 23.12.2026: (1) kulmat aluksi kuvan reunoilla, ei mallin sisennystä, jotta pelkkä Tunnista lukee koko kuvan kuten ennen; (2) uudelleenrajauksen luku korvaa rivit, valinnat ja korjaukset, henkilöt säilyvät, ja Kumoa palauttaa edellisen laskelman. Kirjattu C4:ään.
- [x] Perspektiivin oikaisu puhtaana funktiona (`shared/receipt-core/preprocess/perspective.ts`): homografia, bilineaarinen näytteistys ja ylinäytteistys pienennettäessä, kulmien tarkistus, rajaus suoraan tunnistuksen kokoon. Kääntö sisältyy kulmien järjestykseen. Päätös 0014 (ehdotus). — **T**
- [x] Tunnistuksen työsäie: valinnainen `crop` pyynnössä ja sen tarkistus; EXIF-suunta ennen rajausta; purku ja esikäsittely omassa funktiossaan, jotta täysikokoinen kuva vapautuu ennen mallien käynnistystä. Kuittitesti ei käytä rajausta. — **T**
- [x] Rajausnäkymä (`src/views/crop-view.ts`, tila `src/state/crop.ts`): tumma, kulmat kosketuksella (tartunta 44 px, myös kuvan ulkopuolelta), ristiin vetäminen estetty, Käännä, Tunnista, Vaihda kuva, Peruuta. Esikatselu enintään 2048 px; täysikokoinen bitmap ja kankaat vapautetaan. Keskeytä palaa rajaukseen, virhenäkymässä "Rajaa kuva uudelleen", ⋯-valikossa "Rajaa kuva uudelleen" kuvalle. Lokissa "koko kuva" / "rajattu, käännetty N°" (ei sisältöä). Versio 0.11.0. — **T**
- [x] Testit: 723 läpi (+32 uutta: oikaisu 31 sisältäen ominaisuustestin, rajauksen tila 14, protokolla, pipeline, lukuvirta, loki, henkilöiden säilytys 4), tyyppitarkistus ja koonti onnistuvat. Ominaisuustestit löysivät kaksi oikeaa virhettä, jotka korjattiin: lähes yhteen osuvat kulmat hyväksyttiin (nyt tekniset vähimmäisrajat), ja surkastumistarkistus hylkäsi aidon perspektiivin (nyt 3 × 3 -determinantti). Mutaatiokokeet: ylinäytteistyksen poisto, väärä perspektiivitermi, väärä kääntöjärjestys, EXIF-suunta rajauksen jälkeen ja `nextId` ilman maksimia kaatavat kukin testejä. — **T**
- [x] Node-koe oikealla tunnistuksella: kehitysjoukon valokuva vinoon ja kyljelleen 4032 × 3024 -kuvaan. r05 ilman rajausta 0/8 riviä, rajattuna 8/8 (sama kuin alkuperäisestä); r06 ja r08 rajattuna samat kuin alkuperäisistä. Oikaisu 0,54 s. — **T**
- [x] Savutesti koonnista headless Chromella (414 × 896, kosketus), 34/34: rajausnäkymä kuvalle, kulmat reunoilla, kääntö, kyljellään luettu → virhe ja "Rajaa kuva uudelleen", kulmien veto kuitin kulmiin kosketuksella, ristiin veto torjutaan, Keskeytä palaa rajaukseen samoilla kulmilla, rajattu 12 Mpx kuva → 8 riviä, uudelleenrajaus edellisistä kulmista, Peruuta palaa laskelmaan, henkilöt säilyvät ja Kumoa palauttaa, PDF ohittaa rajauksen eikä tarjoa uudelleenrajausta, ei kuvaa tallennuksessa, ei konsolivirheitä. Ei näytetty: savutestin henkilöiden säilytyksen tarkistuksen kaatumista ilman kytkentää (yksikkötesti kaatuu). — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä. Geometria, muisti työsäikeessä, TS-02, TS-03, CSP ja Kuittitestin ennallaan pysyminen todettu kunnossa. Korjattu: avoin "Näytä kuitti" suljetaan uudelleenrajaukseen siirryttäessä (täysikokoinen kuva olisi jäänyt muistiin tunnistuksen ajaksi); "Vaihda kuva" aloittaa aina uuden kuitin, myös uudelleenrajauksessa (C4); virhenäkymän "Rajaa kuva uudelleen" vain kun rivejä ei löytynyt; rajojen kommentti tarkennettu. Kirjattu rajoituksiksi päätökseen 0014: esikatselu luottaa selaimen EXIF-kääntöön, ja hyvin suuri kuva (> 16 Mpx) voi epäonnistua jo esikatselussa. Testit 723, koonti ja savutesti 34/34 korjausten jälkeen. — **T**
- [x] **Hyväksymiskriteeri (i):** vinossa kuvattu kuitti rajataan ja tunnistetaan iPhonella, eikä 12 Mpx:n kuva kaada sovellusta (ohje `docs/DEVELOPMENT.md`, "Rajauksen testi (U4)"). Käyttäjä 27.12.2026, versio 0.11.0: testit toimivat. Tunnistusaikaa ei raportoitu. — **i**
- [x] Käyttäjän hyväksyntä 27.12.2026 (myös päätös 0014)

### U5 Viimeistely ja lopputesti

Käyttäjän havainnot 27.12.2026 (C4, "Toteutuksen tarkennukset U5:ssä"), versio 0.12.0:

- [x] Tuotteen oma alennus näkyy rivillä pienellä ja haaleana hinnan alla. — **T**
- [x] Avautuva myös sulkeutuu pehmeästi, kaikkialla samalla kestolla ja kiihtyvyydellä (`src/views/motion.ts`). Samalla korjattu: rivin nuoli piirrettiin joka kerta uudelleen, joten sen kääntymisen animaatio ei ollut toiminut kumpaankaan suuntaan. — **T**
- [x] Rajausnäkymän zoom kahdella sormella ja siirto yhdellä (`src/state/zoom.ts`, `crop-view.ts`). Esikatselun koko rajataan pinta-alan mukaan (6 Mpx), koska aiempi 2048 px:n raja teki pitkän kuitin kuvasta liian kapean zoomattavaksi. — **T**
- [x] Testit: 733 läpi (+10: zoomin laskenta 9, alennusteksti 1), tyyppitarkistus ja koonti onnistuvat. Mutaatiokokeet: nipistyksen kiintopiste, reunarajaus, zoomin yläraja, siirron rajaus, nollaetäisyys ja aina näkyvä alennus kaatavat kukin testin. — **T**
- [x] Selaintesti koonnista headless Chromella (414 × 896, kosketus), 41/41: korkeus mitattu kuva kuvalta jokaisesta avautumisesta ja sulkeutumisesta, riviltä toiselle siirtyminen, uudelleenavaus kesken sulkeutumisen, vähennetty liike, nipistys, siirto, kulman veto zoomattuna, 1170 × 8000 px:n kuva. Sama testi versiota 0.11.0 vasten ennen kahta viimeistä lisäystä: 16/39, eli testi kaatuu ilman muutoksia. Ryhmäalennuksen kanssa erikseen 9/9. U4:n selaintesti uudella versiolla 34/34. — **T**
- [x] Havainto: vinon testikuvan tunnistus on herkkä kulmille. Noin yhden kuvapisteen siirto (4 032:sta) muutti 8 riviä 9:ksi (ensimmäisen rivin hinta ja ylimääräinen 0,00 €:n rivi). Samoilla kulmilla 0.11.0 ja 0.12.0 antavat samat rivit, joten syy ei ole U5:ssä. U4-testin rivimäärän ehto on siksi nyt "vähintään 8". — **T**
- [x] Katselmointi (code-reviewer): hyväksytty huomautuksin, ei kriittisiä. Laskelmanäkymän tilakone ajettu 75 000 satunnaisella askeleella ilman virheitä. Korjattu: zoom hyppäsi, kun toinen sormi laskettiin kesken kulman vedon; Käännä kesken eleen peruuntui (molemmat toistettu selaintestissä ennen korjausta); kadonneen sormen nollaus (ei toistettu, päätelty); "Lisää koko ostoksen alennus" samaan kohtaan kuin alennuksen oma rivi. — **T**
- [x] Viimeistelyn testi iPhonella, 0.12.0: käyttäjä 28.12.2026 "muuten toimii ihan hyvin", mutta avautuminen ei tuntunut sulavalta (sivu keskittyi valikkoon vasta sen auettua). Kohtia ei raportoitu erikseen. — **i**
- [x] Korjaus, versio 0.12.1: sivu vierii samassa tahdissa rivin kasvun kanssa (`slideIntoView`, `src/views/motion.ts`), liike 0,25 s ja pehmeä alku, selaimen vieritysankkurointi pois. Mitattu koonnista kuva kuvalta (headless Chrome, 414 × 896): ennen rivi auki n. 155 ms ja vieritys n. 235–470 ms, nyt molemmat n. 35–235 ms ja suurin ero 2 %. Selaintesti 17/17 (sama testi versiolla 0.12.0: 10/17), mm. sivun viimeinen rivi, edellinen rivi auki näkymän yläpuolella, näppäimistö (jäljitelty) kesken liikkeen ja vähennetty liike. Aiemmat selaintestit 41/41, 11/11 ja 34/34. Testit 738 läpi (+5), neljä mutaatiota kaatavat kukin testin. Ei erillistä katselmointia (pieni korjaus). — **T**
- [x] Avautumisen tarkistus iPhonella, 0.12.1: käyttäjä 30.12.2026 "uusimmat päivitykset olivat ok". — **i**
- [x] Käyttäjän palaute 30.12.2026, versio 0.13.0 (C4, tarkennukset 30.12.2026): Poista kuitti, Liitä leikepöydältä, kevyempi rivin lomake (Lisätiedot, ei tyyppiä, "Hinta €"), henkilörivi pysyy näkyvissä, Oikein-kuittaus avaamatta, tiheämpi katkoviivarengas, pienemmät tilamerkit, yhteenveto aina aluksi pienenä. — **T**
- [x] Testit 742 läpi. Selaintesti 32/32 (leikepöytä jäljitelty); aiemmat selaintestit päivitetty poistuneiden kenttien osalta. Chromessa uuden tuotteen nimikentän kohdistus siirtää sivua heti noin 20 px; iPhonella tarkistamatta. — **T**
- [x] Katselmointi (code-reviewer): ei hyväksytty ensin. Korjattu: palautuksen tyyppi jäi tuotteeksi, kun vain miinus korjattiin (väärä alennuksen jako); sivu hyppäsi valintatilaan siirryttäessä; tilamerkki saattoi täyttää lomakkeen vanhoilla arvoilla (vanha virhe); henkilön nimen virhe jäi piiloon; Oikein-napautus saattoi hukkua; kohdistus Oikein-napautuksen jälkeen. Lisäksi oma löydös: sivu hypähti sen lopussa, kun rivi vaihtui toiseen. Ei toista katselmointia korjausten jälkeen. Hyväksytty rajoitus: ennen päivitystä muokatun ristiriitaisen rivin merkki katoaa (enintään 24 h). — **T**
- [x] 0.13.0 julkaistu 30.12.2026. Käyttäjän palaute samana päivänä: tarkistus toi liikaa visuaalista hälyä. Testin kohtia ei raportoitu erikseen.
- [x] Versio 0.14.0 (C4, "versio 0.14.0"): syy ja Oikein yhdellä tuotteella kerrallaan, alkunäkymän yhtenäiset rivit, henkilöt osuuksineen alapalkissa, uuden henkilön nimi yläpalkkiin. — **T**
- [x] Testit 744 läpi (+2: seuraavan tarkistettavan valinta, mutaatio kaataa testin). Selaintesti koonnista headless Chromella 61/61; aiemmat selaintestit 41/41, 11/11, 34/34 ja 17/17. Testi löysi näkymättömän Oikein-painikkeen (tyylisäännön jäänne), korjattu. — **T**
- [x] Katselmointi (code-reviewer): ei hyväksytty ensin. Korjattu: kirjoitettu nimi katosi, kun seuraavaksi napautettiin summaa tai tyhjää listaa; Kumoa avasi tarkistuksen valintatilassa; tilamerkki palasi alkuun avatusta tuotteesta; varattua uutta nimeä ei voinut hylätä suoraan; hiiren napsautus hukkui nimen jälkeen (tietokone); valittu jäi piiloon suuressa listassa; saavutettavuus (Jakamatta-määrä, kohdistus, nimikentän kosketusalue). Selaintesti on kaikille paitsi tyhjän listan tapaukselle, Jakamatta-määrälle ja kosketusalueelle. Ilman korjauksia sama ajo pysähtyy nimen katoamiseen; muut toisti katselmoija ennen korjausta. Ei toista katselmointia. — **T**
- [x] 0.14.0 julkaistu 30.12.2026. Käyttäjän palaute: uuden henkilön nimikenttä yläreunassa saa katseen hyppäämään. Muita kohtia ei raportoitu.
- [x] Versio 0.14.1: nimikenttä alapalkkiin **+**-painikkeen viereen, palkki näppäimistön päälle kirjoittamisen ajaksi (`placeSheet`). iOS:n ilmoittamat näppäimistömitat voivat kotinäytön sovelluksessa heittää (WebKit-virheet 218983 ja 300523, haettu 30.12.2026), joten palkin paikka mitataan ja sitä siirretään vain kirjoitettaessa. Testit 744 läpi, selaintesti 69/69 (näppäimistö jäljitelty) ja aiemmat selaintestit läpi. Ei erillistä katselmointia (pieni korjaus). — **T**
- [x] 0.14.1 julkaistu ja kokeiltu iPhonella 30.12.2026: käyttäjä "nyt vasta on huono". Henkilöiden lisääminen alapalkista hylättiin.
- [x] Versio 0.15.0: henkilöt pieninä kapseleina yläpalkin alla, nimikenttä kapselien jatkona, alapalkki pelkkä yhteenveto (napautus suurentaa). Näppäimistön päälle nouseva palkki poistettu. Testit 744 läpi, selaintesti 70/70 ja aiemmat 41/41, 11/11, 34/34. Selaintesti jäljittelee nyt myös kohdistusta: se paljasti 74 px:n hypähdyksen sivun lopussa, kun kirjoittaminen päättyy; korjattu (`--sheet-space`). Uuden tuotteen avauksessa sivu lähti liikkeelle ennen valikkoa (ero 14 %, myös versiossa 0.13.0), koska kohdistus nimikenttään vieritti sivua; korjattu (`preventScroll`), liiketesti 17/17 ja ero 0 %. iPhonella varmistettava, että nimikenttä jää näppäimistön yläpuolelle. Ei erillistä katselmointia. — **T**
- [x] 0.15.0 julkaistu ja kokeiltu iPhonella 30.12.2026: "toimii muuten ihan hyvin", mutta sivu hyppäsi ja yläreuna katosi hetkeksi, kun nimi lisättiin vieritetyssä kuitissa. Uusi pyyntö: huomiomerkki, kun päivitys on saatavilla.
- [x] Versio 0.15.1: iOS vieritti kohdistetun kentän näkyvän alueen keskelle, vaikka se oli jo näkyvissä (WebKitin lähdekoodi, `WKWebViewIOS.mm`, `_zoomToFocusRect`, luettu 30.12.2026). Kohdistus tehdään nyt ilman vieritystä (`focusInPlace`), myös valintatilan nimikentässä ja uudessa alennuksessa; nimen virhe ei enää työnnä tuotteita. Oranssi huutomerkki rivillä "Asetukset ja tiedot", kun uusi versio odottaa, ja Versio ensimmäiseksi asetuksiin. Korjattu samalla: päivitys jäi ilmoittamatta, jos selain ehti löytää sen ennen kuin sivu alkoi kuunnella (tilannetta ei toistettu testissä). Selaintesti jäljittelee iOS:n vieritystä: 39/39, ilman korjausta 28/39 (hyppy 60–260 px vieritettynä, ei yläreunassa). Päivitystesti oikealla versionvaihdolla 9/9. Yksikkötestit 744 ja aiemmat selaintestit läpi. Ei erillistä katselmointia. — **T**
- [x] 0.15.1 julkaistu ja kokeiltu iPhonella: "vaikuttaa toimivan" (käyttäjä 1.1.2027). Uudet pyynnöt: nimen lisääminen ei saa avata tuotteiden valintaa, ja leikepöydältä pitäisi voida liittää myös PDF.
- [x] Versio 0.15.2: uusi henkilö vain lisätään; valinta avautuu kapselista. PDF:n liittäminen ei ole iOS:ssä mahdollista (WebKit antaa sivulle vain kuvat; C4, tarkennukset), joten ilmoitus ohjaa tiedoston valintaan. Yksikkötestit 744 läpi, selaintestit läpi (myös 39/39 ilman liikettä). Ei erillistä katselmointia. — **T**
- [ ] Versioiden 0.13.0–0.15.2 muutokset iPhonella (`docs/DEVELOPMENT.md`, "Viimeistelyn testi (U5)") — **i**
- [ ] U3:n iPhone-testin pienet epäkohdat, jos niitä on vielä näiden lisäksi (ks. Avoimet kysymykset)
- [ ] R4: uudelleenasennus iPhonelle
- [ ] **Hyväksymiskriteeri (EV-04, i):** vähintään 10 kuittia koko polku läpi ilman kaatumisia
- [ ] Käyttäjän hyväksyntä

## Mittaustulokset

Täytetään vaiheesta V3 alkaen. Vain koostetut luvut; ei kuittien sisältöä.

| Päivä | Vaihe | Menetelmä | Joukko | Kuitit 0–1 korj. | Rivitarkkuus | Merkintöjen kattavuus | Tunnistusaika iPhone | Kaatumiset |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3.12.2026 | V8 | M1 valokuvat + M5 PDF tietokoneella (`pc-v8-app`), versio 0.5.0 | **test** (5) | 1/5 | 10/22 | 20/21 | – | – |
| 3.12.2026 | V7 | M3 Florence-2-base int8, muistikoe iPhonella (WASM-huippu 508 Mt, ei tekstiä) | dev, 2 kuvaa | – | – | – | 24,6–28,7 s (enkooderit ja 64 tokenia) | **1/5** |
| 3.12.2026 | V6+ | M1 iPhonella, versio 0.3.0 (päätös 0009) | dev, valokuvat (7) | 4/7 | 24/30 | 7/7 | mediaani 4,1 s, enintään 7,9 s | 0/16 |
| 3.12.2026 | V6+ | M1 tietokoneella, versio 0.3.0 (`pc-v03`) | dev, valokuvat (7) | 6/7 | 26/30 | 4/4 | – | – |
| 3.12.2026 | V6 | M5 PDF iPhonella (3 ajoa, kaikki samat) | dev, PDF (2) | 2/2 | 10/10 | – (0/0) | mediaani 0,1 s | 0/9 |
| 3.12.2026 | V6 | M1 PaddleOCR iPhonella (3 ajoa, kaikki samat) | dev, valokuvat (7) | 3/7 | 21/30 | 11/11 | mediaani 4,1 s, enintään 9,0 s | 0/39 |
| 3.12.2026 | V6 | M1 PaddleOCR tietokoneella (`pc-v6`) | dev, valokuvat (7) | 3/7 | 21/30 | 10/10 | – | – |
| 3.12.2026 | V5 | M1 PaddleOCR, V5-oletukset | dev, kuvat (9) | 5/9 | 36/45 | 10/10 | – | – |
| 3.12.2026 | V3 | M5 PDF | dev, PDF (2) | 2/2 | 10/10 | – (0/0) | – | – |
| 3.12.2026 | V4 | M1 PaddleOCR, alkuperäiset | dev, kuvat (9) | 5/9 | 34/45 | 5/16 | – | – |
| 3.12.2026 | V4 | M2 Tesseract, alkuperäiset | dev, kuvat (9) | 2/9 | 13/45 | 29/30 | – | – |
| 3.12.2026 | V4 | M4 Live Text | dev, kuvat (9) | 1/9 | 13/45 | 53/53 | – | – |

## Avoimet kysymykset

- [x] GitHub-käyttäjänimi ja repositorion nimi: `Viggum`, `pwa-apps` → `https://viggum.github.io/pwa-apps/` (3.12.2026; A8 päivitetty)
- [x] Ensimmäinen commit ja push (käyttäjän lupa 3.12.2026)
- [x] GitHub Pages -lähde "GitHub Actions" asetettu (julkaisu toimii)
- [x] Dependabot alerts päällä (käyttäjä vahvistanut 3.12.2026)
- [ ] Ensimmäiset 12–16 testikuittia, myös PDF-kuitteja, jos saatavilla
- [ ] PR-07 ("uusi sovellus kopioimalla sovelluspohja") ei täyty: `counter`-pohja ja ohje poistettiin (päätös 0012). Käyttäjän päätös: muutetaanko vaatimus vai tehdäänkö pohja.
- [x] U1: `splitAmongPeople`illa ei ole henkilömäärän ylärajaa → raja tilassa: enintään 20 henkeä, nimi 30 merkkiä (käyttäjän päätös 23.12.2026, VR-09)
- [x] U3: kumotaanko "Tyhjennä laskelma"? → Kyllä: ei vahvistuskyselyä, laskelma poistetaan heti ja alkunäkymässä näkyy Kumoa-ilmoitus, joka palauttaa ja tallentaa laskelman (käyttäjän päätös 23.12.2026; VR-12 täyttyy sellaisenaan)
- [ ] U3:n iPhone-testissä havaitut pienet epäkohdat (käyttäjä 23.12.2026): käydään läpi myöhemmin, viimeistään U5:n viimeistelyssä. Sisältöä ei vielä kirjattu.
- [ ] Merkintöjen kattavuuden raja 90 % on ehdotus (vahvistetaan viimeistään V2:ssa)

## Päätökset

| Päivä | Päätös | Viite |
| --- | --- | --- |
| 23.12.2026 | Ulkoasumalli versionhallintaan (aiemmin paikallinen), jotta pilvi-istunnot näkevät sen | C10 U0, design-ideas/README.md |
| 23.12.2026 | Rajauksen kulmat aluksi kuvan reunoilla (ei mallin sisennystä) | C4, VR-03 |
| 23.12.2026 | Rajaa kuva uudelleen: uusi luku korvaa rivit, henkilöt säilyvät, Kumoa palauttaa edellisen | C4, VR-03 |
| 23.12.2026 | Rajaus ja perspektiivin oikaisu työsäikeessä suoraan tunnistuskokoon (hyväksytty U4:n mukana 27.12.2026) | docs/decisions/0014 |
| 23.12.2026 | Tyhjennä laskelma ilman vahvistusta; Kumoa-ilmoitus palauttaa ja tallentaa laskelman | VR-10, VR-12, VR-17 |
| 23.12.2026 | Laskelmassa enintään 20 henkilöä, nimi 1–30 merkkiä | REQUIREMENTS VR-09 |
| 23.12.2026 | U1: yleinen `splitAmongPeople`; kahden hengen `splitReceipt` säilyy kääreenä, mittaustyökalu ennallaan | docs/decisions/0002 (täydennys) |
| 23.12.2026 | U0: kaikki henkilöt tasavertaisia (ei Sinä- eikä maksajahenkilöä), laskelma alkaa henkilöllä "Minä", ylimääräiset sentit listan ensimmäiselle, jakamattomat omana rivinään, ulkoasu mallin mukaan | docs/decisions/0013, REQUIREMENTS A3, A5, VR-09–VR-14, APP_IMPLEMENTATION_PLAN C4 |
| 23.12.2026 | Versio 2: useampi henkilö (tasajako valituille, jakamaton tuote käyttäjälle, nimet vain laskelmassa), yhden sivun laskelma, rajaus ennen tunnistusta iOS:n kameran jälkeen, ulkoasumalli ensin; A1, A2, A4, A5 päivitetty (käyttäjän hyväksyntä) | docs/decisions/0013, REQUIREMENTS, APP_IMPLEMENTATION_PLAN C10 |
| 22.12.2026 | `pwa-apps` staattiseksi portaaliksi, Kuittilaskuri ja Kuittitesti omaan repositorioon `Viggum/receipt-calculator`, `counter` poistetaan, Kuittitesti pois portaalin listalta; A8, PR-01, PR-02 ja PR-06 päivitetty (käyttäjän hyväksyntä) | docs/decisions/0012, REQUIREMENTS A8 |
| 3.12.2026 | Keskeneräisen laskelman 24 tunnin säilytys lasketaan kuitin lukemisesta, ei viimeisestä muutoksesta | docs/APP_IMPLEMENTATION_PLAN.md C5 |
| 3.12.2026 | Sovelluksen suunnitelma: `receipt-calculator`, ei UI-kehystä, alennukset muokattavissa, Kuittitesti jää kehitystyökaluksi | docs/APP_IMPLEMENTATION_PLAN.md |
| 3.12.2026 | Prototyypin tulos: kuittilaskuri paikallisella tunnistuksella, tunnistus luonnoksena; EV-01 ja EV-02 tavoitteiksi | docs/decisions/0011, REQUIREMENTS A7 |
| 3.12.2026 | Pilvitunnistusta (B9) ei oteta käyttöön; V8:n testijoukkoa ei ajeta iPhonella | docs/decisions/0011 |
| 2.12.2026 | Paikallinen tunnistus ensisijainen; pilvi (Workers AI + Gemma 4) vain varasuunnitelma | IMPLEMENTATION_PLAN B9 |
| 2.12.2026 | Koko ostoksen alennus jaetaan rivien hintojen suhteessa pantteineen | REQUIREMENTS A5 |
| 2.12.2026 | Aliagentit: ocr-specialist, test-engineer, code-reviewer; PWA-työ pääagentissa | CLAUDE.md |
| 3.12.2026 | Repositorio `Viggum/pwa-apps`, polku `/pwa-apps/` | REQUIREMENTS A8 |
| 3.12.2026 | Repositorion rakenne, PWA-eristäminen, CSP ja julkaisu (hyväksytty V0:n mukana) | docs/decisions/0001 |
| 3.12.2026 | Koko ostoksen alennuksen jakoperuste bᵢ = rivin hinta tuotealennuksen jälkeen (= aᵢ) | REQUIREMENTS A5 |
| 3.12.2026 | Usean rivin yhteinen alennus jaetaan ryhmän riveille summien suhteessa | REQUIREMENTS A5, docs/decisions/0002 |
| 3.12.2026 | Kaksoiskuvat (kuvakaappaus ja valokuva samasta kuitista) molemmat testiaineistoon samaan joukkoon | – |
| 3.12.2026 | V7 päätetty muistikokeeseen: M3 ei jatkoon (1/5 kaatui, 25–29 s ilman koko kuittia) | docs/decisions/0010 |
| 3.12.2026 | V7 vain muistikoe: Florence-2-base int8 Hugging Facesta lukitulla revisiolla, erillinen koesivu, ei uusia riippuvuuksia | docs/decisions/0010 |
| 3.12.2026 | Tarkkuuskorjaukset: jäsentimen rivirakenteet, merkistön rajaus, yksikkökorjaus; toinen lukukerta hylätty | docs/decisions/0009 |
| 3.12.2026 | Testisovellus iPhonella: mallit omalta sivustolta, CSP `'wasm-unsafe-eval'`, työsäie ajoa kohden, ajot laitteella enintään 24 h (hyväksytty V6:n mukana) | docs/decisions/0008 |
| 3.12.2026 | Esikäsittely ja M1:n oletukset: kontrastin venytys, suikaloitu paikannus, heikoimman merkin luottamus ja kynnys 0,7 (hyväksytty V5:n mukana) | docs/decisions/0007 |
| 3.12.2026 | Kuvantunnistus: M1 PaddleOCR omalla putkella pääehdokkaaksi, M2 vertailukohta (hyväksytty V4:n mukana) | docs/decisions/0006 |
| 3.12.2026 | V4-riippuvuudet onnxruntime-web, tesseract.js, jpeg-js; M1 ilman valmista PaddleOCR-kirjastoa | IMPLEMENTATION_PLAN B2, B4 |
| 3.12.2026 | PDF-kuittien tekstikerros pdf.js:llä, moduuli parametrina (hyväksytty V3:n mukana) | docs/decisions/0005 |
| 3.12.2026 | Uusi riippuvuus pdfjs-dist 6.5.438 (M5, käyttäjän lupa) | IMPLEMENTATION_PLAN B3 |
| 3.12.2026 | Mittarien laskusäännöt (hyväksytty V2:n mukana) | docs/decisions/0004 |
| 3.12.2026 | Ydinkoodi ajetaan Nodessa suoraan: `.ts`-tuonnit, `erasableSyntaxOnly` (hyväksytty V2:n mukana) | docs/decisions/0003 |
| 3.12.2026 | Laskentaytimen toteutus BigIntillä ja virhesyötteiden säännöt (hyväksytty V1:n mukana) | docs/decisions/0002 |

## Muutosloki

| Päivä | Muutos |
| --- | --- |
| 1.1.2027 | U5: palaute 0.15.1:stä; nimen lisääminen ei avaa valintaa, PDF-ohje leikepöydän ilmoitukseen (0.15.2), testattu tietokoneella |
| 30.12.2026 | U5: palaute 0.15.0:sta; sivu ei liiku nimeä lisättäessä, huomiomerkki uudesta versiosta (0.15.1), testattu tietokoneella |
| 30.12.2026 | U5: palaute 0.14.1:stä; henkilöt takaisin yläreunaan pieninä kapseleina, alapalkki pelkkä yhteenveto (0.15.0), testattu tietokoneella |
| 30.12.2026 | U5: palaute 0.14.0:sta; uuden henkilön nimikenttä alapalkkiin (0.14.1), testattu tietokoneella |
| 30.12.2026 | U5: palaute 0.13.0:sta; tarkistus kevyemmäksi, alkunäkymä yhtenäiseksi, henkilöt alapalkkiin (0.14.0), testattu tietokoneella |
| 30.12.2026 | U5: 0.12.1 toimii iPhonella; käyttäjän kahdeksan huomiota toteutettu (0.13.0), testattu tietokoneella |
| 28.12.2026 | U5: iPhone-palaute 0.12.0:sta; avautuva rivi työntää sivua samassa tahdissa (0.12.1), testattu tietokoneella |
| 27.12.2026 | U5 aloitettu: alennus rivillä, pehmeä sulkeutuminen, rajauksen zoom (0.12.0), testattu tietokoneella |
| 27.12.2026 | U4 hyväksytty (myös päätös 0014); U5 seuraavaksi |
| 27.12.2026 | U4 testattu iPhonella (0.11.0): rajauksen testi toimii; odottaa hyväksyntää |
| 23.12.2026 | U0:n ulkoasumalli `design-ideas/mockup/` versionhallintaan pilvi-istuntoja varten (käyttäjän päätös) |
| 23.12.2026 | U4 julkaistu (0.11.0); projekti valmisteltu pilvi-istuntoja varten (SessionStart-koukku Node 24:lle ja `npm ci`:lle, CLAUDE.md:n "Pilvi-istunto" ja "Työtavat"); tuore klooni: testit 723 läpi |
| 23.12.2026 | U4 aloitettu; päätökset: kulmat aluksi kuvan reunoilla, uudelleenluvussa henkilöt säilyvät ja Kumoa palauttaa; toteutettu ja testattu tietokoneella (723 testiä, savutesti 34/34, Node-koe 0/8 → 8/8), katselmointi korjauksineen; päätös 0014; versio 0.11.0; iPhone-testi odottaa |
| 23.12.2026 | U3 aloitettu; päätös: Tyhjennä laskelma kumottavissa Kumoa-ilmoituksella |
| 23.12.2026 | U3 toteutettu ja testattu tietokoneella (667 testiä, savutesti 59/59, katselmointi korjauksineen); iPhone-testi odottaa |
| 23.12.2026 | U3 iPhone-testi: tulos täsmää; palautteesta 0.10.1 (yhteenveto piiloon kirjoitettaessa, valinnaiset kentät painikkeen taakse) |
| 23.12.2026 | U3 toinen palaute → 0.10.2: lomakkeen asettelu, loppusumma ilman automaattista näppäimistöä, Tarkista päivitykset |
| 23.12.2026 | U3 testattu iPhonella (0.10.2) ja hyväksytty; pienet epäkohdat myöhemmin |
| 23.12.2026 | U2 hyväksytty |
| 23.12.2026 | U2 toteutettu ja testattu tietokoneella: henkilöt, rivien henkilövalinnat, pikatoiminnot, kumoaminen, yhteenveto ja tallennusmuoto 2; VR-09: enintään 20 henkeä, nimi 30 merkkiä |
| 23.12.2026 | U1 hyväksytty; U2 aloitettu |
| 23.12.2026 | U1 toteutettu ja testattu tietokoneella: laskentaydin usealle henkilölle, 33 uutta testiä, A5:n usean hengen esimerkit, päätöksen 0002 täydennys |
| 23.12.2026 | U0 hyväksytty: ei Sinä- eikä maksajahenkilöä, ylimääräiset sentit listan ensimmäiselle, Jakamatta-rivi; A1, A3, VR-09, VR-09a, VR-13, VR-14, A5, päätös 0013 ja C4 päivitetty |
| 23.12.2026 | Versio 2 hyväksytty (päätös 0013): vaatimukset ja suunnitelma (C10, U0–U5) päivitetty; U0 aloitettu; `design-ideas/`-kansio |
| 22.12.2026 | Päätös 0012: portaali ja sovellukset omiin repositorioihinsa; R1 toteutettu ja testattu tietokoneella (repositorio `receipt-calculator`) |
| 18.12.2026 | Portaaliin linkki Reseptikirjaan (oma repositorio `Viggum/cookbook`, osoite `/cookbook/`); PWA-testit ja koonti läpi tietokoneella |
| 4.12.2026 | README projektin esittelyksi; kehittäjän ohjeet `docs/DEVELOPMENT.md`:hen |
| 3.12.2026 | ⋯-valikko ponnahduslistaksi ikoneilla (0.9.0); VR-10 ja VR-11: Palauta valinnat yhdistetty Kaikki kokonaan -toimintoon; testattu tietokoneella |
| 3.12.2026 | S6:n jatkopalaute (0.8.0): ‹ yläkulmaan, Jako-osio ⋯-valikkoon, Erotus vain erotuksen kanssa; testattu tietokoneella |
| 3.12.2026 | S6:n käyttöliittymäpalaute (0.7.0): ei tarkistustekstejä riveillä, lukumäärä otsikon vieressä, yläreunan painikkeet pois, kuitti rivien alle; testattu tietokoneella |
| 3.12.2026 | S4 hyväksytty, S5 siirretty käyttöönoton jälkeen; S6 toteutettu ja testattu tietokoneella (lukutilasto, saavutettavuus, siirtymät, README, tarkistuslista); odottaa lopputestiä iPhonella |
| 3.12.2026 | S3 hyväksytty; S4 toteutettu ja testattu tietokoneella (jakopainikkeet riveillä, tulospalkki, pikatoiminnot); odottaa iPhone-tarkistusta |
| 3.12.2026 | S3 iPhonella toimiva; palautteesta: tyyppivalikko, summat alas, "Näytä kuitti" (C5 muutettu käyttäjän luvalla), versio 0.4.0 |
| 3.12.2026 | S3 toteutettu ja testattu tietokoneella (tarkistusnäkymä, muokkaus, alennukset, kumoaminen, käsin syöttö); odottaa iPhone-tarkistusta |
| 3.12.2026 | S2 testattu iPhonella ja hyväksytty; S3 aloitettu |
| 3.12.2026 | S2 toteutettu ja testattu tietokoneella (syöttö, tunnistus, keskeytys, virheet, kaatumisen tunnistus, asetukset); odottaa iPhone-tarkistusta |
| 3.12.2026 | S1 hyväksytty; 24 h lasketaan kuitin lukemisesta (käyttäjän päätös) |
| 3.12.2026 | S0 hyväksytty; S1 toteutettu tietokoneen tasolla (tila, kumoaminen, yhteenveto, 24 h tallennus, testit) |
| 3.12.2026 | S0 tarkistettu iPhonella: Kuittilaskuri asentuu, Kuittitesti 0.6.0 tunnistaa kuvan ja PDF:n, vanha mallivälimuisti ja V7-malli poistuneet |
| 3.12.2026 | S0 aloitettu: tunnistus yhteiseksi (`shared/receipt-browser/`, `public/models/`), Kuittilaskurin pohja 0.1.0, Kuittitesti 0.6.0 |
| 3.12.2026 | Kuittilaskurin toteutussuunnitelma (C1–C9, vaiheet S0–S6) hyväksytty; VR-06 laajennettu alennuksiin |
| 3.12.2026 | V8 hyväksytty (vaihtoehto A), prototyyppi päättyi; EV-01 ja EV-02 muutettu tavoitteiksi |
| 3.12.2026 | V8: iPhone-ajot jätetty pois ja pilvitunnistus hylätty (käyttäjän päätökset); raportti ja ehdotus päätöksenä 0011 |
| 3.12.2026 | V8 aloitettu: V7:n koesivu poistettu ja pääsivulle lisätty sen jäänteiden siivous (0.5.0); testijoukko tietokoneella: 1/5 kuittia, 10/22 riviä, kattavuus 20/21 |
| 3.12.2026 | V7 päätetty (käyttäjän päätös): M3 ei jatkoon, ei tarkkuusmittausta; päätös 0010 täydennetty |
| 3.12.2026 | V7 muistikoe iPhonella: 4/5 onnistui, 1 kaatuminen (lopetusehto ≥ 2/5 ei täyttynyt), WASM 508 Mt, ajo 25–29 s |
| 3.12.2026 | V7: selvitys, käyttäjän päätös (pelkkä muistikoe, malli Hugging Facesta), muistikoe toteutettu ja mitattu tietokoneella (WASM 508 Mt, 18–24 s); päätös 0010; versio 0.4.0 |
| 3.12.2026 | Päätös 0009 hyväksytty; V7 aloitettu |
| 3.12.2026 | Tarkkuuskorjausten iPhone-tarkistus (0.3.0): valokuvat 21/30 → 24/30 riviä, kuitit 0–1 korj. 3/7 → 4/7, kaikki virheet merkitty, ei kaatumisia; tietokoneella 26/30 (JPEG-purun ero) |
| 3.12.2026 | Tarkkuuskorjaukset toteutettu ja katselmoitu: valokuvat 21/30 → 26/30 riviä, kuitit 0–1 korj. 3/7 → 6/7, aika ennallaan; päätös 0009 (ehdotus); versio 0.3.0; iPhone-tarkistus odottaa |
| 3.12.2026 | Tarkkuustyö ennen V7:ää aloitettu (käyttäjän päätös): virheanalyysi tehty, korjaukset 1–4 delegoitu ocr-specialistille |
| 3.12.2026 | V6 hyväksytty; päätös 0008 hyväksytty |
| 3.12.2026 | V6 iPhone-testi valmis: 16 kuittia × 3 (48 ajoa), ei kaatumisia; kuvat mediaani 4,1 s ja tarkkuus sama kuin tietokoneella, PDF:t täsmälleen samat |
| 3.12.2026 | V6 iPhone-testi: 13 kuvakuittia × 3, ei kaatumisia, mediaani 4,1 s, tarkkuus sama kuin tietokoneella; PDF:t ajamatta |
| 3.12.2026 | V6 katselmointi käsitelty (24 h ajokohtaisesti, SW-tallennusvirhe, kaatumisen tunnistus, säikeen testit ja vahti, numerointi) |
| 3.12.2026 | V6 toteutettu tietokoneen tasolla: tunnistus työsäikeessä, PDF selaimessa, mallit omalta sivustolta, loki, kaatumisen tunnistus, vienti ja `import-lab`; päätös 0008 (ehdotus); iPhone-testit odottavat |
| 3.12.2026 | V6 aloitettu: CSP `'wasm-unsafe-eval'` ja mallien tarjoilu omalta sivustolta (käyttäjän hyväksyntä), työsäie delegoitu ocr-specialistille |
| 3.12.2026 | V5 hyväksytty; päätös 0007 hyväksytty |
| 3.12.2026 | V5 toteutettu: esikäsittelyn oletukset (kontrasti, suikaloitu paikannus), merkintöjen kalibrointi; valokuvat 21/30, kattavuus 10/10, WASM-muisti 132 Mt; katselmointi käsitelty; päätös 0007 |
| 3.12.2026 | V5 aloitettu: esikäsittelykokeet M1:llä delegoitu ocr-specialistille (muisti, koko ja pienennystapa, kontrasti, suoristus, rajaus, kynnysten kalibrointi) |
| 3.12.2026 | V4 hyväksytty; päätös 0006 hyväksytty |
| 3.12.2026 | V4 toteutettu: M1 PaddleOCR omalla putkella, M2 Tesseract, kuvan esikäsittelyn perusta, mallien lataus tarkistussummin; mitattu WhatsApp- ja alkuperäisillä kuvilla sekä Live Textillä; katselmointi käsitelty; päätös 0006 |
| 3.12.2026 | V4 aloitettu: riippuvuudet lisätty, M1 omana ohuena toteutuksena, toteutus delegoitu ocr-specialistille |
| 3.12.2026 | V3 hyväksytty; Live Text -mittaus siirretty V4:n alkuun; päätös 0005 ja päätöksen 0004 täydennys hyväksytty |
| 3.12.2026 | V3 toteutettu: PDF-tekstikerros (M5), liitetyn tekstin sovitin (M4), rivien muodostus, yleinen jäsennin, tarkistukset, ajotyökalu; PDF-rivitarkkuus 10/10; katselmointi käsitelty; päätös 0005 |
| 3.12.2026 | V3 aloitettu: pdfjs-dist lisätty, mittaustyökaluun `--tag`, jäsennin delegoitu ocr-specialistille |
| 2.12.2026 | Suunnittelu valmis: vaatimukset, toteutussuunnitelma, CLAUDE.md ja aliagentit luotu |
| 3.12.2026 | V2 hyväksytty: 16 tarkistettua vastausta, mittaustyökalu ja tarkistussivut |
| 3.12.2026 | V2 toteutettu: vastausmuoto, 16 vastausluonnosta, mittaustyökalu, tarkistussivut, ryhmäalennus laskentaan; katselmointi käsitelty |
| 3.12.2026 | V2 aloitettu: 16 kuittia (3 PDF, 13 WhatsAppin kautta pienennettyä kuvaa), vastausmuoto, Node-ajo .ts-tuonneilla (päätös 0003) |
| 3.12.2026 | V1 hyväksytty; paikallinen kansio `testdata/receipts/` luotu testikuiteille |
| 3.12.2026 | V1 toteutettu ja testattu tietokoneella: laskentaydin, 52 laskentatestiä, päätös 0002, katselmointi käsitelty |
| 3.12.2026 | V0 hyväksytty; V1 aloitettu |
| 3.12.2026 | V0 testattu iPhonella: asennus, tietojen ja päivitysten eristys kunnossa |
| 3.12.2026 | V0 toteutettu ja testattu tietokoneella: pohja, portaali, receipt-lab ja counter, service workerit, CSP, testit, julkaisutyönkulku, README, päätös 0001; katselmointi käsitelty |
