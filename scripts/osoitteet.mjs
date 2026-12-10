#!/usr/bin/env node
/**
 * Tulostaa sovelluksen (FE) ja valemikserin (BE) osoitteet tämän koneen
 * lähiverkko-osoitteilla, valmiina kopioitavaksi esim. WhatsAppiin, sekä
 * sovelluksen osoitteen QR-koodina puhelimella skannattavaksi.
 *
 * Käyttö:
 *   npm run osoitteet
 *   ./scripts/osoitteet.mjs
 *   FE_PORT=8081 BE_PORT=4000 npm run osoitteet
 *   QR_INVERT=1 npm run osoitteet   # vaalea pääte
 *
 * FE = `npm run preview -- --host --port 8080` (oletusportti 8080)
 * BE = valemikseri `tools/mock-mixer` (oletusportti 3000). Näytetään viimeisenä ja vain,
 *      jos valemikseri vastaa tämän koneen portissa BE_PORT.
 */
import { readFileSync } from 'node:fs'
import { connect } from 'node:net'
import { networkInterfaces } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderUnicodeCompact } from 'uqr'

const FE_PORT = process.env.FE_PORT ?? '8080'
const BE_PORT = process.env.BE_PORT ?? '3000'
// QR piirretään vaaleina lohkoina tummalle taustalle. Vaalealla päätteellä käännetään.
const QR_INVERT = process.env.QR_INVERT === '1'
/** Ui24R:n oman WLANin osoitteet alkavat näin. */
const MIXER_NET = '10.10.1.'

// Sovelluksen polku luetaan vite.config.ts:stä, jotta se pysyy samana kuin julkaisussa.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const viteConfig = readFileSync(resolve(root, 'vite.config.ts'), 'utf8')
const base = /const base = '([^']+)'/.exec(viteConfig)?.[1] ?? '/'

const addresses = Object.entries(networkInterfaces())
  .flatMap(([name, infos]) =>
    (infos ?? []).filter((i) => i.family === 'IPv4' && !i.internal).map((i) => ({ name, ip: i.address })),
  )
  // Mikserin verkko ensin.
  .sort((a, b) => Number(b.ip.startsWith(MIXER_NET)) - Number(a.ip.startsWith(MIXER_NET)))

/** Onko valemikseri käynnissä tällä koneella (portti vastaa). */
function isPortOpen(port) {
  return new Promise((done) => {
    const socket = connect({ host: '127.0.0.1', port: Number(port) })
    const finish = (open) => {
      socket.destroy()
      done(open)
    }
    socket.setTimeout(500, () => finish(false))
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
  })
}

const mockRunning = await isPortOpen(BE_PORT)

if (addresses.length === 0) {
  console.error('Koneella ei ole lähiverkko-osoitetta. Yhdistä kone ensin WLANiin.')
  process.exit(1)
}

for (const { name, ip } of addresses) {
  const note = ip.startsWith(MIXER_NET) ? ' (mikserin verkko)' : ''
  const appUrl = `http://${ip}:${FE_PORT}${base}`
  console.log(`--- ${name}${note} ---`)
  console.log('Monitorimikseri')
  console.log(`Sovellus: ${appUrl}`)
  console.log('Oikealla mikserillä osoite on 10.10.1.1, eikä sitä tarvitse muuttaa.')
  console.log('')
  console.log('Sovellus QR-koodina:')
  console.log(renderUnicodeCompact(appUrl, { border: 2, invert: QR_INVERT }))
  if (mockRunning) {
    console.log(`Mikserin osoite (valemikseri): ${ip}:${BE_PORT}`)
  }
  console.log('')
}
