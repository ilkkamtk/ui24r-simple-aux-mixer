# Monitorimikseri

PWA (Vite, React, TypeScript), jolla bändin jäsen säätää omaa monitorimiksiään Soundcraft Ui24R
-mikseristä puhelimen selaimella. Sovellus puhuu **suoraan mikserille WebSocketilla**
(`soundcraft-ui-connection`). Taustapalvelinta ei ole. Sovellus julkaistaan staattisena sivuna
GitHub Pagesiin ja toimii asennuksen jälkeen ilman internetiä.

- Ensisijainen kohde: Android ja Chrome.
- **GitHub Pages -versio toimii toistaiseksi vain Androidilla.** iOS ei salli yhteyttä: kaikki iOS:n
  selaimet (myös Chrome) käyttävät WebKitiä, joka estää HTTPS-sivulta `ws://`-yhteyden. iOS:ää varten
  ei tehdä erityisratkaisuja sovelluskoodiin, mutta mitään ei myöskään rikota siellä tarpeettomasti.
- iPhonella sovellusta käytetään läppärin kautta: `npm run preview -- --host --port 8080` jakaa saman
  käännöksen HTTP:llä mikserin verkossa (ks. päätös 20 ja README).

Vaatimusmäärittely ja käyttäjätarinat: [docs/Ui24R-monitorisovellus.md](docs/Ui24R-monitorisovellus.md).

## Rakenne

| Polku | Sisältö |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | Käynnistys, reitityksen alustus, näkymän valinta, Wake Lock. |
| `src/router.ts` | Pieni hash-reititin (`#/`, `#/kanava/<id>`, `#/asetukset`, `#/valitse-monitori`). |
| `src/views/ChannelList.tsx` | Kanavalista ("Koko monitori" + nimetyt tulokanavat), riveillä dB-arvo ja pieni tasopalkki. Ohjaa monitorin valintaan, jos auxia ei ole valittu. |
| `src/views/ChannelControl.tsx` | Säätönäkymä: ▲- ja ▼-rivit, kummassakin napit 1, 3 ja 6 dB (1, 2 ja 3 kolmiota, ei tekstejä), välissä tasopalkki. `id` = 1-pohjainen kanava tai `koko` (= auxin kokonaistaso). |
| `src/views/SelectAux.tsx` | Monitorin (auxin) valinta. |
| `src/views/Settings.tsx` | Mikserin osoite (`IP[:portti]`, URL-näppäimistö, pilkut pisteiksi), monitorin vaihto, yhdistämisen keskeytys (pois käytöstä, kun yhteys on auki), yhteysvihje. |
| `src/mixer/mixer-controller.ts` | Yhteys ja mikseriltä saapuva tila. Ei riipu Reactista eikä DOMista. |
| `src/mixer/selectors.ts` | Puhtaat funktiot: auxit, kanavat, stereoparit, dB-muotoilu. |
| `src/mixer/MixerProvider.tsx`, `mixer-hooks.ts` | React-konteksti, asetusten lataus, `visibilitychange`-käsittely. |
| `src/storage/settings.ts` | `localStorage`: osoite ja valittu aux. Oletusosoite `10.10.1.1`. |
| `src/platform/device.ts` | Wake Lock ja värinä, molemmat tuen tarkistuksen kanssa. |
| `src/ui/`, `src/index.css` | Yhteiset komponentit ja tyylit (vain tumma teema). `LevelBar.tsx` = säätönäkymän tasopalkki. |
| `vite.config.ts` | `base` = `/ui24r-simple-aux-mixer/`, PWA-manifest ja service worker. |
| `public/` | Kuvakkeet (favicon, PWA-kuvakkeet, maskable, apple-touch). |
| `.github/workflows/deploy.yml` | Julkaisu GitHub Pagesiin jokaisen `main`-haaraan tehdyn pushin jälkeen. |
| `tools/mock-mixer/` | Valemikseri kehitykseen. Oma `package.json`, ei osa sovellusta. |
| `scripts/osoitteet.mjs` | `npm run osoitteet`: tulostaa FE-osoitteen (preview, portti 8080) ja BE-osoitteen (valemikseri, portti 3000; viimeisenä ja vain, jos valemikseri vastaa koneen portissa) koneen jokaiselle IPv4-liitännälle viestinä kavereille. Lisäksi sovelluksen osoite QR-koodina (`uqr`, dev-riippuvuus; `QR_INVERT=1` vaalealle päätteelle). Polku luetaan `vite.config.ts`:n `base`-vakiosta. Portit: `FE_PORT`, `BE_PORT`. |
| `tools/mock-mixer/ui24r-bandi-snapshot.json` | Valemikserin alkutila (Ui24R Offline File -muoto). Luetaan vain käynnistyessä: muutokset vaativat valemikserin uudelleenkäynnistyksen. |

## Kehitys

```bash
npm install
cd tools/mock-mixer && npm install && node mock-mixer.js   # portti 3000
npm run dev                                                # toisessa terminaalissa, http://localhost:5173/ui24r-simple-aux-mixer/
```

Kirjoita sovelluksen asetuksiin mikserin osoitteeksi `localhost:3000`. Puhelimella testatessa käynnistä
`npm run dev -- --host` ja kirjoita osoitteeksi `<koneen IP>:3000`. `npm run osoitteet` tulostaa koneen IP-osoitteet
valmiina. Valemikseri ei tallenna tilaa, joten
uudelleenkäynnistys palauttaa snapshotin alkutilan.

Service worker ja Wake Lock toimivat vain HTTPS:llä tai localhostissa. Testaa ne komennolla
`npm run build && npm run preview` tai julkaistulla versiolla.

Testaa valemikserillä ainakin:

- yhteyden katkeaminen ja palautuminen (pysäytä ja käynnistä uudelleen),
- kaksi laitetta yhtä aikaa,
- stereoparit (GTR, Hammond ja KB muuttuvat yhdellä painalluksella),
- julkaistu HTTPS-versio puhelimessa, kun valemikseri on yksityisessä IP-osoitteessa.

Ennen kuin työ on valmis: `npm run lint` ja `npm run build` (sisältää tyyppitarkistuksen `tsc -b`).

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
5. **Uudelleenyhdistys:** kirjasto yrittää itse 2 s välein loputtomasti. Kun sivu tulee taas näkyviin,
   yhteys muodostetaan uudelleen, jos se ei ole auki tai sivu oli piilossa yli 5 s. Keskeytys koskee vain
   yhdistämistä ja uudelleenyrityksiä: kun yhteys on auki, asetusten keskeytysnappi on pois käytöstä,
   ja muiden näkymien yhteysilmoitus on piilossa.
6. **Mikserin osoitteen pitää olla IP-osoite** (tai `localhost`). Chrome sallii HTTPS-sivulta `ws://`-yhteyden
   vain suoraan yksityiseen IP-osoitteeseen, ja ensimmäisellä kerralla se kysyy lähiverkon käyttölupaa.
   Asetuksissa domain-nimeä ei siksi hyväksytä. iOS (WebKit) estää yhteyden kokonaan, mikä hyväksytään toistaiseksi.
   Kentässä on `inputMode="url"`, ei `decimal`: suomenkielisessä desimaalinäppäimistössä on vain pilkku eikä
   kaksoispistettä. Varmuuden vuoksi pilkut muutetaan pisteiksi (`normalizeAddress`).
7. **Hash-reititys ja historia:** käynnistyessä historia nollataan kanavalistaan (`initRouter`), joten
   selaimen takaisin-ele säätönäkymästä palaa aina listaan. Hash-osoitteet toimivat GitHub Pagesissa
   ilman 404-uudelleenohjausta.
8. **Päivitykset:** `registerType: 'autoUpdate'` ja `injectRegister: 'script'`. Uusi versio otetaan käyttöön
   taustalla ja näkyy seuraavalla avauskerralla. Sivua ei ladata uudelleen kesken keikan. Älä tuo
   `virtual:pwa-register`-moduulia, ellei automaattinen uudelleenlataus ole tarkoituksellista.
9. **Numerointi:** julkiset metodit ja reittiparametrit ovat 1-pohjaisia, raa'an tilan avaimet
   0-pohjaisia (`i.1.name` = kanava 2).
10. **Nimettömyys tarkistetaan raa'asta tilasta**, koska `name$` palauttaa oletusnimen ("CH 5").
    Tyhjä merkkijono tarkoittaa nimetöntä.
11. **Stereo:** `stereoIndex` 0 = parin ensimmäinen, 1 = toinen, −1 = ei linkitetty. Kirjasto peilaa
    komennot pareille itse. L/R-pääte poistetaan vain linkitetyiltä pareilta ja vain erillisenä
    päätteenä ("GTR L" → "GTR", "VOCAL" säilyy).
12. **Matrix-väyliksi vaihdetut auxit** (`a.<n>.matrix` = 1) jätetään pois auxien listasta.
13. **▲ tasolta −∞ vie −99, −97 tai −94 dB:iin** askeleen mukaan (kirjasto laskee −∞:n arvona −100 dB). Tähän ei tehdä erikoiskäsittelyä, koska
    lähtötasot asetetaan mikserin omalla käyttöliittymällä. Sovellus on vain hienosäätöön.
14. **▲/▼ reagoivat `pointerdown`-tapahtumaan:** yksi kosketus on yksi askel, eikä pitkä painallus toista
    säätöä. Näppäimistöllä toimii `click`, jonka `detail` on 0. Mute-nappia ei ole.
15. **Tuplanapautuszoomi ja pomppiminen** estetään CSS:llä (`touch-action: manipulation`,
    `overscroll-behavior: none`). Nipistyszoomia ei ole estetty saavutettavuuden vuoksi.
16. **Kuvakkeet** on piirretty skriptillä (tumma pohja, sininen ▲, valkoinen ▼). Maskable-versiossa
    kuvio on turva-alueen sisällä.
17. **Sovellus oli aiemmin Expo-sovellus** (commit `02d9d1a`). Se muutettiin PWA:ksi, koska
    sovelluskauppajulkaisu oli liian raskas muutamalle käyttäjälle.

18. **Tasopalkki** näyttää mikserin raa'an fader-arvon (0-1) 16 laatikkona, ei dB-lukua. Täyttö vastaa siis
    mikserin oman liukusäätimen asentoa. Tyhjät laatikot ovat tummanvihreitä reunuksia, ja täytettyjen väri
    vaalenee vasemmalta oikealle. Yli 0 dB:n tasoilla palkki muuttuu kohti punaista niin, että +10 dB:ssä
    (faderin maksimi) se on kokonaan punainen. Punaiset sävyt ovat yhtä vaaleita kuin vihreät, ja välisävyt
    sekoitetaan OKLCH:ssa (`color-mix`), joten ne kulkevat meripihkan kautta eivätkä samene. dB-arvo on ruudunlukijalle `aria-valuetext`-attribuutissa. Kanavalistassa
    tasot näytetään dB:nä, ja niiden alla on pieni versio samasta palkista (`small`,
    ruudunlukijalta piilotettu, koska napin nimessä on jo taso).

19. **Ei ajatusviivaa (U+2013) lähdekoodissa eikä käyttöliittymässä.** VS Code näyttää sen laatikkoina, joten
    käytetään tavallista tavuviivaa (`AUX 5-6 - Kalle`, `Ei yhteyttä - yritetään uudelleen`).
    Poikkeus: tasojen miinusmerkki on tarkoituksella oikea miinus `−` (U+2212), esim. `−∞` ja `−12,0 dB`
    (`formatLevel`). Sitä ei vaihdeta tavuviivaksi.

20. **iOS-käyttö läppärin Vite preview -palvelimella.** HTTP-sivulta `ws://`-yhteys on sallittu myös iOS:llä,
    joten läppäri mikserin verkossa jakaa `dist/`-käännöksen komennolla
    `npm run preview -- --host --port 8080` (osoite `http://<läppärin IP>:8080/ui24r-simple-aux-mixer/`).
    Välityspalvelinta ei tarvita, ja sama käännös palvelee sekä Pagesia että läppäriä. HTTP:llä service
    worker ja Wake Lock eivät toimi. Koodi sietää tämän, koska tuki tarkistetaan ennen käyttöä. Ilman
    service workeria sovellus haetaan läppäriltä joka avauksella, myös kotinäytön kuvakkeesta, joten
    palvelimen pitää olla käynnissä sovellusta avattaessa (kokeiltu). Avattu sovellus ei tarvitse palvelinta. Älä käytä
    keikalla `npm run dev` -tilaa. Vite 8 estää toisen preview-palvelimen samalle projektille
    (`vite:command-lock`, ohitus `--bypass-lock`). Tapa on kokeiltu iPhonella.

21. **Fokus poistetaan jokaisessa näkymänvaihdossa** (`blurActiveElement` reitittimen `emit`-funktiossa) ja
    osoitteen tallennuksessa. Muuten puhelimen näppäimistö ja Chromen sen takia tekemä vieritys jäivät
    voimaan seuraavaan näkymään, ja ensimmäinen napautus kului niiden purkamiseen (oire: monitorin
    valinta vaati kaksi napautusta osoitteen vaihdon jälkeen). Vikaa ei saatu toistettua headless-Chromessa,
    joten korjaus perustuu tähän todennäköisimpään syyhyn.

## Periaatteet

- Käyttöliittymän kieli on suomi. Vain tumma teema, vain pystysuunta (manifest), isot kosketusalueet
  (`--touch` = 64 px).
- Pidä sovellus pienenä. Älä lisää ominaisuuksia, joita käyttäjätarinat eivät pyydä. Raskaita
  UI-kirjastoja tai reititintä ei tarvita.
- Versionhallinnan hoitaa käyttäjä: älä tee committeja äläkä pushaa.
