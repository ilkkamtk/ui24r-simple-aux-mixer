# Monitorimikseri

Puhelimen selaimessa toimiva sovellus (PWA), jolla bändin jäsen säätää omaa monitorimiksiään
**Soundcraft Ui24R** -digimikseristä kesken keikan. Sovellus puhuu suoraan mikserin kanssa
WebSocketilla. Taustapalvelinta ei ole. Kun sovellus on asennettu kotinäytölle, se toimii mikserin
WLANissa ilman internetiä.

Sovellus on osoitteessa **<https://ilkkamtk.github.io/ui24r-simple-aux-mixer/>**.

> **GitHub Pages -versio toimii toistaiseksi vain Androidilla (Chrome).** iOS ei salli yhteyttä
> mikseriin: kaikki iPhonen selaimet, myös iPhonen Chrome, käyttävät Safarin selainmoottoria, joka
> estää HTTPS-sivulta salaamattoman `ws://`-yhteyden. iPhonella sovellusta voi käyttää läppärin
> kautta, ks. [iPhone-käyttö läppärin kautta](#iphone-käyttö-läppärin-kautta).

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

## iPhone-käyttö läppärin kautta

iPhone saa yhteyden mikseriin, kun sovellus ladataan tavallisella `http://`-osoitteella mikserin
verkosta. Läppäri jakaa saman sovelluksen Viten esikatselupalvelimella. Erillistä
välityspalvelinta ei tarvita, koska sovellus puhuu edelleen suoraan mikserin kanssa.

**Kerran etukäteen, kun netti on käytössä:** läppärille tarvitaan Node.js ja tämä repo.

```bash
npm install
npm run build
```

`npm run build` pitää ajaa uudelleen aina, kun sovellusta päivitetään (esim. `git pull`).

**Keikalla:**

1. Yhdistä läppäri mikserin WLANiin.
2. Käynnistä palvelin repon kansiossa:

   ```bash
   npm run preview -- --host --port 8080
   ```

   Palvelin tulostaa `Network`-rivillä osoitteen, esim.
   `http://10.10.1.50:8080/ui24r-simple-aux-mixer/`. Jos rivejä on useita, valitse se, joka on
   mikserin verkossa (Ui24R:n omassa WLANissa `10.10.1.x`). Jos macOS kysyy, sallitaanko saapuvat
   yhteydet, salli ne.

   Valmiin viestin kavereille (esim. WhatsAppiin) saa toisessa terminaalissa komennolla
   `npm run osoitteet` (ks. [Osoitteet kavereille](#osoitteet-kavereille)).
3. Yhdistä iPhone mikserin WLANiin ja avaa tulostettu osoite Safarissa. Sovelluksen voi lisätä
   kotinäytölle ("Jaa" → "Lisää Koti-valikkoon").
4. Mikserin osoite on sovelluksessa oletuksena `10.10.1.1`, eikä sitä tarvitse muuttaa.

Huomioitavaa:

- Palvelimen pitää olla käynnissä silloin, kun sovellus avataan. HTTP:llä sovellus ei tallennu
  puhelimeen, vaikka se on lisätty kotinäytölle, vaan se haetaan läppäriltä jokaisella avauksella.
  Avattu sovellus toimii ilman palvelinta, koska yhteys mikseriin kulkee suoraan puhelimesta. Jos
  iOS sulkee taustalla olleen sovelluksen, sen uudelleenavaus tarvitsee taas palvelimen.
- Läppärin IP-osoite voi vaihtua kerrasta toiseen. Tarkista osoite palvelimen tulosteesta.
- Vite käynnistää vain yhden preview-palvelimen projektia kohden. Jos toinen on jo käynnissä, sulje se
  ensin.
- `npm run dev` ei sovellu keikalle: se on kehitystila, ja lähdetiedoston muutos voi ladata kaikkien
  sivut uudelleen kesken soiton.
- HTTP:llä selain ei salli näytön pitämistä päällä eikä offline-välimuistia. Aseta iPhonen
  automaattinen lukitus pois päältä keikan ajaksi. iPhone ei myöskään tue värinää.
- Android-puhelimet voivat käyttää samaa osoitetta tai GitHub Pages -versiota.
- Tapa on kokeiltu iPhonella. Oikealla mikserillä sitä ei ole vielä kokeiltu.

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
node mock-mixer.js        # portti 3000
```

Kirjoita sovelluksen asetuksiin mikserin osoitteeksi:

| Testausympäristö | Sovelluksen osoite | Mikserin osoite sovelluksessa |
| --- | --- | --- |
| Selain samalla koneella | `http://localhost:5173/ui24r-simple-aux-mixer/` | `localhost:3000` |
| Puhelin samassa WLANissa (`npm run dev -- --host`) | `http://<koneen IP>:5173/ui24r-simple-aux-mixer/` | `<koneen IP>:3000` |
| Julkaistu versio puhelimessa | GitHub Pages (HTTPS) | `<koneen IP>:3000` |

Service worker ja Wake Lock toimivat vain HTTPS:llä tai localhostissa. Testaa ne julkaistulla
versiolla tai komennoilla `npm run build && npm run preview`.

### Osoitteet kavereille

```bash
npm run osoitteet          # tai ./scripts/osoitteet.mjs
```

Tulostaa koneen jokaiselle verkkoliitännälle valmiin viestin, jonka voi kopioida esim. WhatsAppiin.
Mikserin verkossa oleva liitäntä on listan ensimmäisenä.

```text
--- en0 (mikserin verkko) ---
Monitorimikseri
Sovellus: http://10.10.1.50:8080/ui24r-simple-aux-mixer/
Oikealla mikserillä osoite on 10.10.1.1, eikä sitä tarvitse muuttaa.

Sovellus QR-koodina:
(QR-koodi)
Mikserin osoite (valemikseri): 10.10.1.50:3000
```

`Sovellus` on preview-palvelimen osoite (portti 8080) ja `Mikserin osoite` valemikserin osoite
(portti 3000). Valemikserin osoite tulostetaan viimeisenä ja vain, jos valemikseri on käynnissä
samalla koneella. Portit voi vaihtaa: `FE_PORT=8081 BE_PORT=4000 npm run osoitteet`.

Viestin alla on sovelluksen osoite QR-koodina, jonka kaverit voivat skannata puhelimen kameralla
suoraan läppärin ruudulta. Koodi piirretään vaaleina lohkoina tummalle taustalle. Jos pääte on
vaalea eikä koodi skannaudu, käännä värit: `QR_INVERT=1 npm run osoitteet`.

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
scripts/            apuskriptit (osoitteet kavereille)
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
