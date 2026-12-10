import type { PointerEvent } from 'react'

import { useMixer, useMixerSnapshot } from '../mixer/mixer-hooks'
import { auxMasterLevel, channelAuxLevel, channelName, formatLevel, MASTER_ID } from '../mixer/selectors'
import { vibrateTap } from '../platform/device'
import { goBack } from '../router'
import { Button, Header } from '../ui/components'

/** Yhden painalluksen muutos desibeleinä. */
const STEP_DB = 2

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
  const level = formatLevel(isMaster ? auxMasterLevel(state, aux) : channelAuxLevel(state, aux, channel))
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
        <StepButton label="▲" ariaLabel="Nosta 2 dB" disabled={!enabled} onPress={() => change(STEP_DB)} />
        <div className="level-box" aria-live="polite" aria-label={`Taso ${level}`}>
          <div className="level">{level}</div>
          {!enabled && <div className="offline">Ei yhteyttä mikseriin</div>}
        </div>
        <StepButton label="▼" ariaLabel="Laske 2 dB" disabled={!enabled} onPress={() => change(-STEP_DB)} />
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
  label: string
  ariaLabel: string
  disabled: boolean
  onPress: () => void
}

/**
 * Iso säätönappi. Reagoi heti kosketukseen (pointerdown), ja yksi kosketus on
 * aina yksi askel: pitkä painallus ei toista säätöä. Näppäimistöllä toimii
 * Enter/välilyönti (click ilman osoitinta).
 */
function StepButton({ label, ariaLabel, disabled, onPress }: StepButtonProps) {
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    onPress()
  }
  return (
    <button
      type="button"
      className="step"
      aria-label={ariaLabel}
      disabled={disabled}
      onPointerDown={onPointerDown}
      onClick={(e) => {
        // detail === 0: näppäimistöllä painettu. Osoitinpainallus on jo käsitelty.
        if (e.detail === 0) onPress()
      }}
      onContextMenu={(e) => e.preventDefault()}>
      {label}
    </button>
  )
}
