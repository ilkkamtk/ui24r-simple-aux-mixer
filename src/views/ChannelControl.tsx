import type { PointerEvent } from 'react'

import { useMixer, useMixerSnapshot } from '../mixer/mixer-hooks'
import { auxMasterLevel, channelAuxLevel, channelName, formatLevel, MASTER_ID } from '../mixer/selectors'
import { vibrateTap } from '../platform/device'
import { goBack } from '../router'
import { Button, Header } from '../ui/components'
import { LevelBar } from '../ui/LevelBar'

/** Napit vasemmalta oikealle: askel desibeleinä ja kolmioiden määrä. */
const STEPS = [
  { db: 1, arrows: 1 },
  { db: 3, arrows: 2 },
  { db: 6, arrows: 3 },
] as const

export function ChannelControl({ id }: { id: string }) {
  const { controller, aux } = useMixer()
  const { state, status } = useMixerSnapshot()

  const isMaster = id === MASTER_ID
  const channel = Number(id)
  if (aux === null || (!isMaster && !(Number.isInteger(channel) && channel > 0))) {
    return <MissingView />
  }

  const name = isMaster ? 'Koko monitori' : channelName(state, channel)
  // Taso tulee aina mikserin takaisin lähettämästä arvosta.
  const raw = isMaster ? auxMasterLevel(state, aux) : channelAuxLevel(state, aux, channel)
  const enabled = status === 'connected'

  const change = (deltaDB: number) => {
    vibrateTap()
    if (isMaster) controller.changeAuxMasterLevel(aux, deltaDB)
    else controller.changeChannelLevel(aux, channel, deltaDB)
  }

  return (
    <div className="screen screen-fixed">
      <Header title={name} />
      <main className="control">
        <div className="step-row">
          {STEPS.map(({ db, arrows }) => (
            <StepButton key={db} direction="up" db={db} arrows={arrows} disabled={!enabled} onPress={() => change(db)} />
          ))}
        </div>
        <div className="level-box">
          <LevelBar value={raw} valueText={formatLevel(raw)} />
          {!enabled && <div className="offline">Ei yhteyttä mikseriin</div>}
        </div>
        <div className="step-row">
          {STEPS.map(({ db, arrows }) => (
            <StepButton
              key={db}
              direction="down"
              db={db}
              arrows={arrows}
              disabled={!enabled}
              onPress={() => change(-db)}
            />
          ))}
        </div>
        <Button label="Takaisin" onClick={goBack} />
      </main>
    </div>
  )
}

function MissingView() {
  return (
    <div className="screen">
      <Header title="Kanavaa ei löydy" />
      <main className="control">
        <Button label="Takaisin" onClick={goBack} />
      </main>
    </div>
  )
}

interface StepButtonProps {
  direction: 'up' | 'down'
  db: number
  arrows: number
  disabled: boolean
  onPress: () => void
}

/**
 * Iso säätönappi. Reagoi heti kosketukseen (pointerdown), ja yksi kosketus on
 * aina yksi askel: pitkä painallus ei toista säätöä. Näppäimistöllä toimii
 * Enter/välilyönti (click ilman osoitinta).
 */
function StepButton({ direction, db, arrows, disabled, onPress }: StepButtonProps) {
  const up = direction === 'up'
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    onPress()
  }
  return (
    <button
      type="button"
      className="step"
      aria-label={`${up ? 'Nosta' : 'Laske'} ${db} dB`}
      disabled={disabled}
      onPointerDown={onPointerDown}
      onClick={(e) => {
        // detail === 0: näppäimistöllä painettu. Osoitinpainallus on jo käsitelty.
        if (e.detail === 0) onPress()
      }}
      onContextMenu={(e) => e.preventDefault()}>
      <span className="step-arrows" aria-hidden="true">
        {Array.from({ length: arrows }, (_, i) => (
          <svg key={i} viewBox="0 0 24 20" className="arrow">
            <polygon points={up ? '12,2 22,18 2,18' : '2,2 22,2 12,18'} />
          </svg>
        ))}
      </span>
    </button>
  )
}
