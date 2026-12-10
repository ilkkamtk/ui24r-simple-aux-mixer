# Ui24R-monitorisovellus – prompti ja käyttäjätarinat

## Prompti agentille

Rakenna React Native -sovellus (Expo, TypeScript), jolla bändin jäsen säätää omaa monitorimiksiään Soundcraft Ui24R -digimikseristä puhelimella. Sovellus kommunikoi **suoraan mikserin kanssa** WebSocketilla. Palvelinta ei ole, eikä sovellus tarvitse internetyhteyttä. Kohdealustat ovat **Android ja iOS**.

### Projektin lähtötilanne

- Projekti on jo alustettu komennolla `npx create-expo-app@latest` (oletuspohja: TypeScript ja expo-router). Git-repo on myös valmiina. **Älä aja `create-expo-app`- tai `git init` -komentoja**, vaan työskentele olemassa olevassa rakenteessa.
- Navigointi tehdään expo-routerilla (tiedostopohjainen reititys `app/`-kansiossa). Poista pohjan esimerkkinäkymät ennen kuin aloitat, esimerkiksi pohjan omalla `npm run reset-project`-skriptillä, jos se on saatavilla.
- Valemikseri sijoitetaan kansioon `tools/mock-mixer/`, jossa on oma `package.json`, jotta sen riippuvuudet eivät sekoitu sovelluksen riippuvuuksiin.
- **Älä tee committeja äläkä pushaa.** Käyttäjä hoitaa versionhallinnan itse. Kerro jokaisen valmiin vaiheen lopuksi lyhyesti, mitä muuttui, jotta käyttäjä voi committaa.

### Työjärjestys

Oikea mikseri ei ole kehityksen aikana saatavilla. Tee työ tässä järjestyksessä:

1. Rakenna **valemikseri** (ks. osio "Kehitystyökalu: valemikseri").
2. Tee yhteyskokeilu: yhdistä sovellus valemikseriin ja näytä kanavanimet ruudulla. Varmista näin, että kirjasto toimii React Nativessa, ennen kuin rakennat käyttöliittymää.
3. Toteuta käyttäjätarinat järjestyksessä.

### Tekninen pohja

- **Kirjasto:** [`soundcraft-ui-connection`](https://fmalcher.github.io/soundcraft-ui) (npm). Sillä ei ole ajonaikaisia riippuvuuksia. Yhteys tehdään rxjs:n `webSocket`-toiminnolla ja globaalilla `WebSocket`-luokalla, joka on valmiina React Nativessa. Kirjaston käyttöä React Nativessa ei ole varmistettu, joten testaa se ensimmäisenä. Tarvittaessa konstruktorille voi antaa oman WebSocket-luokan (`webSocketCtor`).
- **Yhteys:** `const conn = new SoundcraftUI('10.10.1.1'); await conn.connect();`. Yhteyden tila saadaan observablesta `conn.status$`.
- **Numerointi:** kirjaston julkiset metodit käyttävät 1-pohjaisia numeroita (`conn.aux(3).input(2)`). Mikserin tilan raaka-avaimet ovat 0-pohjaisia (`i.1.name` = kanava 2).
- **Kanavan taso auxissa:** `conn.aux(a).input(ch)`, jossa on metodi `changeFaderLevelDB(±2)` ja observable `faderLevelDB$`.
- **Auxin kokonaistaso:** `conn.master.aux(a)`, jossa samat `changeFaderLevelDB` ja `faderLevelDB$`.
- **Nimet:** observable `name$` palauttaa oletusnimen (esim. "CH 5"), jos nimeä ei ole asetettu. Nimettömyys pitää siksi tarkistaa raa'asta tilasta, esimerkiksi `conn.store.state$`-observablesta avaimilla `i.<n>.name` ja `a.<n>.name`. Tyhjä merkkijono tarkoittaa nimetöntä.
- **Stereolinkitys:** tilan avain `i.<n>.stereoIndex` (ja auxeille `a.<n>.stereoIndex`): `0` = parin ensimmäinen, `1` = parin toinen, `-1` = ei linkitetty. Kirjasto peilaa komennot automaattisesti linkitetylle parille, myös silloin kun sekä kanava että aux ovat stereoita.
- **Matrix-väylät:** Ui24R:ssä aux-paikan voi vaihtaa matrix-väyläksi. Jätä matrix-väyläksi vaihdetut paikat pois aux-listasta.
- **Ui24R:n kanavat:** näytetään vain tulokanavat (`i`). Linjatulot (`l`), efektipaluut (`f`), soitin (`p`) ja muut jätetään pois.

### Alustakohtaiset asetukset

- **Android:** salli salaamaton liikenne (`usesCleartextTraffic: true`) `expo-build-properties`-lisäosalla, koska yhteys on `ws://`.
- **iOS:** lisää `NSLocalNetworkUsageDescription` (lähiverkon käyttölupa, suomeksi) ja `NSAppTransportSecurity` → `NSAllowsLocalNetworking: true`.
- **Näyttö päällä:** `expo-keep-awake`.
- **Haptinen palaute:** `expo-haptics`.
- **Tallennus laitteelle:** esimerkiksi `@react-native-async-storage/async-storage` (IP-osoite ja valittu aux).
- **Taustalta palaaminen:** kuuntele `AppState`-tapahtumia ja yhdistä uudelleen, kun sovellus palaa etualalle.
- **Näytön suunta:** vain pysty (`orientation: "portrait"`).

### Yleiset periaatteet

- Käyttöliittymän kieli on suomi.
- Vain tumma teema.
- Isot kosketusalueet, koska sovellusta käytetään kesken soiton pimeällä lavalla.
- Näytetty taso tulee aina mikserin takaisin lähettämästä arvosta, ei napin painalluksesta.
- Pidä sovellus pienenä ja yksinkertaisena. Älä lisää ominaisuuksia, joita tarinoissa ei pyydetä.

### Kehitystyökalu: valemikseri

Erillinen Node.js-skripti (TypeScript tai JavaScript, `ws`-kirjasto) omassa kansiossaan, esim. `tools/mock-mixer/`. Se ei ole osa sovellusta. Skripti jäljittelee Ui24R:n WebSocket-protokollaa niin, että sovelluksen voi kehittää ja testata kokonaan ilman mikseriä.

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
5. Portti annetaan komentoriviparametrina, oletuksena `8080`, jotta ylläpitäjän oikeuksia ei tarvita.

**Sovelluksen kannalta:** IP-kenttään on voitava kirjoittaa myös portti (`192.168.1.20:8080`). Kirjasto muodostaa osoitteen muodossa `ws://${targetIP}`, joten portti toimii suoraan.

| Testausympäristö | Osoite sovelluksessa |
|---|---|
| Puhelin samassa WLANissa | tietokoneen IP, esim. `192.168.1.20:8080` |
| Android-emulaattori | `10.0.2.2:8080` |
| iOS-simulaattori | `localhost:8080` |

**Testattavat tilanteet valemikserillä:**
- Yhteyden katkeaminen ja palautuminen: pysäytä ja käynnistä valemikseri uudelleen.
- Kahden laitteen yhtäaikainen säätö: kahden asiakkaan pitää nähdä toistensa muutokset.
- Stereoparien peilaus: GTR-, Hammond- ja KB-parin molempien kanavien pitää muuttua samalla painalluksella.

Huomaa, että oikea mikseri lähettää lisäksi muita viestejä, kuten VU-mittaridataa. Valemikserin ei tarvitse jäljitellä niitä, mutta sovelluksen pitää sietää niitä. Kirjasto suodattaa ne itse.

---

## Käyttäjätarinat

### Tarina 1: Yhteys mikseriin

**Käyttäjänä** haluan, että sovellus yhdistää mikseriin automaattisesti käynnistyessään, **jotta** pääsen säätämään monitoriani heti.

**Hyväksymiskriteerit:**
- Sovellus yhdistää käynnistyessään oletusosoitteeseen `10.10.1.1` (Ui24R:n oma WLAN) tai asetuksiin tallennettuun osoitteeseen.
- IP-osoitteen voi vaihtaa asetuksista, ja se tallennetaan laitteelle. Kenttään voi kirjoittaa myös portin (`osoite:portti`). Kenttä ei näy päänäkymässä.
- Yhteyden tila näkyy pienenä pallona yläkulmassa: vihreä = yhdistetty, keltainen = yhdistetään, punainen = ei yhteyttä.
- Katkenneen yhteyden jälkeen sovellus yrittää yhdistää uudelleen loputtomasti muutaman sekunnin välein.
- Käyttäjä voi keskeyttää uudelleenyhdistämisen ja käynnistää sen uudelleen.
- Kun sovellus palaa taustalta, yhteys tarkistetaan ja muodostetaan tarvittaessa uudelleen.
- Kun yhteyttä ei ole, säätönapit eivät ole käytössä.

### Tarina 2: Oman auxin valinta

**Käyttäjänä** haluan valita oman monitorilähtöni kerran, **jotta** sovellus säätää aina oikeaa monitoria.

**Hyväksymiskriteerit:**
- Ensimmäisellä käynnistyskerralla näytetään lista auxeista ja niiden nimet mikseristä. Listassa ovat vain auxit, joille on asetettu nimi.
- Jos yhdelläkään auxilla ei ole nimeä, näytetään kaikki auxit numeroilla (esim. "AUX 1").
- Stereolinkitetyt auxit näkyvät yhtenä rivinä, esimerkiksi "AUX 5–6 – Kalle". Säätö kohdistuu molempiin.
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
- Jokaisessa napissa näkyy kanavan nykyinen taso valitussa auxissa dB:nä. Kun taso on täysin alhaalla, näytetään "−∞".
- Tasot ja nimet päivittyvät reaaliajassa, kun niitä muutetaan mikseristä tai toisesta laitteesta.
- Nappia painamalla siirrytään kanavan säätönäkymään.

### Tarina 4: Säätönäkymä

**Käyttäjänä** haluan nostaa ja laskea kanavan tasoa omassa monitorissani isoilla napeilla, **jotta** säätäminen onnistuu kesken soiton yhdellä vilkaisulla.

**Hyväksymiskriteerit:**
- Näkymässä on kanavan nimi, nykyinen taso isolla (dB), ▲- ja ▼-napit sekä Takaisin-nappi kanavalistaan.
- Yksi painallus muuttaa tasoa 2 dB. Pitkä painallus ei toista säätöä.
- Tasolla ei ole sovelluksen omaa ylärajaa. Raja on mikserin faderin maksimi.
- Näytetty taso päivitetään mikserin takaisin lähettämästä arvosta, ei napin painalluksesta.
- Stereoparin ja stereoauxin säätö kohdistuu molempiin kanaviin.
- Sama näkymä toimii myös "Koko monitori" -valinnalle.
- Mute-nappia ei ole.

### Tarina 5: Käytettävyys lavalla

**Käyttäjänä** haluan, että sovellus toimii luotettavasti pimeällä lavalla, **jotta** voin käyttää sitä kesken keikan häiriöttä.

**Hyväksymiskriteerit:**
- Vain tumma teema.
- Kosketusalueet ovat isoja, jotta ne osuvat kesken soiton.
- Näyttö pysyy päällä, kun sovellus on auki.
- Näyttö on lukittu pystysuuntaan.
- Puhelin värähtää kevyesti jokaisesta ▲- ja ▼-painalluksesta.
- Sovelluksen kieli on suomi.
