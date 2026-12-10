import { useEffect } from 'react'

/**
 * Pitää näytön päällä, kun sovellus on auki (Screen Wake Lock API).
 * Selain vapauttaa lukon, kun sivu menee taustalle, joten se pyydetään
 * uudelleen sivun tullessa näkyviin. Ei tee mitään, jos selain ei tue.
 */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return

    let lock: WakeLockSentinel | null = null
    let disposed = false

    const request = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (disposed) next.release().catch(() => {})
        else lock = next
      } catch {
        // Esim. virransäästötila tai ei HTTPS:ää. Näyttö voi silloin sammua.
      }
    }

    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => {})
    }
  }, [])
}

/** Kevyt värähdys. Ei tee mitään, jos selain ei tue (esim. iPhone). */
export function vibrateTap() {
  if ('vibrate' in navigator) navigator.vibrate(15)
}
