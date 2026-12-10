import { useMixerSnapshot } from '../mixer/mixer-hooks'

/** Yhteyden tila tekstinä. */
export function useStatusText(): string {
  const { status, paused } = useMixerSnapshot()
  if (paused) return 'Yhdistäminen keskeytetty'
  if (status === 'connected') return 'Yhdistetty'
  if (status === 'connecting') return 'Yhdistetään…'
  return 'Ei yhteyttä – yritetään uudelleen'
}
