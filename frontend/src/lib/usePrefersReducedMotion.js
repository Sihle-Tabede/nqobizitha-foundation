import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
const list = () => window.matchMedia?.(query)

function subscribe(notify) {
  const media = list()
  media?.addEventListener('change', notify)
  return () => media?.removeEventListener('change', notify)
}

/** True while the device asks for less motion. For movement that script starts, not CSS. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, () => Boolean(list()?.matches))
}
