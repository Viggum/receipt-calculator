# Kuittilaskuri – sovelluksen toteutussuunnitelma

Tila: **hyväksytty 3.12.2026**. Toteutetaan vaihe kerrallaan (S0–S6). Seuraavaan vaiheeseen siirrytään vain käyttäjän hyväksynnällä.

**Versio 2 (23.12.2026, päätös 0013):** useampi henkilö, yhden sivun laskelma ja rajaus ennen tunnistusta. Vaiheet U0–U5 ovat kohdassa [C10](#c10-versio-2-vaiheet-u0u5). S5 ja S6:n lopputesti siirtyvät niihin. Kohtien C1–C9 näkymä- ja jakokuvaukset (Kokonaan / Puoliksi / Poista, erillinen tulospalkki) koskevat versiota 1. Ne päivitetään sitä mukaa kuin U-vaiheet hyväksytään. C4 päivitettiin U0:n hyväksynnässä.

Vaatimukset: [REQUIREMENTS.md](REQUIREMENTS.md) · Prototyypin tulos: [päätös 0011](decisions/0011-v8-prototype-result.md) · Prototyypin suunnitelma: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · Tilanne: [../PROGRESS.md](../PROGRESS.md)

---

## C1 Tavoite ja lähtökohta

Tehdään varsinainen kuittilaskuri vaatimusten VR-01–VR-20 mukaan. Käyttö etenee neljässä vaiheessa:

1. Kuitti sisään.
2. Tunnistettu luonnos tarkistetaan ja korjataan.
3. Rivien jakotavat valitaan.
4. Kaverin maksettava summa luetaan.

Päätöksen 0011 mukaan tunnistus tehdään paikallisesti, ja sen tulos on aina **luonnos**. Sovelluksen tärkein tehtävä on tehdä tarkistuksesta nopeaa:

- Epävarmat rivit ja summien erotus näkyvät ensimmäisenä.
- Korjaus vaatii mahdollisimman vähän napautuksia.

Valmiina prototyypistä (testattu tietokoneella ja iPhonella):

| Osa | Sijainti | Käyttö sovelluksessa |
| --- | --- | --- |
| Laskentaydin A5 (kokonaisluvut, tarkka murtoluku, yksi pyöristys) | `shared/receipt-core/calc/` | Sellaisenaan |
| Jäsennin, tarkistukset ja rivimerkinnät | `shared/receipt-core/{parser,validate,layout}/` | Sellaisenaan |
| M1 PaddleOCR (kuvat ja kuvakaappaukset) ja esikäsittelyn oletukset (päätös 0007) | `shared/receipt-core/{engines,preprocess}/` | Sellaisenaan |
| M5 PDF-tekstikerros | `shared/receipt-core/engines/pdf-text.ts`, `shared/receipt-browser/recognition/pdf.ts` | Siirretty yhteiseksi S0:ssa (C3) |
| Työsäie, keskeytys, edistyminen, jumivahti | `shared/receipt-browser/recognition/` | Siirretty yhteiseksi S0:ssa (C3) |
| Mallivarasto (lataus, SHA-256, poisto, tila) | `shared/receipt-browser/models/` | Siirretty yhteiseksi S0:ssa (C3) |
| Loki ja kaatumisen tunnistus | `shared/receipt-browser/diagnostics/log.ts` | Siirretty yhteiseksi S0:ssa (C3) |
| PWA-pohja (manifest, service worker, CSP, päivitys) | `public/<sovellus>/`, `shared/pwa/` | Kopioidaan (`docs/DEVELOPMENT.md`, "Uuden sovelluksen lisääminen") |

Lopullisesta sovelluksesta jätetään pois M2 Tesseract, M4 Live Text, mittaustyökalun vientiominaisuudet ja hylätyt esikäsittelyvalinnat.

## C2 Sovellus portaalissa

- **Hakemisto ja tunniste:** `receipt-calculator`, osoite `/receipt-calculator/receipt-calculator/` (PR-02:n esimerkki; 22.12.2026 asti `/pwa-apps/receipt-calculator/`, päätös 0012). Kotinäytön nimi "Kuittilaskuri".
- **Avaimet:** oma manifest, `id`, service worker, kuvakkeet ja CSP. Välimuistit `receipt-calculator-…` ja tallennusavaimet `receipt-calculator:…` (TS-04).
- **CSP:** sama kuin Kuittitestissä (`'wasm-unsafe-eval'`, `connect-src 'self'`). Lisäksi `img-src 'self' blob:`, jotta muistissa oleva kuitin kuva voidaan näyttää (C9 kohta 5). Ulkoisia osoitteita ei ole.
- **Kuittitesti (`receipt-lab`)** jää kehitystyökaluksi mittauksia varten. Se käyttää samaa yhteistä tunnistuskoodia, joten uudet kuitit voidaan mitata samalla tunnistuksella kuin sovelluksessa.

## C3 Arkkitehtuuri

```text
shared/receipt-core/        Ennallaan: laskenta, jäsennin, tarkistukset, moottorit (selain + Node)
shared/receipt-browser/     UUSI: selainpuolen tunnistus, siirretty receipt-labista
  recognition/              työsäie, asiakas, PDF, protokolla (yksi malli muistissa, keskeytys, vahti)
  models/                   mallivarasto, parametrina sovelluksen välimuistin etuliite (TS-04)
  diagnostics/              loki ja kaatumisen tunnistus, parametrina sovelluksen avainetuliite
receipt-calculator/         UUSI sovellus
  main.ts                   käynnistys ja näkymien vaihto
  src/state/                laskelman tila: rivit, korjaukset, jakovalinnat, kumoaminen (puhtaat funktiot)
  src/storage/              keskeneräinen laskelma 24 h (VR-15–VR-18)
  src/views/                näkymät: alku, lukeminen, laskelmasivu (versio 2, U3), asetukset
public/receipt-calculator/  manifest, sw.js, kuvakkeet
public/models/pp-ocrv5-mobile/  mallit siirretään yhteiseen paikkaan; molemmat sovellukset hakevat ne täältä omiin välimuisteihinsa
```

- **Tila on puhdas tietorakenne,** ja sitä muutetaan puhtailla funktioilla, jotka testataan Vitestillä. Näkymät vain piirtävät tilan ja välittävät käyttäjän toiminnot.
- **Laskenta tehdään aina laskentaytimellä** tilasta johdettuna. Sovellus ei tallenna eikä laske summia muuten (A5).
- **Ei UI-kehystä.** TypeScript ja pieni oma piirtoapu, jossa teksti asetetaan aina `textContent`-tyyppisesti (TS-02). Perustelu: näkymiä on neljä, uusi riippuvuus lisäisi ylläpitoa (EV-10), ja prototyypin käyttöliittymä toimi samalla tavalla. Jos näkymien koodi alkaa monimutkaistua, Preactin (noin 4 kt) käyttöönotosta kysytään lupa erikseen.
- **Rivin tila:** prototyypin `DraftRow` sekä seuraavat lisätiedot:
  - jakovalinta (`full`/`half`/`none`, oletus `full`)
  - tieto käsin tehdystä korjauksesta tai lisäyksestä
  - pysyvä tunniste kumoamista ja animointia varten.

  Ryhmäalennukset ja koko ostoksen alennus pidetään tilassa omina kenttinään, kuten jäsentimen tuloksessa.
- **Hinnat ja summat:** "Hintoja ei koskaan muuteta automaattisesti". Kun käyttäjä muuttaa määrää tai yksikköhintaa, rivin summa ei muutu itsestään. Sovellus näyttää ristiriidan merkintänä, kuten tunnistuksessakin. Summien erotus lasketaan aina uudelleen.

## C4 Näkymät ja käyttö

Versio 2, U0:n hyväksytyn mallin mukaan (päätös 0013, 23.12.2026). Malli: `design-ideas/mockup/` (versionhallinnassa 23.12.2026 alkaen; C4:n tarkennukset menevät sen edelle). Version 1 näkymät (Tarkistus sekä Jako ja tulos erikseen, Kokonaan / Puoliksi / Poista) ovat git-historiassa.

| Näkymä | Sisältö | Vaatimukset |
| --- | --- | --- |
| **Alku** | Iso painike "Kuvaa tai valitse kuitti": iOS tarjoaa kameran, kuvakirjaston ja Tiedostot (myös PDF). Vihje: sähköinen kuitti tai kuvakaappaus on tarkin. Jos tallessa on laskelma, "Jatka edellistä" (kauppa, rivien määrä, lukuaika). "Syötä tuotteet käsin". | VR-01, VR-15 |
| **Rajaus** (vain kuvat) | Aina tumma. Kuva ja neljä vedettävää kulmaa, alussa kuvan reunoilla (U4, käyttäjän päätös); rajauksen ulkopuoli himmennetään. Käännä (90°) ja Tunnista; yläreunassa Vaihda kuva ja Peruuta. Ohje: "Vedä kulmat kuitin kulmiin. Vino kuva oikaistaan. Zoomaa kahdella sormella." | VR-02, VR-03 |
| **Tunnistus** | Edistyminen vaiheittain ja Keskeytä. Virheen sattuessa Yritä uudelleen tai Vaihda kuva. Ensimmäisellä kerralla mallien lataus näytetään erikseen (13 Mt). | VR-04, VR-05, VR-19, EV-06 |
| **Laskelma** (yksi sivu) | Yläpalkki: ‹ alkuun, kauppa ja aika, ⋯-valikko (Jaa kaikki kaikille tasan, Tyhjennä jako, Rajaa kuva uudelleen, Näytä kuitti, Poista kuitti). Tilarivi: "Täsmää · X €" tai erotus, ja "N tuotetta tarkistettava" (napautus näyttää syyn ja Oikein-painikkeen tuotteella kerrallaan). Henkilörivi: pienet kapselit (napautus avaa valintatilan) ja + (uusi henkilö). Tuotelista: rivin reunassa jakopalkki valittujen henkilöiden väreillä (jakamaton katkoviivana), nimi, henkilöt, hinta ja tarkistettavan oranssi merkki; napautus avaa alasvetovalikon (kentät, Kenelle-valinnat, Poista rivi, Valmis). Lisää tuote. Alennukset omina riveinään. Kiinteä alapalkki: jokaisen osuus ja Jakamatta; napautuksesta suuremmaksi, jolloin näkyvät myös jakopalkki koko kuitille, tuotteiden määrät ja kuitin summa. | VR-06–VR-14 |
| **Valintatila** | Henkilön napautus: yläpalkki henkilön värillä, nimi muokattavana, "Napauta tuotteet · N valittu", Poista henkilö ja Valmis. Rivin napautus valitsee tai poistaa valinnan (ympyrä ja ✓); valitsemattomat himmennetään. | VR-09, VR-09a, VR-12 |
| **Asetukset** (pieni) | Versio ja päivitys (huutomerkki alkunäkymässä, kun uusi versio on valmiina), mallien koko, mallien poisto ja uudelleenlataus, loki vianetsintään | VR-20 |

Toteutuksen tarkennukset U3:ssa (23.12.2026):

- Rivin kentät tallentuvat Valmis-painikkeesta (tai rivin uudesta napautuksesta) yhtenä kumoamisaskeleena. Kenelle-valinnat tallentuvat heti, kuten valintatilassa. Valmis ilman muutoksia kuittaa tarkistettavan rivin. Jos kentissä on virhe, Valmis pitää valikon auki syineen, eikä toista riviä avata ennen korjausta; rivin uusi napautus hylkää virheelliset muutokset ja sulkee valikon. Tyhjänä jätetty uusi rivi hylätään.
- Pullonpalautuksella näytetään vain nimi, tyyppi ja summa.
- Rivin lomakkeessa näkyvät ensin nimi, rivin summa ja tyyppi (puolikkaat), avattuna määrä, yksikkö ja yksikköhinta kolmanneksina ja alennus ja pantti puolikkaina. Kentät ovat 44 px korkeita (A3:n kosketusalueen alaraja), joten lomaketta tiivistetään asettelulla, ei pienemmillä kentillä. Määrä, yksikköhinta, alennus ja pantti ovat valinnaisia: ne näkyvät, kun rivillä on jokin niistä, tai painikkeesta "Lisää määrä, yksikköhinta, alennus tai pantti" (iPhone-palaute 23.12.2026: toistoa käsin syötettäessä).
- Yhteenveto piilotetaan, kun tekstikentässä on fokus, koska iOS nostaa kiinteän yhteenvedon näppäimistön päälle muokattavan rivin eteen (iPhone-palaute 23.12.2026). Kirjoitettaessa sivun loppuun jätetään tilaa ja fokusoitu kenttä vieritetään näppäimistön yläpuolelle.
- Loppusumman tai alennuksen avaaminen ei avaa näppäimistöä; uusi koko ostoksen alennus ja uusi tuote avaavat (iPhone-palaute 23.12.2026).
- Asetukset ja tiedot → Versio: **Tarkista päivitykset** hakee uuden version heti (käyttäjän toive 23.12.2026).
- Alennukset (ryhmäalennukset ja koko ostoksen alennus) ja kuitin loppusumma ovat omana listanaan tuotteiden alla, ja ne muokataan samanlaisessa alasvetovalikossa. Tilarivin summamerkki avaa loppusumman. Koko ostoksen alennuksen voi lisätä listan "Lisää koko ostoksen alennus" -rivistä.
- Näytä kuitti avaa kuvan tai PDF:n tuotteiden alle (Piilota vapauttaa muistin).
- Poista kuitti (30.12.2026 asti "Tyhjennä laskelma") ilman vahvistusta: alkunäkymässä Kumoa palauttaa ja tallentaa laskelman (käyttäjän päätös 23.12.2026).
- Rajaa kuva uudelleen lisättiin ⋯-valikkoon U4:ssä (ks. alla).
- Asetukset ja tiedot ovat alkunäkymän alalaidassa.
- Uusi henkilö: näppäimistön Valmis (Enter) lisää henkilön ja avaa valintatilan; kentästä poistuminen vain lisää henkilön.
- Ilmoitus Kumoa-painikkeella: rivin, henkilön ja alennuksen poisto sekä pikatoiminnot. Seuraava muutos sulkee ilmoituksen, joten Kumoa peruu aina ilmoituksen kuvaaman toiminnon.

Toteutuksen tarkennukset U4:ssä (23.12.2026):

- Rajauksen kulmat ovat aluksi kuvan reunoilla, eivät mallin tapaan sisäpuolella, joten pelkkä Tunnista lukee koko kuvan kuten ennen (käyttäjän päätös 23.12.2026). Kuvan ympärillä on tilaa, jotta reunalla olevaan kulmaan ylettyy.
- Yläpalkissa on mallin "Vaihda kuva" -painikkeen lisäksi Peruuta. Se palaa alkuun tai, uudelleenrajauksessa, laskelmaan. Vaihda kuva aloittaa aina uuden kuitin (VR-17), myös uudelleenrajauksessa: henkilöt säilyvät vain, kun sama kuva luetaan uudelleen. Peruuta palaa silloin alkuun, jossa edellinen laskelma on "Jatka edellistä" -kohdassa.
- Kulma siirtyy sormen mukana samalla etäisyydellä, joten se ei hyppää sormen alle. Kulmia ei voi vetää ristiin.
- Käännä kääntää kuvan ja kulmat 90° myötäpäivään. Kulmat pysyvät samoissa kohdissa kuittia.
- Keskeytä palaa kuvan rajaukseen samoilla kulmilla (malli). PDF:n keskeytys näyttää virhenäkymän kuten ennen.
- Virhenäkymässä on kuvalle "Rajaa kuva uudelleen", kun kuva luettiin mutta rivejä ei löytynyt.
- **Rajaa kuva uudelleen** (⋯-valikko, vain kuvalle, kun kuva on vielä muistissa): rajaus alkaa edellisistä kulmista. Uusi luku korvaa rivit, valinnat ja korjaukset, mutta henkilöt nimineen ja väreineen säilyvät. Ilmoituksen Kumoa palauttaa edellisen laskelman. Peruuta palaa laskelmaan muuttamatta sitä (käyttäjän päätös 23.12.2026).
- Tekninen toteutus: [päätös 0014](decisions/0014-crop-and-perspective-correction.md).

Toteutuksen tarkennukset U5:ssä (käyttäjän pyynnöt 27.12.2026):

- Rivin oma alennus näkyy hinnan alla pienellä ja haaleana, esim. "alennus -0,50 €". Hinta sisältää alennuksen jo valmiiksi. Ryhmäalennus ja koko ostoksen alennus näkyvät edelleen omina riveinään.
- Kaikki avautuva myös sulkeutuu pehmeästi, samalla kestolla (0,25 s, 28.12.2026 asti 0,2 s) ja kiihtyvyydellä: tuotteen ja summien alasvetovalikot, lisäkentät, uusi ja poistettu rivi, yhteenvedon pienennys, Asetukset ja tiedot, ⋯-valikko ja ilmoitus. Rivin korkeus liukuu, ja nuoli kääntyy samalla. Tiedot tallentuvat heti eikä mikään odota animaatiota, joten seuraavan rivin voi avata kesken edellisen sulkeutumisen. `prefers-reduced-motion` poistaa liikkeen kokonaan.
- Avautuva rivi työntää sivua: jos rivi ei mahdu näkyviin, sivu vierii samassa tahdissa kuin rivi kasvaa, ja molemmat alkavat ja päättyvät yhtä aikaa (käyttäjän palaute 28.12.2026; aiemmin vieritys alkoi vasta, kun rivi oli auki). Kiihtyvyys alkaa pehmeästi, jotta työntö ehtii näkyä. Selaimen oma vieritysankkurointi on pois käytöstä (`overflow-anchor: none`), koska se siirtäisi sivua eri tahdissa (Chrome, Safari versiosta 27; MDN, tarkistettu 28.12.2026). Lisäkenttien avaus siirtää sivua kuten ennenkin, kohdistetun kentän ja näppäimistön mukaan.
- Tekniikka (`src/views/motion.ts`): suljettavasta jää hetkeksi näkyviin pelkkä kopio, ja oikea elementti vapautuu heti. CSS:n `display`-siirtymiä ei käytetä, koska Safari 27 poistaa ne popover-valikoilta (MDN:n yhteensopivuustiedot, tarkistettu 27.12.2026).
- Rajausnäkymää zoomataan kahdella sormella (enintään 6×), ja zoomattua kuvaa siirretään yhdellä sormella. Kulman päältä alkava veto siirtää aina kulmaa. Kulmat pysyvät samoissa kohdissa kuittia ja kahvat samankokoisina. Kuvan reuna tulee enintään näkymän reunaan, joten kuva ei katoa näkyvistä. Käännä näyttää taas koko kuvan. Jos nipistyksen ensimmäinen sormi osuu kulmaan, kulma palaa paikalleen; selvästi vedetty kulma (vähintään 12 px) jää siihen, mihin se vedettiin.
- "Lisää koko ostoksen alennus" on samassa kohdassa kuin alennuksen oma rivi, ryhmäalennusten jälkeen, jotta rivi ei vaihda paikkaa auetessaan.

Toteutuksen tarkennukset U5:ssä (käyttäjän palaute 30.12.2026); nämä menevät U3:n tarkennusten edelle:

- **Liitä leikepöydältä** alkunäkymässä: kuva (tai PDF, jos selain antaa sen) luetaan muistiin kuten valittu tiedosto. iOS kysyy luvan omalla Liitä-kuplallaan. Painike näkyy vain, jos selain tukee sitä. iOS antaa verkkosivulle leikepöydältä tiedostoista vain kuvat, ei PDF:ää, kummallakaan tavalla (`clipboard.read` ja `paste`-tapahtuma; WebKitin lähdekoodi `Clipboard.cpp` ja `PasteboardCocoa.mm`, luettu 1.1.2027). Siksi ilmoitus ohjaa valitsemaan PDF:n kohdasta Kuvaa tai valitse kuitti.
- Rivin lomakkeessa näkyvät nimi, **Hinta €** (ennen "Rivin summa €") ja Kenelle. Määrä, yksikkö, yksikköhinta, alennus ja pantti ovat **Lisätiedot**-kohdassa, joka on aina aluksi kiinni, myös kun kentissä on arvoja. Se on auki itsestään vain, kun määrä × hinta ei täsmää tai piilossa olevassa kentässä on virhe.
- Tyyppi-kenttää ei ole. Rivi on pullonpalautus, jos sen nimessä on jokin tunnistuksen palautussanoista; hinta vähennetään silloin etumerkistä riippumatta. Jos nimeä ei muuteta, tyyppi säilyy. Jos palautus on luettu ilman miinusta, lomakkeessa on "Merkitse pullonpalautukseksi" (iOS:n numeronäppäimistössä ei ole miinusta).
- Tarkistettavan rivin alla on syy ja **Oikein**-painike, joka kuittaa rivin avaamatta sitä (Kumoa peruu). Kuittaus poistaa myös määrä × hinta -ristiriidan merkin; muokkaus, joka jättää ristiriidan, merkitsee rivin uudelleen. Nimetön rivi on avattava ja nimettävä.
- Henkilörivi pysyy yläpalkin alla, kun sivua vieritetään, joten seuraavan henkilön voi valita missä kohdassa tahansa. Valintatilaan siirtyminen ei siirrä sivua: kaikki säilyttää tilansa, vaikka se piilotetaan.
- Tilarivi: merkit ovat pieniä, mutta kosketusalue on 44 px. Kunnossa oleva tila on haalea teksti ilman taustaa; väritausta on vain sillä, mikä vaatii toimia.
- Yhteenveto on pienenä aina, kun laskelma avataan. Pienenä se näyttää osuudet ja Jakamatta-summan; jakamattomien määrä ja kuitin summa näkyvät kahvasta suurennettuna.

Toteutuksen tarkennukset U5:ssä, versiot 0.14.0–0.15.2 (käyttäjän palaute 30.12.2026 ja 1.1.2027, mallina käyttäjän luonnokset); nämä menevät edellisten edelle:

- Tarkistettavassa tuotteessa on vain oranssi piste hinnan vieressä, koska jokaisen tuotteen oma lisärivi teki listasta levottoman. Tilamerkki "N tuotetta tarkistettava" näyttää syyn ja **Oikein**-painikkeen ensimmäisen tuotteen alla. Oikein siirtyy seuraavaan, samoin Valmis, jos tarkistettavana oleva tuote avattiin ja korjattiin. Merkin uusi napautus siirtyy seuraavaan tai sulkee ainoan. Nimettömällä tuotteella painike on **Avaa**. Kumoa palauttaa tuotteen tarkistettavaksi.
- Alkunäkymän valinnat ovat samanlaisia rivejä: kuvake, teksti ja nuoli ovat samoilla linjoilla. Järjestys: Kuvaa tai valitse kuitti (korostettu), Liitä leikepöydältä, Jatka edellistä, Syötä tuotteet käsin; alempana Asetukset ja tiedot. Luonnoksen "Luonnos"-merkkiä ei ole.
- Henkilöt ovat pieninä kapseleina yläpalkin alla (näkyvä korkeus 30 px, kosketusalue 44 px) ja pysyvät näkyvissä vieritettäessä. Kapselissa on väri ja nimi, ei tuotemäärää. **+** on viimeisen kapselin vieressä; kun henkilöitä on monta, kapselit vierivät ja **+** pysyy reunassa.
- **+** avaa nimikentän kapselien jatkoksi, uuden henkilön väriseksi; painike on sillä aikaa ✕ (Peruuta). Näppäimistön Seuraava, kentästä poistuminen tai tuotteen napautus lisää henkilön ja sulkee kentän. Tuotteiden valinta ei avaudu itsestään, vaan henkilön kapselista (versio 0.15.2, käyttäjän pyyntö 1.1.2027); nimen jälkeinen tuotteen napautus vain päättää kirjoittamisen. Tyhjällä nimellä ketään ei lisätä.
- Alapalkki on pelkkä yhteenveto: nimi ja osuus, reunassa Jakamatta. Siitä ei lisätä eikä valita henkilöitä, vaan napautus mihin tahansa suurentaa tai pienentää sen; kahva on siksi matala. Valintatilassa valitun henkilön osuus erottuu ja muut himmenevät. Kun henkilöitä on monta, kaikki summat näkee suurentamalla (käyttäjän päätös: siistimpi ulkoasu on tärkeämpi kuin kaikki summat kerralla).
- Mikään ei liiku, kun nimikenttä avataan, siihen kirjoitetaan tai se suljetaan (versio 0.15.1, käyttäjän palaute 30.12.2026). iOS vierittää kohdistetun kentän näkyvän alueen keskelle, vaikka se olisi jo näkyvissä (WebKit, `_zoomToFocusRect`), joten kentät kohdistetaan ilman vieritystä (`focusInPlace`), myös nimi valintatilan yläpalkissa. Nimen virhe näkyy ensimmäisen tuotteen päällä eikä työnnä tuotteita.
- Kun uusi versio on valmiina, alkunäkymän rivillä "Asetukset ja tiedot" on oranssi huutomerkki, ja Versio on asetuksissa ensimmäisenä, jotta päivityspainike näkyy heti (versio 0.15.1, käyttäjän pyyntö 30.12.2026).
- Kokeiltu ja hylätty (käyttäjä 30.12.2026): henkilöt ja lisääminen alapalkissa. Versiossa 0.14.0 nimi kirjoitettiin silloin yläpalkkiin ja katse hyppäsi ruudun laidalta toiselle; versiossa 0.14.1 nimikenttä oli alapalkissa näppäimistön päällä, mikä oli iPhonella huonompi.
- Luonnoksesta ei otettu: nimen ja värin erillistä ikkunaa (käyttäjän rajaus), prosentteja, oranssia ja keltaista henkilövärinä (oranssi on tarkistettaville), nimiä henkilön värillä eikä oikealle osoittavaa nuolta tuotteissa, jotka avautuvat paikallaan.

Ulkoasu (A3):

- Värit vaaleassa tilassa: pohja `#eef2ef`, pinta `#ffffff`, teksti `#15201b`, korostus kuusenvihreä `#1f6b4f`. Tummassa tilassa pohja `#0c1310`, pinta `#16201b`, korostus `#5bc495`.
- Henkilöiden värit vuorotellen: vihreä, sininen, violetti, ruusu, turkoosi, liuskeenharmaa. Oranssi on varattu tarkistettaville riveille.
- Fontti: järjestelmäfontti; summat ja otsikot pyöristetyllä fontilla (`ui-rounded`) tasalevein numeroin. Fontteja ei ladata.
- Kortit pyöristetyin kulmin, kevyet siirtymät (`prefers-reduced-motion` huomioidaan). Painikkeiden kosketusalueet ovat vähintään 44 pt.
- Henkilöiden nimiä ei taivuteta missään tekstissä.

## C5 Tallennus ja tietosuoja

- Keskeneräinen laskelma tallennetaan avaimeen `receipt-calculator:calculation`: rivit, korjaukset, valinnat ja kuitin lukuaika. Ei kuvaa, PDF:ää eikä tunnistuksen raakatekstiä (VR-16, TS-03).
- Tallennus tehdään jokaisen muutoksen jälkeen. Avattaessa laskelma, jonka kuitti luettiin yli 24 tuntia sitten, poistetaan eikä sitä palauteta (VR-15, VR-18; käyttäjän päätös 3.12.2026: aika lasketaan kuitin lukemisesta, ei viimeisestä muutoksesta). Uusi kuitti korvaa edellisen, ja Tyhjennä poistaa tallennuksen (VR-17).
- Loki ei sisällä kuitin sisältöä (vain vaiheet, ajat, muisti ja virhekoodit), kuten prototyypissä.
- Kuva tai PDF pidetään muistissa niin kauan kuin sovellus on auki, jotta sen voi katsoa tarkistuksen aikana ("Näytä kuitti", C9 kohta 5). Sitä ei tallenneta (TS-03), joten se katoaa, kun sovellus suljetaan tai iOS sulkee sen; laskelma jatkuu silloin ilman kuvaa. Uusi kuitti korvaa sen.

## C6 Vaiheet

Jokaisen vaiheen lopussa:
- testit, tyyppitarkistus ja koonti
- code-reviewer
- PROGRESS.md
- käyttäjän hyväksyntä.

Merkinnät **T** (testattu tietokoneella) ja **i** (testattu iPhonella kotinäytöltä) erotellaan.

1. **S0 Pohja ja yhteinen tunnistus**
   - `receipt-calculator`: manifest, service worker, kuvakkeet, CSP ja linkki portaalissa.
   - Selainpuolen tunnistus siirretään hakemistoon `shared/receipt-browser/` ja mallit hakemistoon `public/models/`. Kuittitesti käyttää siirrettyä koodia.
   - Valmis, kun Kuittilaskuri asentuu kotinäytölle erikseen ja Kuittitesti toimii ennallaan (yksi tarkistusajo iPhonella).
2. **S1 Laskelman tila ja tallennus**
   - Tilan tietorakenne ja puhtaat muutosfunktiot: luonnoksesta tilaksi, rivin muokkaus, poisto, lisäys, jakovalinnat, pikatoiminnot ja kumoaminen.
   - Tila kytketään laskentaytimeen. Lisäksi 24 tunnin tallennus.
   - Valmis, kun yksikkö- ja ominaisuustestit kattavat VR-09–VR-18:n säännöt, A5:n esimerkit läpäistään tilan kautta ja "Palauta valinnat" säilyttää korjaukset (VR-11).
3. **S2 Syöttö ja tunnistus**
   - Tiedoston valinta (kamera, kuva, PDF), tunnistus työsäikeessä, edistyminen, keskeytys, uudelleenyritys ja kuvan vaihto.
   - Mallien lataus ja virhetilanteet. Kaatumisen tunnistus.
   - Valmis, kun kuva ja PDF tunnistuvat iPhonella kotinäytöltä ja keskeytys sekä uudelleenyritys toimivat.
4. **S3 Tarkistus ja korjaus**
   - Rivilista merkintöineen, summien erotus, muokkaus, poisto, lisäys sekä alennusten ja pantin muokkaus.
   - Valmis, kun kehitysjoukon kuitti korjautuu sovelluksessa oikeaksi ja erotus nollautuu.
5. **S4 Jako ja tulos**
   - Jakovalinnat, pikatoiminnot, kumoaminen ja tulosalue.
   - Valmis, kun A5:n esimerkit voi toistaa käsin syötettyinä ja tulos vastaa laskentaytimen testejä.
6. **S5 Käsin rajaus**
   - Kuvan neljä kulmaa säädettävinä, perspektiivin oikaisu ja uusi tunnistus (VR-03).
   - Valmis, kun vinossa kuvattu kuitti voidaan rajata ja tunnistaa uudelleen iPhonella.
7. **S6 Viimeistely ja hyväksyntä**
   - Ulkoasu, animaatiot ja saavutettavuus.
   - Liitteen tarkistuslista (prototyypin suunnitelma).
   - README:n ohjeet: käyttö, testaus iPhonella ja päivitys.
   - Lopputesti iPhonella: vähintään 10 kuittia koko polku läpi ilman kaatumisia (EV-04). Mukaan PDF, kuvakaappaus ja valokuvia.
   - Valmis, kun käyttäjä hyväksyy sovelluksen käyttöön.

Vaiheiden S3 ja S4 järjestystä voi vaihtaa. S5:n voi myös siirtää käyttöönoton jälkeen, jos rajausta ei käytännössä tarvita.

## C7 Testaus

- **Laskenta ja tila:** Vitest-esimerkki- ja ominaisuustestit (A5:n pakolliset ominaisuudet tilan kautta).
- **Tallennus:** 24 tunnin rajat ja vanhan laskelman poisto (vale-kello).
- **Näkymät:** piirtofunktioiden testit DOM-ympäristössä vain, jos se ei vaadi uutta riippuvuutta. Muuten iPhonella tarkistuslistalla.
- **PWA:** nykyiset rakennetestit laajenevat automaattisesti uuteen sovellukseen (CSP, manifest, tunnisteiden eristys).
- **Tunnistuksen tarkkuus:** ei uusia hyväksymisrajoja (EV-01 ja EV-02 ovat tavoitteita). Kuittitestillä ja mittaustyökalulla seurataan, ettei tarkkuus heikkene.
- **iPhone:** jokaisen vaiheen lopussa lyhyt tarkistus kotinäytöltä. Laaja ajo vain S6:ssa.

## C8 Riskit

| Riski | Hallinta |
| --- | --- |
| Valokuvien korjaaminen on työlästä (noin 8 korjausta kuittia kohden) | Epävarmat rivit ensin, nopea muokkaus, poisto pyyhkäisyllä tai painikkeella, sähköisen kuitin suositus. Tarkkuutta parannetaan myöhemmin uusilla kuiteilla. |
| iOS sulkee sovelluksen kesken käytön | Tallennus jokaisen muutoksen jälkeen (VR-15) |
| Koodin siirto rikkoo Kuittitestin | S0:ssa siirto ilman toiminnallisia muutoksia, testit ja iPhone-tarkistus |
| Mallien siirto uuteen polkuun lataa ne uudelleen | Kertaluonteinen 13 Mt lataus, ja vanha välimuisti poistetaan |
| Käyttöliittymäkoodi monimutkaistuu ilman kehystä | Tila erillään näkymistä. Tarvittaessa Preact käyttäjän luvalla. |

## C9 Käyttäjän päätökset (3.12.2026)

1. Hakemisto `receipt-calculator`, kotinäytön nimi "Kuittilaskuri".
2. Käyttöliittymä ilman kehystä. Preact vain käyttäjän luvalla, jos koodi monimutkaistuu.
3. Koko ostoksen alennus ja ryhmäalennukset ovat muokattavissa (VR-06 laajennettu).
4. Kuittitesti jää portaaliin kehitystyökaluksi. (22.12.2026: jää kehitystyökaluksi samaan repositorioon, mutta ei portaalin listalla; päätös 0012.)
5. Luettua kuittia voi katsoa sovelluksessa ("Näytä kuitti"); kuva tai PDF on muistissa vain sovelluksen ollessa auki, ei tallennusta (C5 muutettu S3:n iPhone-palautteesta, 3.12.2026).
6. Vähemmän tekstiä tarkistusnäkymään (S6:n iPhone-palaute, 3.12.2026). Riveillä ei ole tarkistusperustetta: oranssi merkki riittää, lukumäärä näkyy otsikon vieressä ja syy rivin muokkauksessa. Yläreunan painikkeet "Tarkista seuraava", "Kumoa" ja "Näytä kuitti" poistettiin. Kuitti avautuu rivien alle, jotta rivejä voi verrata siihen. Jakopainikkeen uusi napautus perii valinnan (VR-12), joten siitä ei näytetä ilmoitusta. Kumoa-ilmoitus jäi vain rivin poistoon ja pikatoimintoihin, koska ne muuttavat kerralla enemmän.
7. Tarkistusnäkymän jatkopalaute (3.12.2026). Alareunan "Alkuun" korvattiin vasemman yläkulman ‹-painikkeella. Jako-osio poistettiin: pikatoiminnot (VR-10) ovat oikean yläkulman ⋯-valikossa ilman selitystekstiä. Erotus-rivi näkyy vain, kun summat eroavat; kun ne täsmäävät, loppusumman perässä on ✓.
8. ⋯-valikko on pieni ponnahduslista painikkeen alla, ja jokaisella rivillä on ikoni ja lyhyt teksti. "Palauta valinnat" yhdistettiin "Kaikki kokonaan" -toimintoon, koska ne tekivät saman (VR-10 ja VR-11 muutettu, 3.12.2026).

## C10 Versio 2: vaiheet U0–U5

Perusteet ja vaihtoehdot: [päätös 0013](decisions/0013-version-2-people-split-and-crop.md). Vaatimukset: A1, A2, A5, VR-02, VR-03, VR-06, VR-09–VR-16.

Jokaisen vaiheen lopussa:
- testit, tyyppitarkistus ja koonti
- code-reviewer (ei U0:ssa, koska malli ei ole sovelluskoodia)
- PROGRESS.md
- käyttäjän hyväksyntä.

1. **U0 Ulkoasumalli**
   - Klikattava HTML-malli kiinteällä esimerkkidatalla, ei tunnistusta eikä sovelluskoodia.
   - Mukana: laskelmasivu (henkilörivi, tuotelista, alasvetovalikko, henkilön valintatila, kiinteä yhteenveto), rajausnäkymä, vaalea ja tumma tila.
   - Malli on kansiossa `design-ideas/mockup/`. Se oli aluksi paikallinen ja lisättiin versionhallintaan 23.12.2026 pilvi-istuntoja varten (käyttäjän päätös). iPhonella sitä katsotaan kehityspalvelimen kautta lähiverkossa.
   - Valmis, kun käyttäjä hyväksyy ulkoasun. Sen jälkeen A3 ja C4 päivitetään.
2. **U1 Laskentaydin usealle henkilölle**
   - Uusi yleinen funktio hakemistoon `shared/receipt-core/calc/` sekä A5:n esimerkki- ja ominaisuustestit.
   - Mittaustyökalu (`tools/bench/validate.ts`) käyttää nykyistä kahden hengen funktiota. U1:ssä ratkaistaan, toteutetaanko se yleisen funktion avulla.
   - Valmis, kun kaikki uudet ja vanhat laskentatestit menevät läpi.
3. **U2 Laskelman tila ja tallennus**
   - Henkilöt sekä rivien henkilövalinnat.
   - Pikatoiminnot ja kumoaminen.
   - Tallennusmuodon versio 2. Vanhan muodon laskelmaa ei muunneta vaan se poistetaan: se on enintään 24 tuntia vanha.
   - Valmis, kun VR-09–VR-17:n säännöt on katettu testeillä.
4. **U3 Laskelmasivu**
   - Uusi ulkoasu mallin mukaan: henkilörivi, valintatila, alasvetovalikko ja kiinteä yhteenveto.
   - Korvaa nykyisen tarkistus- ja jakonäkymän.
   - Valmis, kun kolmen hengen kuitti jaetaan iPhonella kotinäytöltä ja tulos vastaa laskentaytimen testejä.
5. **U4 Rajaus ennen tunnistusta** (korvaa S5:n)
   - Rajausnäkymä: kulmat ja kääntö.
   - Perspektiivin oikaisu puhtaana funktiona Nodessa testattuna.
   - Uudelleenrajaus laskelmasivulta.
   - Valmis, kun vinossa kuvattu kuitti rajataan ja tunnistetaan iPhonella ja 12 Mpx:n kuva ei kaada sovellusta.
6. **U5 Viimeistely ja lopputesti** (korvaa S6:n lopputestin)
   - Käyttäjän havaitsemat epäkohdat (tarkistuslista: `PROGRESS.md`, U5).
   - Lopputesti: vähintään 10 kuittia koko polku läpi ilman kaatumisia (EV-04).
   - Repositoriosiirron R4: uudelleenasennus iPhonelle.
   - Valmis, kun käyttäjä hyväksyy sovelluksen käyttöön.
