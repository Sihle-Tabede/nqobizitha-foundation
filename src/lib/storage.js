function resolveStorage(area, injectedStorage) {
  if (injectedStorage) return injectedStorage
  if (typeof window === 'undefined') return null
  return area === 'session' ? window.sessionStorage : window.localStorage
}

export function readStorage(
  key,
  { area = 'local', fallback = null, decode = JSON.parse, validate = () => true, storage } = {},
) {
  try {
    const store = resolveStorage(area, storage)
    if (!store) return { value: fallback, error: 'Browser storage is unavailable.' }
    const raw = store.getItem(key)
    if (raw === null) return { value: fallback, error: null }
    const value = decode(raw)
    if (!validate(value)) {
      return { value: fallback, error: 'Stored data failed validation.' }
    }
    return { value, error: null }
  } catch {
    return { value: fallback, error: 'Stored data could not be read.' }
  }
}

export function writeStorage(
  key,
  value,
  { area = 'local', encode = JSON.stringify, maxLength, storage } = {},
) {
  try {
    const store = resolveStorage(area, storage)
    if (!store) return { ok: false, error: 'Browser storage is unavailable.' }
    const serialized = encode(value)
    if (typeof serialized !== 'string') {
      return { ok: false, error: 'Data could not be serialised for storage.' }
    }
    if (maxLength !== undefined && serialized.length > maxLength) {
      return { ok: false, error: 'Stored data exceeds the allowed size.' }
    }
    store.setItem(key, serialized)
    return { ok: true, error: null }
  } catch {
    return { ok: false, error: 'Browser storage could not save the data.' }
  }
}

export function removeStorage(key, { area = 'local', storage } = {}) {
  try {
    const store = resolveStorage(area, storage)
    if (!store) return { ok: false, error: 'Browser storage is unavailable.' }
    store.removeItem(key)
    return { ok: true, error: null }
  } catch {
    return { ok: false, error: 'Browser storage could not remove the data.' }
  }
}
