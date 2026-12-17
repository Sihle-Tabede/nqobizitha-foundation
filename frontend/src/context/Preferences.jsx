import { createContext, useContext, useEffect, useState } from 'react'
import { uiStrings } from '../content/ui-strings'
import { readStorage, writeStorage } from '../lib/storage'

const PreferencesContext = createContext(null)

/** Low-data mode as saved in this browser, or the browser's own data saver if nothing is saved. */
export function prefersLowData() {
  const saved = readStorage('nqobizitha-low-data', {
    fallback: null,
    decode: value => value,
    validate: value => value === 'true' || value === 'false',
  }).value
  if (saved !== null) return saved === 'true'
  return typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData)
}

export function PreferencesProvider({ children }) {
  const [lowData, setLowData] = useState(prefersLowData)
  const [storageWarning, setStorageWarning] = useState('')

  useEffect(() => {
    const result = writeStorage('nqobizitha-low-data', String(lowData), {
      encode: value => value,
    })
    setStorageWarning(result.ok ? '' : uiStrings.storage.unavailable)
  }, [lowData])

  return (
    <PreferencesContext.Provider value={{ lowData, setLowData, storageWarning }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const context = useContext(PreferencesContext)
  if (!context) throw new Error('usePreferences requires PreferencesProvider')
  return context
}
