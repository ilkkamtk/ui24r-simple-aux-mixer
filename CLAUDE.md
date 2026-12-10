@AGENTS.md

# Monitorimikseri

Expo-sovellus (SDK 58, TypeScript, expo-router), jolla bändin jäsen säätää omaa monitorimiksiään
Soundcraft Ui24R -mikseristä. Sovellus puhuu **suoraan mikserille WebSocketilla**
(`soundcraft-ui-connection`). Palvelinta ei ole, eikä internetyhteyttä tarvita. Alustat: Android ja iOS.

Alkuperäinen vaatimusmäärittely ja käyttäjätarinat: [docs/Ui24R-monitorisovellus.md](docs/Ui24R-monitorisovellus.md).

## Rakenne

| Polku | Sisältö |
| --- | --- |
| `src/app/index.tsx` | Kanavalista ("Koko monitori" + nimetyt tulokanavat). Ohjaa auxin valintaan, jos auxia ei ole valittu. |
| `src/app/kanava/[id].tsx` | Säätönäkymä, ▲/▼ 2 dB. `id` = 1-pohjainen kanava tai `koko` (= auxin kokonaistaso). |
| `src/app/valitse-aux.tsx` | Monitorin (auxin) valinta. |
| `src/app/asetukset.tsx` | Mikserin osoite (`osoite[:portti]`), monitorin vaihto, yhdistämisen keskeytys. |
| `src/mixer/mixer-controller.ts` | Yhteys ja mikseriltä saapuva tila. Ei riipu React Nativesta. |
| `src/mixer/selectors.ts` | Puhtaat funktiot: auxit, kanavat, stereoparit, dB-muotoilu. |
| `src/mixer/mixer-context.tsx` | React-konteksti, asetusten lataus, `AppState`-käsittely. |
| `src/storage/settings.ts` | AsyncStorage: osoite ja valittu aux. Oletusosoite `10.10.1.1`. |
| `src/ui/` | Teema (vain tumma) ja yhteiset komponentit. |
| `tools/mock-mixer/` | Valemikseri kehitykseen. Oma `package.json`, ei osa sovellusta. |
| `ui24r-bandi-snapshot.json` | Valemikserin alkutila (Ui24R Offline File -muoto). |

## Kehitys ilman mikseriä

```bash
cd tools/mock-mixer && npm install && node mock-mixer.js   # portti 8080
npx expo start                                             # toisessa terminaalissa
```

Kirjoita sovelluksen asetuksiin osoite: iOS-simulaattorissa `localhost:8080`, Android-emulaattorissa
`10.0.2.2:8080` ja puhelimella tietokoneen IP ja portti. Valemikseri ei tallenna tilaa, joten
uudelleenkäynnistys palauttaa snapshotin alkutilan.

Testaa valemikserillä ainakin:
- yhteyden katkeaminen ja palautuminen (pysäytä ja käynnistä uudelleen),
- kaksi laitetta yhtä aikaa,
- stereoparit (GTR, Hammond ja KB muuttuvat yhdellä painalluksella).

Expo Go riittää käyttöliittymän kehitykseen. Androidin `usesCleartextTraffic` ja iOS:n lähiverkkolupa
tulevat voimaan vasta development buildissa (`npx eas-cli@latest build --profile development`).
Oikeaan mikseriin yhdistäminen vaatii siis buildin.

Ennen kuin työ on valmis: `npx tsc --noEmit` ja `npx expo lint`.

## Päätökset ja sudenkuopat (muisti)

Nämä eivät selviä koodista suoraan. Lue ennen muutoksia.

1. **Näytetty tila kootaan vain saapuvista viesteistä** (`ui.conn.inbound$`). Kirjaston
   `store.state$` päivittyy myös lähtevistä komennoista, joten sitä käyttämällä näytetty taso ei olisi
   mikserin vahvistama. Vaatimus: taso näytetään aina mikserin takaisin lähettämästä arvosta.
2. **Jokaiselle yhteysjaksolle luodaan uusi `SoundcraftUI`-instanssi.** Keskeytys purkaa instanssin.
3. **Kirjaston virheen kierto:** jos `disconnect()` kutsutaan kesken yhteysyrityksen, kirjasto yrittää
   silti uudelleen. Siksi `teardown()` purkaa myös yksityisen kentän `conn.socketSubscription`.
   Tarkista tämä aina, kun `soundcraft-ui-connection` päivitetään.
4. **rxjs:ää ei asenneta.** Kirjasto sisältää sen omassa bundlessaan, ja sen tyypit jäävät ratkaisematta.
   `mixer-controller.ts` kuvaa tarvittavan `subscribe`-rajapinnan paikallisesti.
5. **Uudelleenyhdistys:** kirjasto yrittää itse 2 s välein loputtomasti. Kun sovellus palaa etualalle,
   yhteys muodostetaan uudelleen, jos se ei ole auki tai sovellus oli taustalla yli 5 s.
6. **Numerointi:** julkiset metodit ja reittiparametrit ovat 1-pohjaisia, raa'an tilan avaimet
   0-pohjaisia (`i.1.name` = kanava 2).
7. **Nimettömyys tarkistetaan raa'asta tilasta**, koska `name$` palauttaa oletusnimen ("CH 5").
   Tyhjä merkkijono tarkoittaa nimetöntä.
8. **Stereo:** `stereoIndex` 0 = parin ensimmäinen, 1 = toinen, −1 = ei linkitetty. Kirjasto peilaa
   komennot pareille itse. L/R-pääte poistetaan vain linkitetyiltä pareilta ja vain erillisenä
   päätteenä ("GTR L" → "GTR", "VOCAL" säilyy).
9. **Matrix-väyliksi vaihdetut auxit** (`a.<n>.matrix` = 1) jätetään pois auxien listasta.
10. **▲ tasolta −∞ vie −98 dB:iin** (kirjaston toiminta). Tähän ei tehdä erikoiskäsittelyä, koska
    lähtötasot asetetaan mikserin omalla käyttöliittymällä. Sovellus on vain hienosäätöön.
11. **▲/▼ käyttävät `onPressIn`-tapahtumaa:** yksi kosketus on yksi askel, eikä pitkä painallus toista
    säätöä. Mute-nappia ei ole.

## Periaatteet

- Käyttöliittymän kieli on suomi. Vain tumma teema, vain pystysuunta, isot kosketusalueet
  (`TOUCH_MIN` = 64).
- Pidä sovellus pienenä. Älä lisää ominaisuuksia, joita käyttäjätarinat eivät pyydä.
