import { useEffect, useState, type ReactNode } from 'react'

import { loadSettings, saveAddress, saveAux } from '../storage/settings'
import { MixerController } from './mixer-controller'
import { MixerContext, type MixerContextValue } from './mixer-hooks'

export function MixerProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadSettings)
  const [controller] = useState(() => new MixerController(initial.address))
  const [aux, setAux] = useState(initial.aux)

  // Yhdistä käynnistyessä.
  useEffect(() => {
    controller.start()
    return () => controller.stop()
  }, [controller])

  // Tarkista yhteys, kun sivu tulee taas näkyviin.
  useEffect(() => {
    let hiddenSince: number | null = null
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenSince ??= Date.now()
      } else {
        const away = hiddenSince === null ? 0 : Date.now() - hiddenSince
        hiddenSince = null
        controller.resume(away)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [controller])

  const value: MixerContextValue = {
    controller,
    aux,
    selectAux: (next) => {
      setAux(next)
      saveAux(next)
    },
    changeAddress: (address) => {
      controller.setAddress(address)
      controller.start()
      saveAddress(address)
    },
  }

  return <MixerContext value={value}>{children}</MixerContext>
}
