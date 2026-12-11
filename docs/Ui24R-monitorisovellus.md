# Ui24R-monitorisovellus - prompti ja käyttäjätarinat

## Prompti agentille

Rakenna PWA-sovellus (Vite, React, TypeScript), jolla bändin jäsen säätää omaa monitorimiksiään Soundcraft Ui24R -digimikseristä puhelimen selaimella. Sovellus kommunikoi **suoraan mikserin kanssa** WebSocketilla. Taustapalvelinta ei ole. Sovellus jaetaan staattisena sivuna GitHub Pagesista (HTTPS). Käyttäjä avaa sen kerran, lisää sen kotinäytölle, ja sen jälkeen sovelluksen pitää toimia **ilman internetyhteyttä**, koska mikserin WLANissa ei ole internetiä.

Kohde on Android ja Chrome. **GitHub Pages -versio toimii toistaiseksi vain Androidilla:** iOS ei salli yhteyttä mikseriin, koska kaikki iOS:n selaimet (myös Chrome) käyttävät WebKitiä, joka estää HTTPS-sivulta salaamattoman `ws://`-yhteyden. iPhonella sovellusta käytetään läppärin kautta (ks. "iOS-käyttö läppärin kautta"). Älä tee iOS:lle erityisratkaisuja tai kiertoteitä, mutta älä myöskään riko mitään iOS:llä tarpeettomasti.

### Projektin lähtötilanne

- Käyttäjä alustaa projektin ja git-repon itse komennolla `npm create vite@latest` (pohja `react-ts`). **Älä alusta projektia tai repoa uudelleen**, vaan työskentele olemassa olevassa rakenteessa.
- Poista Viten esimerkkisisältö ennen kuin aloitat.
- Valemikseri sijoitetaan kansioon `tools/mock-mixer/`, jossa on oma `package.json`, jotta sen riippuvuudet eivät sekoitu sovelluksen riippuvuuksiin.
- **Älä tee committeja äläkä pushaa.** Käyttäjä hoitaa versionhallinnan itse. Kerro jokaisen valmiin vaiheen lopuksi lyhyesti, mitä muuttui, jotta käyttäjä voi committaa.

### Työjärjestys

Oikea mikseri ei ole kehityksen aikana saatavilla. Tee työ tässä järjestyksessä:

1. Rakenna **valemikseri** (ks. osio "Kehitystyökalu: valemikseri").
2. Tee yhteyskokeilu: yhdistä sovellus valemikseriin ja näytä kanavanimet ruudulla.
3. Toteuta käyttäjätarinat järjestyksessä.
4. Lisää GitHub Pages -julkaisu (ks. "Julkaisu").

### Tekninen pohja

- **Kirjasto:** [`soundcraft-ui-connection`](https://fmalcher.github.io/soundcraft-ui) (npm). Se toimii selaimessa sellaisenaan: yhteys tehdään rxjs:n `webSocket`-toiminnolla ja selaimen omalla `WebSocket`-luokalla.
- **Yhteys:** `const conn = new SoundcraftUI('10.10.1.1'); await conn.connect();`. Yhteyden tila saadaan observablesta `conn.status$`.
- **Numerointi:** kirjaston julkiset metodit käyttävät 1-pohjaisia numeroita (`conn.aux(3).input(2)`). Mikserin tilan raaka-avaimet ovat 0-pohjaisia (`i.1.name` = kanava 2).
- **Kanavan taso auxissa:** `conn.aux(a).input(ch)`, jossa on metodi `changeFaderLevelDB(±dB)` ja observable `faderLevelDB$`.
- **Auxin kokonaistaso:** `conn.master.aux(a)`, jossa samat `changeFaderLevelDB` ja `faderLevelDB$`.
- **Nimet:** observable `name$` palauttaa oletusnimen (esim. "CH 5"), jos nimeä ei ole asetettu. Nimettömyys pitää siksi tarkistaa raa'asta tilasta, esimerkiksi `conn.store.state$`-observablesta avaimilla `i.<n>.name` ja `a.<n>.name`. Tyhjä merkkijono tarkoittaa nimetöntä.
- **Stereolinkitys:** tilan avain `i.<n>.stereoIndex` (ja auxeille `a.<n>.stereoIndex`): `0` = parin ensimmäinen, `1` = parin toinen, `-1` = ei linkitetty. Kirjasto peilaa komennot automaattisesti linkitetylle parille, myös silloin kun sekä kanava että aux ovat stereoita.
- **Matrix-väylät:** Ui24R:ssä aux-paikan voi vaihtaa matrix-väyläksi. Jätä matrix-väyläksi vaihdetut paikat pois aux-listasta.
- **Ui24R:n kanavat:** näytetään vain tulokanavat (`i`). Linjatulot (`l`), efektipaluut (`f`), soitin (`p`) ja muut jätetään pois.

### Selainta koskevat asiat

- **PWA:** `vite-plugin-pwa`. Service worker tallentaa kaikki sovelluksen tiedostot välimuistiin, jotta sovellus aukeaa ilman internetiä. Päivitykset otetaan käyttöön automaattisesti, kun nettiyhteys on saatavilla.
- **Manifest:** nimi, kuvakkeet, `display: "standalone"`, `orientation: "portrait"` ja tummat `theme_color`- ja `background_color`-arvot.
- **HTTPS-sivulta `ws://`-yhteys:** Chrome sallii `https://`-sivulta `ws://`-yhteyden, kun kohde on suoraan yksityinen IP-osoite (esim. `10.10.1.1`). Ensimmäisellä kerralla Chrome kysyy lähiverkon käyttölupaa. Älä käytä mikserin osoitteena domain-nimeä, koska silloin yhteys estetään. iOS (WebKit) estää yhteyden kokonaan, mikä hyväksytään toistaiseksi.
- **Tallennus laitteelle:** `localStorage` (IP-osoite ja valittu aux).
- **Näyttö päällä:** Screen Wake Lock API (`navigator.wakeLock.request('screen')`). Lukko vapautuu, kun sivu menee taustalle, joten pyydä se uudelleen `visibilitychange`-tapahtumassa. Tarkista tuki ennen käyttöä.
- **Värinä:** Vibration API (`navigator.vibrate`). Tarkista tuki ennen käyttöä. iPhone ei tue sitä, ja se hyväksytään.
- **Taustalta palaaminen:** kuuntele `visibilitychange`-tapahtumaa ja tarkista yhteys, kun sivu tulee taas näkyviin.

### Yleiset periaatteet

- Käyttöliittymän kieli on suomi.
- Vain tumma teema.
- Isot kosketusalueet, koska sovellusta käytetään kesken soiton pimeällä lavalla.
- Näytetty taso tulee aina mikserin takaisin lähettämästä arvosta, ei napin painalluksesta.
- Pidä sovellus pienenä ja yksinkertaisena. Älä lisää ominaisuuksia, joita tarinoissa ei pyydetä. Raskaita UI-kirjastoja ei tarvita.

### Kehitystyökalu: valemikseri

Erillinen Node.js-skripti (TypeScript tai JavaScript, `ws`-kirjasto) kansiossa `tools/mock-mixer/`. Se ei ole osa sovellusta. Skripti jäljittelee Ui24R:n WebSocket-protokollaa niin, että sovelluksen voi kehittää ja testata kokonaan ilman mikseriä.

**Protokolla** (tarkistettu `soundcraft-ui-connection`-kirjaston lähdekoodista):

- Asiakas yhdistää osoitteeseen `ws://<host>[:port]/`.
- Jokaisen viestin alussa on `3:::` molempiin suuntiin. Yksi viesti voi sisältää useita rivejä `\n`-merkillä erotettuina.
- `SETD^<avain>^<numero>` = numeroarvo, esim. `SETD^i.12.aux.2.value^0.5`.
- `SETS^<avain>^<teksti>` = tekstiarvo, esim. `SETS^i.12.name^VOC`.
- Asiakas lähettää säännöllisesti viestin `ALIVE` (prefiksin kanssa `3:::ALIVE`). Se ohitetaan.

**Toiminta:**

1. Lukee käynnistyessään alkutilan snapshot-tiedostosta `ui24r-bandi-snapshot.json`. Tiedosto on Ui24R:n Offline File -muodossa: litteä JSON-objekti, jossa avaimet ovat pisteillä erotettuja polkuja (esim. `"i.0.name": "Bassari"`). Ohita avain `LOCAL` ja otsakeavaimet (`firmware`, `model` jne.).
2. Kun asiakas yhdistää, lähettää koko tilan: numerot `SETD`-riveinä ja tekstit `SETS`-riveinä. Rivejä voi niputtaa useita samaan viestiin.
3. Kun asiakas lähettää `SETD`- tai `SETS`-rivin, päivittää tilan ja lähettää rivin kaikille yhdistetyille asiakkaille, myös lähettäjälle.
4. Kirjaa vastaanotetut komennot konsoliin, jotta säätöjen meno perille näkyy.
5. Portti annetaan komentoriviparametrina, oletuksena `3000`, jotta ylläpitäjän oikeuksia ei tarvita eikä se mene päällekkäin iOS-käytön preview-palvelimen portin `8080` kanssa.

**Sovelluksen kannalta:** IP-kenttään on voitava kirjoittaa myös portti (`192.168.1.20:3000`). Kirjasto muodostaa osoitteen muodossa `ws://${targetIP}`, joten portti toimii suoraan.

| Testausympäristö                         | Sovelluksen osoite        | Mikserin osoite sovelluksessa |
| ---------------------------------------- | ------------------------- | ----------------------------- |
| Selain samalla koneella                  | `http://localhost:5173`   | `localhost:3000`              |
| Puhelin samassa WLANissa (Vite `--host`) | `http://<koneen IP>:5173` | `<koneen IP>:3000`            |
| Julkaistu versio puhelimessa             | GitHub Pages (HTTPS)      | `<koneen IP>:3000`            |

Huomaa: tavallisen HTTP-osoitteen kautta (ei localhost) service worker ja Wake Lock eivät toimi. Testaa ne julkaistulla HTTPS-versiolla tai `vite preview` -komennolla localhostissa.

**Testattavat tilanteet valemikserillä:**

- Yhteyden katkeaminen ja palautuminen: pysäytä ja käynnistä valemikseri uudelleen.
- Kahden laitteen yhtäaikainen säätö: kahden asiakkaan pitää nähdä toistensa muutokset.
- Stereoparien peilaus: GTR-, Hammond- ja KB-parin molempien kanavien pitää muuttua samalla painalluksella.
- Julkaistu HTTPS-versio puhelimessa yhdistää valemikseriin, joka on yksityisessä IP-osoitteessa. Tämä on sama tilanne kuin keikalla mikserin kanssa.

Huomaa, että oikea mikseri lähettää lisäksi muita viestejä, kuten VU-mittaridataa. Valemikserin ei tarvitse jäljitellä niitä. Kirjasto suodattaa ne itse.

### Julkaisu

- GitHub Pages GitHub Actions -työnkulun kautta (`.github/workflows/`): työnkulku kääntää sovelluksen ja julkaisee sen jokaisen `main`-haaraan tehdyn pushin jälkeen.
- Aseta Viten `base` repon nimen mukaiseksi (`/<repo>/`), ja varmista, että manifest, service worker ja kuvakkeet käyttävät samaa polkua.
- Kerro käyttäjälle, mitkä asetukset GitHubissa pitää kytkeä päälle (Pages → Source: GitHub Actions).

### iOS-käyttö läppärin kautta

- iPhone saa yhteyden mikseriin, kun sovellus ladataan tavallisella `http://`-osoitteella mikserin verkosta, koska silloin sekasisältöestoa ei synny.
- Läppäri mikserin verkossa jakaa saman käännöksen Viten esikatselupalvelimella: `npm run build` ja `npm run preview -- --host --port 8080`. Osoite on `http://<läppärin IP>:8080/ui24r-simple-aux-mixer/`.
- Erillistä välityspalvelinta ei tehdä: sovellus puhuu edelleen suoraan mikserin kanssa, eikä sovelluskoodiin tehdä iOS-erityisratkaisuja.
- `npm run dev` ei sovellu keikkakäyttöön.
- HTTP:llä näytön pito päällä (Wake Lock) ja offline-välimuisti (service worker) eivät toimi. Tämä hyväksytään.
- Koska sovellus ei tallennu puhelimeen, läppärin palvelimen pitää olla käynnissä aina, kun sovellus avataan, myös kotinäytön kuvakkeesta. Avattu sovellus ei tarvitse palvelinta.
- `npm run osoitteet` (`scripts/osoitteet.mjs`, ajettavissa myös suoraan komentoriviltä) tulostaa koneen jokaiselle verkkoliitännälle sovelluksen osoitteen (FE, portti 8080) ja valemikserin osoitteen (BE, portti 3000) valmiina viestinä, jonka voi lähettää kavereille esim. WhatsAppilla. Viestissä on myös sovelluksen osoite QR-koodina, jonka voi skannata puhelimella suoraan läppärin ruudulta. Valemikserin osoite on viestin viimeisenä ja mukana vain, jos valemikseri on käynnissä samalla koneella.
- Ohje on README:ssä.

---

## Käyttäjätarinat

### Tarina 1: Yhteys mikseriin

**Käyttäjänä** haluan, että sovellus yhdistää mikseriin automaattisesti käynnistyessään, **jotta** pääsen säätämään monitoriani heti.

**Hyväksymiskriteerit:**

- Sovellus yhdistää käynnistyessään oletusosoitteeseen `10.10.1.1` (Ui24R:n oma WLAN) tai asetuksiin tallennettuun osoitteeseen.
- IP-osoitteen voi vaihtaa asetuksista, ja se tallennetaan laitteelle. Kenttään voi kirjoittaa myös portin (`osoite:portti`). Kenttä ei näy päänäkymässä.
- Kentän näppäimistössä on piste ja kaksoispiste (ei pelkkä numeronäppäimistö, jossa suomenkielisillä asetuksilla on vain pilkku). Jos osoitteeseen kirjoitetaan pilkkuja, ne muutetaan pisteiksi.
- Yhteyden tila näkyy pienenä pallona yläkulmassa: vihreä = yhdistetty, keltainen = yhdistetään, punainen = ei yhteyttä.
- Katkenneen yhteyden jälkeen sovellus yrittää yhdistää uudelleen loputtomasti muutaman sekunnin välein.
- Käyttäjä voi keskeyttää uudelleenyhdistämisen ja käynnistää sen uudelleen. Kun yhteys on auki, asetusten keskeytysnappi ei ole käytössä.
- Kun sovellus palaa taustalta, yhteys tarkistetaan ja muodostetaan tarvittaessa uudelleen.
- Kun yhteyttä ei ole, säätönapit eivät ole käytössä.
- Jos yhteys ei onnistu, asetuksissa näkyy lyhyt vihje: tarkista, että puhelin on mikserin WLANissa, ja että selain on saanut luvan lähiverkon käyttöön.

### Tarina 2: Oman auxin valinta

**Käyttäjänä** haluan valita oman monitorilähtöni kerran, **jotta** sovellus säätää aina oikeaa monitoria.

**Hyväksymiskriteerit:**

- Ensimmäisellä käynnistyskerralla näytetään lista auxeista ja niiden nimet mikseristä. Listassa ovat vain auxit, joille on asetettu nimi.
- Jos yhdelläkään auxilla ei ole nimeä, näytetään kaikki auxit numeroilla (esim. "AUX 1").
- Stereolinkitetyt auxit näkyvät yhtenä rivinä, esimerkiksi "AUX 5-6 - Kalle". Säätö kohdistuu molempiin.
- Puhelimessa on aina vain yksi valittu aux tai stereopari.
- Valinta tallennetaan laitteelle, ja seuraavilla kerroilla sovellus avautuu suoraan kanavalistaan.
- Valittu aux näkyy otsikossa, esimerkiksi "Monitori: Kalle".
- Auxin voi vaihtaa asetuksista ilman suojausta.

### Tarina 3: Kanavalista

**Käyttäjänä** haluan nähdä kanavat isoina nappeina, **jotta** löydän säädettävän kanavan nopeasti kesken keikan.

**Hyväksymiskriteerit:**

- Listan ensimmäisenä on "Koko monitori", joka säätää valitun auxin kokonaistasoa.
- Sen jälkeen tulevat tulokanavat mikserin järjestyksessä. Mukana ovat vain kanavat, joille on asetettu nimi. Mikserin oletusnimiä kuten "CH 5" ei lasketa. Linjatulot, efektipaluut ja soitin jätetään pois.
- Stereolinkitetyt kanavat näkyvät yhtenä nappina. Nimen lopusta poistetaan L tai R, esimerkiksi "GTR L" → "GTR".
- Linkittämättömät kanavat näkyvät erikseen, vaikka niiden nimessä olisi L tai R. Esimerkiksi "OH L" ja "OH R" ovat kaksi nappia.
- Jokaisessa napissa näkyy kanavan nykyinen taso valitussa auxissa dB:nä. Kun taso on täysin alhaalla, näytetään "−∞". Lisäksi napissa on pieni tasopalkki, joka toimii samoin kuin säätönäkymän palkki.
- Tasot ja nimet päivittyvät reaaliajassa, kun niitä muutetaan mikseristä tai toisesta laitteesta.
- Nappia painamalla siirrytään kanavan säätönäkymään.

### Tarina 4: Säätönäkymä

**Käyttäjänä** haluan nostaa ja laskea kanavan tasoa omassa monitorissani isoilla napeilla, **jotta** säätäminen onnistuu kesken soiton yhdellä vilkaisulla.

**Hyväksymiskriteerit:**

- Näkymässä on kanavan nimi, nykyinen taso palkkina, nostonappien rivi tason yläpuolella, laskunappien rivi sen alapuolella sekä Takaisin-nappi kanavalistaan.
- Kummassakin rivissä on kolme nappia: vasen muuttaa tasoa 1 dB (yksi kolmio), keskimmäinen 3 dB (kaksi kolmiota) ja oikea 6 dB (kolme kolmiota).
- Yksi painallus muuttaa tasoa kerran napin askeleen verran. Pitkä painallus ei toista säätöä.
- Tasolla ei ole sovelluksen omaa ylärajaa. Raja on mikserin faderin maksimi.
- Napeissa ei ole tekstejä: kolmiot riittävät. Napit ovat lähes mustia ja kolmiot vaaleanvihreitä.
- Tasopalkki koostuu laatikoista vasemmalta oikealle. Pieni taso näkyy tummanvihreinä tyhjinä laatikoina. Tason kasvaessa laatikoita täyttyy enemmän, ja täytettyjen laatikoiden vihreä vaalenee oikealle mentäessä.
- Kun taso nousee yli 0 dB:n, palkin väri muuttuu kohti punaista niin, että +10 dB:ssä palkki on kokonaan punainen. Punainen on vihreään sävyyn sopiva, ei perus punainen.
- Näytetty taso päivitetään mikserin takaisin lähettämästä arvosta, ei napin painalluksesta.
- Stereoparin ja stereoauxin säätö kohdistuu molempiin kanaviin.
- Sama näkymä toimii myös "Koko monitori" -valinnalle.
- Mute-nappia ei ole.
- Selaimen takaisin-ele tai -nappi palaa kanavalistaan, ei sulje sovellusta.

### Tarina 5: Käytettävyys lavalla

**Käyttäjänä** haluan, että sovellus toimii luotettavasti pimeällä lavalla, **jotta** voin käyttää sitä kesken keikan häiriöttä.

**Hyväksymiskriteerit:**

- Vain tumma teema.
- Kosketusalueet ovat isoja, jotta ne osuvat kesken soiton.
- Näyttö pysyy päällä, kun sovellus on auki (jos selain tukee Wake Lockia).
- Näyttö on lukittu pystysuuntaan (manifestissa).
- Puhelin värähtää kevyesti jokaisesta tason nosto- ja laskupainalluksesta (jos selain tukee värinää).
- Tuplanapautus ei zoomaa näkymää, eikä sivu vieri tai pomppaa vahingossa.
- Sovelluksen kieli on suomi.

### Tarina 6: Asennus ja toiminta ilman internetiä

**Käyttäjänä** haluan lisätä sovelluksen puhelimen kotinäytölle kerran kotona, **jotta** se aukeaa keikalla mikserin WLANissa, jossa ei ole internetiä.

**Hyväksymiskriteerit:**

- Sovelluksen voi asentaa kotinäytölle (Chromen "Asenna sovellus" / "Lisää aloitusnäyttöön").
- Asennettu sovellus aukeaa koko näytön tilassa ilman selaimen osoitepalkkia.
- Kun sovellus on avattu kerran nettiyhteyden kanssa, se aukeaa ja toimii täysin ilman internetiä.
- Kun nettiyhteys on taas saatavilla, sovellus päivittyy uusimpaan versioon automaattisesti.
