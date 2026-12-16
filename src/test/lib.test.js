import { describe, expect, it, vi } from 'vitest'
import { formatCurrency, formatDate, formatTime } from '../lib/format'
import { readStorage, removeStorage, writeStorage } from '../lib/storage'

describe('shared formatters', () => {
  it('formats calendar dates in the configured South African locale', () => {
    expect(formatDate('2026-12-14')).toBe('14 Dec 2026')
  })

  it('uses 24-hour time and ZAR currency', () => {
    expect(formatTime('2026-12-14T13:05:00+02:00')).toBe('13:05')
    expect(formatCurrency(300000)).toContain('R')
    expect(formatCurrency(300000)).toContain('300')
  })
})

describe('browser storage helpers', () => {
  it('validates decoded values and returns the fallback for invalid data', () => {
    const storage = { getItem: () => '{"enabled":"yes"}' }
    const result = readStorage('preference', {
      storage,
      fallback: false,
      validate: value => typeof value.enabled === 'boolean',
    })
    expect(result.value).toBe(false)
    expect(result.error).toMatch(/validation/i)
  })

  it('reports read and write failures without throwing', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readStorage('key', { storage, fallback: 'default' }).value).toBe('default')
    expect(writeStorage('key', { value: 1 }, { storage }).ok).toBe(false)
    expect(removeStorage('key', { storage }).ok).toBe(false)
  })

  it('enforces a size limit before writing', () => {
    const setItem = vi.fn()
    const result = writeStorage(
      'key',
      { text: 'too long' },
      {
        storage: { setItem },
        maxLength: 4,
      },
    )
    expect(result.ok).toBe(false)
    expect(setItem).not.toHaveBeenCalled()
  })
})
