# Kuittilaskuri

Kuittilaskuri on PWA-sovellus iPhonen kotinäytölle, ja se julkaistaan GitHub Pagesissa: **<https://viggum.github.io/receipt-calculator/receipt-calculator/>**. Muut sovellukset löytyvät [sovellusportaalista](https://viggum.github.io/pwa-apps/).

Sovelluksessa ei ole palvelinta eikä maksullisia palveluita. Kaikki tapahtuu puhelimessa.

## Mitä se tekee

Kuittilaskuri jakaa yhden kuitin ostokset kahden tai useamman henkilön kesken ja näyttää jokaisen osuuden.

- **Kuitti luetaan puhelimessa.** Valokuva tai kuvakaappaus tunnistetaan laitteella ([PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) ja [ONNX Runtime Web](https://onnxruntime.ai/)), ja sähköisen kuitin PDF:stä luetaan sen tekstikerros ([pdf.js](https://mozilla.github.io/pdf.js/)). Kuvaa tai PDF:ää ei lähetetä minnekään eikä tallenneta.
- **Tunnistus on luonnos, jonka käyttäjä tarkistaa.** Epävarmat rivit merkitään. Rivien summaa verrataan kuitin loppusummaan, ja mahdollinen erotus näytetään. Hintoja ei koskaan muuteta automaattisesti täsmäämään. Kuitin voi avata rivien alle vertailtavaksi.
- **Jako henkilöille.** Laskelmaan lisätään henkilöt nimillä. Henkilöä napauttamalla valitaan hänen tuotteensa, ja usealle valittu tuote jaetaan heidän kesken tasan. Jokaisen osuus näkyy alareunan yhteenvedossa, samoin tuotteet, joita ei ole vielä jaettu. Nimet ovat vain laskelmassa.
- **Laskenta on tarkka.** Rahat käsitellään kokonaislukusentteinä, jako lasketaan tarkkoina murtolukuina, ja tulos pyöristetään vain kerran lopussa. Alennukset ja pantit jaetaan sääntöjen mukaan ([vaatimukset, A5](docs/REQUIREMENTS.md)).

### Käyttöönotto

1. Avaa iPhonen Safarissa <https://viggum.github.io/receipt-calculator/receipt-calculator/> ja valitse Jaa → **Lisää Koti-valikkoon**.
2. Avaa sovellus kotinäytöltä ja valitse **Kuvaa tai valitse kuitti**. Ensimmäinen kuvan luku lataa tunnistusmallit (noin 13 Mt) laitteelle. Lataus tehdään vain kerran.
3. Tarkista oranssilla merkityt rivit: rivin napautus avaa sen tiedot ja Kenelle-valinnat.
4. Lisää henkilöt alapalkin **+**-painikkeesta ja napauta kunkin tuotteet. Laskelma alkaa henkilöllä "Minä"; listan ensimmäinen maksaa pyöristyksestä jäävät sentit.

Laskelma säilyy laitteella 24 tuntia, ja uusi kuitti korvaa sen. Oikean yläkulman ⋯-valikosta voi jakaa kaikki tuotteet kaikille tasan, tyhjentää jaon, näyttää kuitin tai tyhjentää laskelman. Poistot ja pikatoiminnot voi perua Kumoa-painikkeella.

## Kuittitesti

[Kuittitesti](https://viggum.github.io/receipt-calculator/receipt-lab/) on samassa repositoriossa oleva kehitystyökalu, jolla kuitintunnistusta mitataan iPhonella. Se käyttää samaa tunnistuskoodia kuin Kuittilaskuri, asennetaan erikseen, eikä sitä listata portaalissa.

Kummallakin sovelluksella on oma manifest, service worker, välimuisti ja tallennustila, joten yhden sovelluksen päivitys tai tiedot eivät vaikuta toiseen.

## Tekniikka

TypeScript, [Vite](https://vite.dev/) ja [Vitest](https://vitest.dev/). Käyttöliittymäkehystä ei käytetä. Tunnistus ajetaan Web Workerissa. Tunnistus- ja laskentaydin (`shared/receipt-core/`) on yhteinen selaimelle ja Node.js:lle, joten samaa koodia voidaan mitata tietokoneella oikeita kuitteja vasten. Push `main`-haaraan testaa, kokoaa ja julkaisee sivuston GitHub Actionsilla.

## Kehitys

```sh
npm ci
npm run dev    # http://localhost:5173/receipt-calculator/receipt-calculator/
npm test
```

Rakenne, komennot, testaus tietokoneella ja iPhonella sekä julkaisu: **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**.

## Dokumentaatio

| Dokumentti | Sisältö |
| --- | --- |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | Vaatimukset ja laskentasäännöt |
| [docs/APP_IMPLEMENTATION_PLAN.md](docs/APP_IMPLEMENTATION_PLAN.md) | Kuittilaskurin toteutussuunnitelma |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Tunnistusprototyypin suunnitelma ja mittaukset |
| [docs/decisions/](docs/decisions/) | Tekniset päätökset perusteluineen |
| [PROGRESS.md](PROGRESS.md) | Tilanne ja muutosloki |
