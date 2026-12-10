import { useState, type FormEvent } from 'react'

import { useMixer, useMixerSnapshot } from '../mixer/mixer-hooks'
import { auxTitle } from '../mixer/selectors'
import { blurActiveElement, goBack, navigate } from '../router'
import { Button, Header } from '../ui/components'
import { useStatusText } from '../ui/use-status-text'

/**
 * Siistii syötteen: "ws://10.10.1.1/" → "10.10.1.1". Portti säilyy.
 * Pilkut muutetaan pisteiksi, koska suomenkielisessä numeronäppäimistössä on vain pilkku.
 */
function normalizeAddress(input: string): string {
  return input
    .trim()
    .replace(/,/g, '.')
    .replace(/^wss?:\/\//i, '')
    .replace(/\/+$/, '')
}

/**
 * Sallitaan vain IPv4-osoite tai localhost, valinnaisesti portin kanssa.
 * Chrome sallii HTTPS-sivulta salaamattoman ws://-yhteyden vain suoraan
 * yksityiseen IP-osoitteeseen, joten domain-nimi ei toimisi.
 */
function isValidAddress(address: string): boolean {
  const m = /^(localhost|(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}))(?::(\d{1,5}))?$/.exec(address)
  if (!m) return false
  const octets = m.slice(2, 6).filter(Boolean).map(Number)
  const port = m[6] === undefined ? 80 : Number(m[6])
  return octets.every((o) => o <= 255) && port > 0 && port <= 65535
}

export function Settings() {
  const { controller, aux, changeAddress } = useMixer()
  const { address, status, paused, state } = useMixerSnapshot()
  const statusText = useStatusText()
  const [draft, setDraft] = useState(address)

  const normalized = normalizeAddress(draft)
  const valid = isValidAddress(normalized)
  const changed = normalized !== address

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    // Näppäimistön Enter/Valmis: suljetaan näppäimistö heti tallennuksen jälkeen.
    blurActiveElement()
    if (valid && changed) changeAddress(normalized)
  }

  return (
    <div className="screen">
      <Header title="Asetukset" right={<Button small label="Valmis" onClick={goBack} />} />
      <main className="settings">
        <h2>Monitori</h2>
        <p className="value">{aux === null ? 'Ei valittu' : auxTitle(state, aux)}</p>
        <Button label="Vaihda monitori" onClick={() => navigate({ name: 'select-aux' })} />

        <h2>Mikserin osoite</h2>
        <form onSubmit={onSubmit} className="address-form">
          <input
            className="input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="10.10.1.1"
            type="text"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-label="Mikserin osoite"
            aria-invalid={!valid}
          />
          <p className="help">
            Ui24R:n oma WLAN: 10.10.1.1. Käytä IP-osoitetta, ei nimeä. Portin voi antaa muodossa osoite:portti, esim.
            192.168.1.20:3000.
          </p>
          {!valid && <p className="error">Tarkista osoite.</p>}
          <button type="submit" className="button" disabled={!valid || !changed}>
            Tallenna osoite
          </button>
        </form>

        <h2>Yhteys</h2>
        <p className="value">{statusText}</p>
        {status !== 'connected' && (
          <p className="help">
            Jos yhteys ei onnistu, tarkista, että puhelin on mikserin WLANissa ja että selain on saanut luvan lähiverkon
            käyttöön.
          </p>
        )}
        <Button
          label={paused ? 'Yhdistä' : 'Keskeytä yhdistäminen'}
          onClick={() => (paused ? controller.start() : controller.stop())}
          // Yhteyden ollessa auki keskeytettävää uudelleenyhdistämistä ei ole.
          disabled={status === 'connected'}
        />
      </main>
    </div>
  )
}
