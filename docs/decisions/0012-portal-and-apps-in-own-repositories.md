# 0012 Portaali ja sovellukset omiin repositorioihinsa

- Päivä: 2026-12-22
- Tila: Hyväksytty 2026-12-22
- Vaihe: ennen S6:n lopputestiä
- Vaatimukset: A8, PR-01, PR-02, PR-06, PR-07; korvaa osin päätöksen 0001

## Tilanne

Repositorio `pwa-apps` sisältää portaalin ja kaikki sovellukset yhdessä Vite-koonnissa (päätös 0001). Jokainen uusi sovellus kasvattaisi samaa repositoriota, sen riippuvuuksia, dokumentteja ja sääntöjä. Reseptikirja tehtiin jo omaan repositorioonsa (`Viggum/cookbook`, osoite `/cookbook/`), ja portaali linkittää siihen. Kaikki GitHub Pages -sivut ovat samassa alkuperässä (`viggum.github.io`), joten portaali voi linkittää muiden repositorioiden sovelluksiin ja sovellusten eristys (oma `scope`, avainten etuliitteet) toimii samoin kuin nyt.

## Päätös

`pwa-apps` muutetaan pelkäksi staattiseksi sovellusportaaliksi ilman koontia. Jokainen sovellus asuu omassa repositoriossaan. Kuittilaskuri ja Kuittitesti siirtyvät yhteisen tunnistusytimen kanssa uuteen repositorioon `Viggum/receipt-calculator` koko Git-historioineen. `counter` poistetaan. Kuittitesti ei ole portaalin listalla; se toimii suoralla osoitteella.

Käyttäjän valinnat 22.12.2026: repositorion nimi `receipt-calculator`, siirto ennen S6:n lopputestiä, `counter` poistetaan, portaali staattisena, Kuittitesti mukana mutta ei portaalin listalla. Kuittilaskurin uudelleenasennus iPhonella hyväksytty.

## Vaihtoehdot

| Vaihtoehto | Hyödyt | Haitat |
| --- | --- | --- |
| **Ehdotettu:** portaali oma repo, sovellukset omissaan | Jokaisella sovelluksella omat riippuvuudet, julkaisu, dokumentit ja säännöt; portaali ei kasva | Osoitteet vaihtuvat, kuittilaskuri asennetaan uudelleen; pieni yhteinen koodi (`shared/pwa`, `base.css`) kopioituu sovelluksiin |
| Nykyinen monisivukoonti | Ei siirtotyötä | Repositorio kasvaa jokaisesta sovelluksesta; kaikkien sovellusten säännöt samassa paikassa |
| Portaali käyttäjäsivustoksi (`Viggum.github.io`, osoite `/`) | Lyhyempi portaalin osoite | Käyttäjä halusi `pwa-apps`-nimen portaalille; ei tarvetta |
| Kuittilaskuri repositorion juureen (`/receipt-calculator/`) ja Kuittitesti alihakemistoon | Ei toistuvaa nimeä osoitteessa | Laskurin service worker kattaisi Kuittitestin polun, eristys (PR-03) heikkenee |
| Kuittitesti omaan repositorioonsa | Täysi erillisyys | Yhteinen tunnistuskoodi pitäisi kopioida tai paketoida |

## Uusi rakenne

| Repositorio | Sisältö | Julkaisu | Osoite |
| --- | --- | --- | --- |
| `Viggum/pwa-apps` | `index.html`, `portal/portal.css` (+ `base.css` kopiona), README, CLAUDE.md | Pages "Deploy from a branch" (`main`, juuri), `.nojekyll` | `/pwa-apps/` |
| `Viggum/receipt-calculator` | Kuittilaskuri, Kuittitesti, `shared/`, `tools/`, dokumentit, `.claude/agents` | Pages "GitHub Actions" (nykyinen työnkulku) | `/receipt-calculator/receipt-calculator/`, `/receipt-calculator/receipt-lab/` |
| `Viggum/cookbook` | Ennallaan | Ennallaan | `/cookbook/` |

Paikallisesti: `c:\Github\pwa-apps` (portaali) ja `c:\Github\receipt-calculator` (kuittiprojekti, myös paikalliset `testdata/` ja `models/`).

## Siirtovaiheet

Jokainen vaihe päättyy hyväksymiskriteereihin; seuraavaan siirrytään käyttäjän luvalla.

**R1 Kuittirepositorio paikallisesti** (ei verkkotoimia)

1. `git clone` nykyisestä paikallisesta repositoriosta kansioon `c:\Github\receipt-calculator` (historia säilyy).
2. Poistetaan portaali (`index.html`, `portal/`) ja `counter` (`counter/`, `public/counter/`).
3. `base: '/receipt-calculator/'`, manifestien `id`:t `/receipt-calculator/<sovellus>/`, PWA-testien polut, `package.json`-nimi. Service workerit käyttävät suhteellisia polkuja eivätkä muutu; versio nostetaan.
4. Dokumentit: REQUIREMENTS A8, PR-01, PR-02, PR-06 ja muutoshistoria (käyttäjän lupa tähän päätökseen); DEVELOPMENT, README, CLAUDE.md, PROGRESS. Vanhat päätökset jäävät historiaksi; 0001 merkitään osin korvatuksi.
5. Siirretään `testdata/` ja `models/` uuteen kansioon.

Valmis, kun: testit, tyyppitarkistus ja koonti läpi; `npm run preview` osoitteessa `/receipt-calculator/` avaa molemmat sovellukset, service worker rekisteröityy oikealla scopella, koonnissa ainoa `/pwa-apps/`-viittaus on sovellusten portaalilinkki; `git status` ei näytä `testdata/`- eikä `models/`-sisältöä.

**R2 Kuittirepositorio GitHubiin** (käyttäjän lupa: repositorion luonti ja push)

1. Luodaan julkinen `Viggum/receipt-calculator`, `origin` osoittamaan siihen, push.
2. Käyttäjä asettaa: Pages-lähde "GitHub Actions", Dependabot alerts.

Valmis, kun: Actions-julkaisu onnistuu ja `https://viggum.github.io/receipt-calculator/receipt-calculator/` sekä `…/receipt-lab/` avautuvat tietokoneen selaimessa.

**R3 Portaali staattiseksi** (käyttäjän lupa: commit ja push `pwa-apps`-repositorioon)

1. `pwa-apps`:sta poistetaan kaikki paitsi portaali, README, CLAUDE.md, `.gitignore`, `.gitattributes`. Poistetaan työnkulku, `package.json`, lukkotiedosto ja Vite-asetukset.
2. `portal.css` ei voi tuoda `../shared/ui/base.css`:ää; tarvittavat tyylit kopioidaan portaaliin.
3. Listalla Kuittilaskuri (`../receipt-calculator/receipt-calculator/`) ja Reseptikirja. Kuvakepolut absoluuttisina.
4. Lisätään `.nojekyll`. Käyttäjä vaihtaa Pages-lähteeksi "Deploy from a branch" (`main`, `/`).

Valmis, kun: `https://viggum.github.io/pwa-apps/` näyttää kaksi sovellusta, linkit ja kuvakkeet toimivat, CSP sama kuin nyt.

**R4 iPhone**

1. Vanha Kuittilaskuri poistetaan kotinäytöltä, uusi asennetaan uudesta osoitteesta.
2. S6:n lopputesti (EV-04) tehdään uudessa osoitteessa.

## Seuraukset

- Kotinäytön Kuittilaskuri asennetaan uudelleen. iOS:n kotinäyttösovelluksilla on omat tietonsa, joten keskeneräinen laskelma ja ladatut mallit eivät siirry; mallit ladataan uudelleen ensimmäisellä luvulla.
- Vanhat osoitteet `/pwa-apps/receipt-calculator/`, `/pwa-apps/receipt-lab/` ja `/pwa-apps/counter/` palauttavat 404. Uudelleenohjauksia ei tehdä.
- Välimuistien ja tallennusavainten nimet (`receipt-calculator-shell-…`, `receipt-calculator:…`) ovat samat kuin ennen ja samassa alkuperässä. Tällä on merkitystä vain jaetussa tallennustilassa (Safarin välilehti, tietokoneen selain); kotinäytön sovelluksella on oma tilansa. Siellä uuden version service worker poistaa vanhan sovelluksen kuoren välimuistit kuten omat vanhat versionsa, ja päinvastoin: vanha versio poistaa uuden kuoren, jos se asennetaan ensimmäistä kertaa R2:n ja R3:n välissä. Kuori täyttyy verkosta uudelleen, joten molemmat ovat harmittomia. Mallivälimuistin versio nostetaan (`…-models-pp-ocrv5-mobile-3`), koska välimuistin avaimet ovat osoitteita; uusi lataus poistaa vanhan polun mallit (noin 13 Mt).
- Uusi sovellus = uusi repositorio ja yksi rivi portaalin listaan. `docs/DEVELOPMENT.md`:n ohje "Uuden sovelluksen lisääminen" siirtyy kuittirepositorioon vanhentuneena ja korvataan viittauksella; uuden sovelluksen pohjaa ei tehdä nyt.
- Portaalilla ei ole testejä eikä koontia; tarkistus on käsin (linkit, kuvakkeet, CSP).
