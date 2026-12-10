import { useEffect } from 'react'

import { useMixer, useMixerSnapshot } from '../mixer/mixer-hooks'
import {
  auxMasterLevel,
  auxTitle,
  channelAuxLevel,
  formatLevel,
  MASTER_ID,
  selectChannels,
} from '../mixer/selectors'
import { navigate, replace } from '../router'
import { Button, ConnectionBanner, Header } from '../ui/components'
import { LevelBar } from '../ui/LevelBar'

interface Row {
  id: string
  name: string
  /** Raaka fader-arvo 0-1. */
  value: number | undefined
  level: string
}

export function ChannelList() {
  const { aux } = useMixer()
  const { state } = useMixerSnapshot()

  // Ensimmäinen käynnistys: valitse ensin oma monitori.
  useEffect(() => {
    if (aux === null) replace({ name: 'select-aux' })
  }, [aux])
  if (aux === null) return null

  const hasState = Object.keys(state).length > 0
  const rows: Row[] = hasState
    ? [
        { id: MASTER_ID, name: 'Koko monitori', value: auxMasterLevel(state, aux) },
        ...selectChannels(state).map((c) => ({
          id: String(c.channel),
          name: c.name,
          value: channelAuxLevel(state, aux, c.channel),
        })),
      ].map((row) => ({ ...row, level: formatLevel(row.value) }))
    : []

  return (
    <div className="screen">
      <Header
        title={`Monitori: ${hasState ? auxTitle(state, aux) : `AUX ${aux}`}`}
        right={<Button small label="Asetukset" onClick={() => navigate({ name: 'settings' })} />}
      />
      <ConnectionBanner />
      <main className="list">
        {rows.length === 0 && <p className="empty">Odotetaan mikserin tietoja…</p>}
        {rows.map((row, index) => (
          <button
            key={row.id}
            type="button"
            className={index === 0 ? 'row row-channel row-master' : 'row row-channel'}
            onClick={() => navigate({ name: 'channel', id: row.id })}
            aria-label={`${row.name}, ${row.level}`}>
            <span className="row-top">
              <span className="row-name">{row.name}</span>
              <span className="row-level">{row.level}</span>
            </span>
            <LevelBar small value={row.value} valueText={row.level} />
          </button>
        ))}
      </main>
    </div>
  )
}
