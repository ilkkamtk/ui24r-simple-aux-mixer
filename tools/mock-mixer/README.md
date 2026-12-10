# Valemikseri

Jäljittelee Soundcraft Ui24R:n WebSocket-protokollaa, jotta sovellusta voi kehittää ilman mikseriä.
Ei ole osa sovellusta.

```bash
cd tools/mock-mixer
npm install
node mock-mixer.js            # portti 8080, snapshot ../../ui24r-bandi-snapshot.json
node mock-mixer.js 9000 oma-snapshot.json
```

Sovelluksen asetuksiin kirjoitettava mikserin osoite:

| Testausympäristö | Mikserin osoite sovelluksessa |
| --- | --- |
| Selain samalla koneella | `localhost:8080` |
| Puhelin samassa WLANissa | koneen IP, esim. `192.168.1.20:8080` |
| Julkaistu HTTPS-versio puhelimessa | koneen IP, esim. `192.168.1.20:8080` |

Valemikseri kirjaa vastaanotetut `SETD`/`SETS`-komennot konsoliin ja välittää ne kaikille
yhdistetyille asiakkaille. Tila ei tallennu: uudelleenkäynnistys palauttaa snapshotin alkutilan.
