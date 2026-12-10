/**
 * Pieni hash-reititin. Näkymät ovat selaimen historiassa, joten selaimen
 * takaisin-ele palaa edelliseen näkymään (esim. säätönäkymästä kanavalistaan).
 *
 * Käynnistyessä historia nollataan aina kanavalistaan, joten säätönäkymän
 * alla on aina kanavalista eikä takaisin-ele sulje sovellusta kesken säädön.
 */
import { useSyncExternalStore } from 'react'

export type Route =
  | { name: 'list' }
  | { name: 'channel'; id: string }
  | { name: 'settings' }
  | { name: 'select-aux' }

interface HistoryState {
  /** Montako näkymää kanavalistan päällä ollaan. */
  depth: number
}

function toHash(route: Route): string {
  switch (route.name) {
    case 'list':
      return '#/'
    case 'channel':
      return `#/kanava/${encodeURIComponent(route.id)}`
    case 'settings':
      return '#/asetukset'
    case 'select-aux':
      return '#/valitse-monitori'
  }
}

function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '')
  const channel = /^\/kanava\/([^/]+)$/.exec(path)
  if (channel) return { name: 'channel', id: decodeURIComponent(channel[1]) }
  if (path === '/asetukset') return { name: 'settings' }
  if (path === '/valitse-monitori') return { name: 'select-aux' }
  return { name: 'list' }
}

function depth(): number {
  return (history.state as HistoryState | null)?.depth ?? 0
}

const listeners = new Set<() => void>()
let current: Route = { name: 'list' }

/**
 * Poistaa fokuksen esim. osoitekentästä. Muuten puhelimen näppäimistö ja sen
 * aiheuttama vieritys jäävät voimaan uuteen näkymään, ja ensimmäinen napautus
 * kuluu näppäimistön sulkemiseen.
 */
export function blurActiveElement() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

function emit() {
  blurActiveElement()
  current = parseHash(location.hash)
  listeners.forEach((l) => l())
}

/** Kutsutaan kerran ennen ensimmäistä renderöintiä. */
export function initRouter() {
  history.replaceState({ depth: 0 } satisfies HistoryState, '', toHash({ name: 'list' }))
  current = { name: 'list' }
  window.addEventListener('popstate', emit)
}

export function navigate(route: Route) {
  history.pushState({ depth: depth() + 1 } satisfies HistoryState, '', toHash(route))
  emit()
}

export function replace(route: Route) {
  history.replaceState({ depth: depth() } satisfies HistoryState, '', toHash(route))
  emit()
}

/** Edelliseen näkymään. Jos edellistä ei ole, kanavalistaan. */
export function goBack() {
  if (depth() > 0) history.back()
  else replace({ name: 'list' })
}

/** Takaisin kanavalistaan purkaen välissä olevat näkymät historiasta. */
export function backToList() {
  const d = depth()
  if (d > 0) history.go(-d)
  else replace({ name: 'list' })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getRoute() {
  return current
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, getRoute)
}
