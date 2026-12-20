import { useCallback, useEffect, useState } from 'react'

/**
 * Something the admin reads from the API: { state: loading | ready | failed, data, reload,
 * setData }. `load` must stay the same function; null means there is nothing to read.
 */
export function useLoaded(load) {
  const [loaded, setLoaded] = useState({ state: load ? 'loading' : 'ready', data: null })

  const reload = useCallback(async () => {
    if (!load) return
    try {
      const data = await load()
      setLoaded({ state: 'ready', data })
    } catch {
      // A list already on the screen stays.
      setLoaded(current => (current.data ? current : { state: 'failed', data: null }))
    }
  }, [load])

  useEffect(() => {
    reload()
  }, [reload])

  const setData = useCallback(
    change => setLoaded(current => ({ ...current, data: change(current.data) })),
    [],
  )
  return { ...loaded, reload, setData }
}
