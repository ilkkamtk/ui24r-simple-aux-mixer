# Monitorimikseri

Puhelimen selaimessa toimiva sovellus (PWA), jolla bändin jäsen säätää omaa monitorimiksiään
**Soundcraft Ui24R** -digimikseristä kesken keikan. Sovellus puhuu suoraan mikserin kanssa
WebSocketilla. Taustapalvelinta ei ole. Kun sovellus on asennettu kotinäytölle, se toimii mikserin
WLANissa ilman internetiä.

Sovellus on osoitteessa **<https://ilkkamtk.github.io/ui24r-simple-aux-mixer/>**.

> **Toistaiseksi sovellus toimii vain Androidilla (Chrome).** iOS ei salli yhteyttä mikseriin:
> kaikki iPhonen selaimet, myös iPhonen Chrome, käyttävät Safarin selainmoottoria, joka estää
> HTTPS-sivulta salaamattoman `ws://`-yhteyden. Sovellus aukeaa iPhonella, mutta ei saa yhteyttä.

Tehty Vitellä, Reactilla ja TypeScriptillä. Mikseriä ohjataan
[`soundcraft-ui-connection`](https://fmalcher.github.io/soundcraft-ui)-kirjastolla.

## Käyttöönotto puhelimessa

1. **Kotona, kun netti on käytössä:** avaa sovelluksen osoite Chromessa ja valitse valikosta
   "Asenna sovellus" tai "Lisää aloitusnäyttöön".
2. **Keikalla:** yhdistä puhelin mikserin WLANiin ja avaa sovellus kotinäytöltä. Kun Chrome kysyy
   lupaa lähiverkon käyttöön, salli se.
3. **Ensimmäisellä kerralla:** valitse oma monitorisi listasta. Valinta tallentuu puhelimeen.

Sovellus päivittyy automaattisesti, kun puhelimessa on taas nettiyhteys. Uusi versio näkyy
seuraavalla avauskerralla.

## Ominaisuudet

- Yhdistää mikseriin käynnistyessään. Oletusosoite on `10.10.1.1` eli Ui24R:n oma WLAN.
  Osoitetta voi vaihtaa asetuksista, ja se tallentuu laitteelle. Osoitteen pitää olla IP-osoite.
  Osoitekentän näppäimistössä on piste ja kaksoispiste portin erottimeksi. Pilkut muutetaan
  pisteiksi.
- Yhteyden tila näkyy pallona yläkulmassa: vihreä = yhdistetty, keltainen = yhdistetään,
  punainen = ei yhteyttä. Katkennut yhteys palautuu automaattisesti. Kun yhteyttä ei ole,
  yhdistämisen voi keskeyttää ja käynnistää uudelleen. Kun yhteys on auki, keskeytys ei ole käytössä.
- Oma monitori (aux) valitaan kerran. Stereolinkitetyt auxit näkyvät yhtenä rivinä.
- Kanavalistassa ovat "Koko monitori" ja mikserissä nimetyt tulokanavat sekä niiden tasot dB:nä ja
  pienenä tasopalkkina.
  Stereoparit näkyvät yhtenä nappina.
- Säätönäkymässä on nosto- ja laskurivi, kummassakin kolme nappia: 1 dB (▲), 3 dB (▲▲) ja 6 dB (▲▲▲).
  Rivien välissä oleva laatikkopalkki näyttää tason. Se on vihreä 0 dB:iin asti ja muuttuu siitä
  kohti punaista niin, että +10 dB:ssä se on kokonaan punainen.
  Puhelin värähtää kevyesti (jos selain tukee).
  Näytetty taso tulee aina mikserin takaisin lähettämästä arvosta. Selaimen takaisin-ele palaa
  kanavalistaan.
- Lavakäyttöön: tumma teema, isot napit, näyttö pysyy päällä (jos selain tukee), pystysuunta, eikä
  tuplanapautus zoomaa. Käyttöliittymä on suomeksi.

Sovellus on tarkoitettu hienosäätöön. Lähtötasot asetetaan mikserin omalla käyttöliittymällä.

## Kehitys

```bash
npm install
npm run dev          # http://localhost:5173/ui24r-simple-aux-mixer/
```

### Kehitys ilman mikseriä

`tools/mock-mixer/` sisältää valemikserin, joka jäljittelee Ui24R:n protokollaa. Alkutila luetaan
tiedostosta `tools/mock-mixer/ui24r-bandi-snapshot.json`.

```bash
cd tools/mock-mixer
npm install
node mock-mixer.js        # portti 8080
```

Kirjoita sovelluksen asetuksiin mikserin osoitteeksi:

| Testausympäristö | Sovelluksen osoite | Mikserin osoite sovelluksessa |
| --- | --- | --- |
| Selain samalla koneella | `http://localhost:5173/ui24r-simple-aux-mixer/` | `localhost:8080` |
| Puhelin samassa WLANissa (`npm run dev -- --host`) | `http://<koneen IP>:5173/ui24r-simple-aux-mixer/` | `<koneen IP>:8080` |
| Julkaistu versio puhelimessa | GitHub Pages (HTTPS) | `<koneen IP>:8080` |

Service worker ja Wake Lock toimivat vain HTTPS:llä tai localhostissa. Testaa ne julkaistulla
versiolla tai komennoilla `npm run build && npm run preview`.

Lisätietoja: [tools/mock-mixer/README.md](tools/mock-mixer/README.md).

### Tarkistukset

```bash
npm run lint
npm run build        # sisältää tyyppitarkistuksen
```

## Julkaisu

GitHub Actions ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) kääntää sovelluksen
ja julkaisee sen GitHub Pagesiin jokaisen `main`-haaraan tehdyn pushin jälkeen.

Kertaluonteinen asetus GitHubissa: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Jos repon nimi muuttuu, päivitä `base` tiedostossa [vite.config.ts](vite.config.ts).

## Rakenne

```text
src/views/          näkymät: kanavalista, säätö, monitorin valinta, asetukset
src/mixer/          yhteys mikseriin ja tilan käsittely
src/storage/        asetukset laitteelle (localStorage)
src/platform/       Wake Lock ja värinä
src/ui/             yhteiset komponentit
public/             kuvakkeet
tools/mock-mixer/   valemikseri kehitykseen
docs/               vaatimusmäärittely ja käyttäjätarinat
```

## Dokumentaatio

- [docs/Ui24R-monitorisovellus.md](docs/Ui24R-monitorisovellus.md): vaatimusmäärittely ja
  käyttäjätarinat.
- [CLAUDE.md](CLAUDE.md): tekniset päätökset ja sudenkuopat. Lue ennen muutoksia.

## Tekijä ja lisenssi

Tekijä: Ilkka Kylmäniemi

MIT-lisenssi, ks. [LICENSE](LICENSE).
