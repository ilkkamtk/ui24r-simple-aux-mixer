import type { ReactNode } from 'react'

import { useMixer, useMixerSnapshot } from '../mixer/mixer-hooks'
import type { LinkStatus } from '../mixer/mixer-controller'
import { useStatusText } from './use-status-text'

const STATUS_LABEL: Record<LinkStatus, string> = {
  connected: 'Yhdistetty',
  connecting: 'Yhdistetään',
  disconnected: 'Ei yhteyttä',
}

/** Yhteyden tila pienenä pallona. */
export function StatusDot() {
  const { status } = useMixerSnapshot()
  return (
    <span
      className={`status-dot status-${status}`}
      role="img"
      aria-label={`Yhteyden tila: ${STATUS_LABEL[status]}`}
      title={STATUS_LABEL[status]}
    />
  )
}

/** Näytön yläpalkki: otsikko vasemmalla, oikealla valinnainen toiminto ja tilapallo. */
export function Header({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="header">
      <h1 className="header-title">{title}</h1>
      {right}
      <StatusDot />
    </header>
  )
}

interface ButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
  /** Pieni toimintonappi (esim. otsikkopalkissa). */
  small?: boolean
}

export function Button({ label, onClick, disabled, small }: ButtonProps) {
  return (
    <button type="button" className={small ? 'button button-small' : 'button'} disabled={disabled} onClick={onClick}>
      {label}
    </button>
  )
}

/**
 * Näytetään, kun yhteyttä ei ole: kertoo tilanteen ja antaa keskeyttää
 * uudelleenyhdistämisen tai käynnistää sen uudelleen.
 */
export function ConnectionBanner() {
  const { controller } = useMixer()
  const { status, paused, address } = useMixerSnapshot()
  const text = useStatusText()
  if (status === 'connected') return null

  return (
    <div className="banner" role="status">
      <p>
        {text} ({address})
      </p>
      <Button label={paused ? 'Yhdistä' : 'Keskeytä'} onClick={() => (paused ? controller.start() : controller.stop())} />
    </div>
  )
}
