# Monitorimikseri

Puhelinsovellus, jolla bändin jäsen säätää omaa monitorimiksiään **Soundcraft Ui24R** -digimikseristä
kesken keikan. Sovellus puhuu suoraan mikserin kanssa WebSocketilla. Palvelinta ei ole, eikä
internetyhteyttä tarvita. Sovellus toimii Androidilla ja iOS:llä.

Tehty Expolla (SDK 58, TypeScript, expo-router). Mikseriä ohjataan
[`soundcraft-ui-connection`](https://fmalcher.github.io/soundcraft-ui)-kirjastolla.

## Ominaisuudet

- Yhdistää mikseriin käynnistyessään. Oletusosoite on `10.10.1.1` eli Ui24R:n oma WLAN.
  Osoitetta voi vaihtaa asetuksista, ja se tallentuu laitteelle.
- Yhteyden tila näkyy pallona yläkulmassa: vihreä = yhdistetty, keltainen = yhdistetään,
  punainen = ei yhteyttä. Katkennut yhteys palautuu automaattisesti, ja uudelleenyhdistämisen voi
  keskeyttää.
- Oma monitori (aux) valitaan kerran. Stereolinkitetyt auxit näkyvät yhtenä rivinä.
- Kanavalistassa ovat "Koko monitori" ja mikserissä nimetyt tulokanavat sekä niiden tasot dB:nä.
  Stereoparit näkyvät yhtenä nappina.
- Säätönäkymässä ▲ ja ▼ muuttavat tasoa 2 dB, ja puhelin värähtää kevyesti. Näytetty taso tulee
  aina mikserin takaisin lähettämästä arvosta.
- Lavakäyttöön: tumma teema, isot napit, näyttö pysyy päällä ja on lukittu pystysuuntaan.
  Käyttöliittymä on suomeksi.

Sovellus on tarkoitettu hienosäätöön. Lähtötasot asetetaan mikserin omalla käyttöliittymällä.

## Aloitus

```bash
npm install
npx expo start
```

### Kehitys ilman mikseriä

`tools/mock-mixer/` sisältää valemikserin, joka jäljittelee Ui24R:n protokollaa. Alkutila luetaan
tiedostosta `ui24r-bandi-snapshot.json`.

```bash
cd tools/mock-mixer
npm install
node mock-mixer.js        # portti 8080
```

Kirjoita sovelluksen asetuksiin mikserin osoitteeksi:

| Testausympäristö | Osoite |
| --- | --- |
| Puhelin samassa WLANissa | tietokoneen IP, esim. `192.168.1.20:8080` |
| Android-emulaattori | `10.0.2.2:8080` |
| iOS-simulaattori | `localhost:8080` |

Lisätietoja: [tools/mock-mixer/README.md](tools/mock-mixer/README.md).

### Oikea mikseri ja buildit

Expo Go riittää käyttöliittymän kehitykseen valemikseriä vasten. Oikeaan mikseriin yhdistäminen
vaatii development buildin, koska natiiviasetukset tulevat voimaan vasta siinä. Asetukset ovat
salaamaton `ws://`-liikenne Androidilla sekä lähiverkkolupa iOS:llä.

```bash
npx eas-cli@latest build --profile development --platform android   # tai ios
```

## Tarkistukset

```bash
npx tsc --noEmit
npx expo lint
```

## Rakenne

```text
src/app/            näkymät (expo-router)
src/mixer/          yhteys mikseriin ja tilan käsittely
src/storage/        asetukset laitteelle (AsyncStorage)
src/ui/             teema ja yhteiset komponentit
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
