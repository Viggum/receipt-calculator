# 0014 Rajaus ja perspektiivin oikaisu

- Päivä: 2026-12-23
- Tila: Hyväksytty 2026-12-27 (U4:n mukana)
- Vaihe: U4
- Vaatimukset: VR-02, VR-03, EV-04, TS-03

## Tilanne

U4:ssä kuva rajataan ennen tunnistusta: neljä vedettävää kulmaa ja 90° kääntö (päätös 0013, C4). Hyväksymisehto: vinossa kuvattu kuitti rajataan ja tunnistetaan iPhonella, eikä 12 Mpx:n kuva kaada sovellusta. Ratkaistavaksi jäi, missä oikaisu tehdään, miten kulmat välitetään ja miten muisti pysyy kurissa.

## Päätös

Oikaisu on puhdas funktio ytimessä (`shared/receipt-core/preprocess/perspective.ts`), ja se ajetaan tunnistuksen työsäikeessä kuvan purun jälkeen. Kulmat kulkevat pyynnön mukana osuuksina (0–1) pystyyn käännetystä kuvasta, korjatun kuvan järjestyksessä (vasen ylä, oikea ylä, oikea ala, vasen ala). Järjestys sisältää käännön, joten erillistä kääntöä ei tarvita. Oikaisu tehdään suoraan tunnistuksen kokoon (sama `fitSize` kuin esikäsittelyssä).

## Vaihtoehdot

| Vaihtoehto | Hyödyt | Haitat |
| --- | --- | --- |
| **Työsäikeessä, suoraan tunnistuskokoon (valittu)** | Pääsäie ei pidä täysikokoista kuvaa muistissa; ei ylimääräistä 48 Mt:n kopiota; sama ydinkoodi Nodessa ja selaimessa | Rajaus ei näy esikatselussa oikaistuna |
| Pääsäikeessä kankaalla ennen työsäiettä | Oikaistu kuva voitaisiin näyttää | Canvas 2D ei osaa perspektiiviä; WebGL lisäisi koodia; täysikokoinen kuva kahdesti muistissa |
| Oikaisu täyteen kokoon, sitten nykyinen pienennys | Pienennys täsmälleen kuten ennen | 12 Mpx:n kuvasta toinen 48 Mt:n kopio työsäikeeseen |

## Perusteet

- **Kulmien muoto:** osuudet eivät riipu esikatselun tarkkuudesta. Esikatselu ja työsäie purkavat kuvan samalla `createImageBitmap`-kutsulla, joka kääntää kuvan EXIF-suunnan mukaan. Jos työsäie joutuu kääntämään kuvan itse (varmistus, `decode.ts`), kääntö tehdään ennen rajausta.
- **Laatu:** bilineaarinen näytteistys ja pienennettäessä enintään 4 × 4 näytettä pikseliä kohden, jolloin ohuet viivat keskiarvoistuvat kuten `resizeArea`-pienennyksessä (testi vertaa siihen). Koko kuva ilman kääntöä ohittaa oikaisun, joten pelkkä Tunnista antaa täsmälleen saman tuloksen kuin ennen U4:ää.
- **Tekniset rajat** (eivät käyttäjän valintoja): rajaus kattaa vähintään 0,05 % kuvasta, jokainen sivu on vähintään 2 % kuvan sivusta ja jokainen kulma kääntyy vähintään 3°. Ilman näitä ominaisuustesti löysi lähes yhteen osuvat kulmat, joilla kuvaus ei ole määritelty. Työsäie hylkää muut kulmat.
- **Muisti:** esikatselu on enintään 2048 px (U5:stä alkaen enintään 6 Mpx eli noin 24 Mt, jotta zoomattu pitkä kuitti pysyy terävänä; piirtokangas on näkymän kokoinen kaikilla zoomeilla), ja täysikokoinen bitmap suljetaan heti piirron jälkeen. Kankaat nollataan, kun näkymästä poistutaan ennen tunnistusta. Työsäie purkaa ja esikäsittelee kuvan omassa funktiossaan, joten täysikokoiset pikselit voidaan vapauttaa ennen mallien käynnistystä.
- **Mittaus tietokoneella** (**T**, 23.12.2026): kehitysjoukon valokuva sijoitettiin vinoon ja kyljelleen 4032 × 3024 -kuvaan. Ilman rajausta löytyi 0/8 riviä, rajattuna 8/8 (sama kuin alkuperäisestä kuvasta). Toisessa ja kolmannessa kuitissa tulos oli sama kuin alkuperäisestä. Oikaisu kesti 0,54 s; iPhonella aika näkyy lokissa vaiheessa "Käsitellään kuvaa".

## Seuraukset

- Tunnistuspyynnössä on valinnainen `crop`. Kuittitesti ei käytä sitä, joten sen toiminta ei muutu.
- `recognizeRaster` korvattiin funktioilla `prepareInput` ja `recognizePrepared`.
- iPhonella tarkistetaan U4:n lopuksi aika ja muisti 12 Mpx:n kuvalla.
- Rajoitus: esikatselu luottaa siihen, että `createImageBitmap` kääntää kuvan EXIF-suunnan mukaan (iOS:n selain tekee niin, päätös 0008). Jos selain ei kääntäisi, työsäikeen varmistus kääntäisi kuvan mutta esikatselu ei, ja kulmat osuisivat väärään kohtaan. Käytännön riski on pieni, joten varmistusta ei toisteta esikatselussa.
- Rajoitus: esikatselu purkaa kuvan pääsäikeessä täysikokoisena hetkeksi (12 Mpx noin 48 Mt) ennen pienennystä. Hyvin suuri kuva, esimerkiksi yli 16 Mpx:n panoraama, voi siksi epäonnistua jo esikatselussa. Silloin näytetään "Kuvaa ei voitu avata".
