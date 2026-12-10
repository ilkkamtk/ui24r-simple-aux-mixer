import { createContext, use, useSyncExternalStore } from 'react'

import type { MixerController, MixerSnapshot } from './mixer-controller'

export interface MixerContextValue {
  controller: MixerController
  aux: number | null
  selectAux: (aux: number) => void
  changeAddress: (address: string) => void
}

export const MixerContext = createContext<MixerContextValue | null>(null)

export function useMixer(): MixerContextValue {
  const ctx = use(MixerContext)
  if (!ctx) throw new Error('useMixer vaatii MixerProviderin')
  return ctx
}

/** Yhteyden tila ja mikseriltä saatu tila. Päivittyy reaaliajassa. */
export function useMixerSnapshot(): MixerSnapshot {
  const { controller } = useMixer()
  return useSyncExternalStore(controller.subscribe, controller.getSnapshot)
}
