const LOCALE = 'en-ZA'
const TIME_ZONE = 'Africa/Johannesburg'

// Making a formatter is slow on phones, so each set of options is made once and reused.
const formatters = new Map()
function formatter(Kind, options) {
  const key = `${Kind.name}:${JSON.stringify(options)}`
  if (!formatters.has(key)) formatters.set(key, new Kind(LOCALE, options))
  return formatters.get(key)
}

function toDate(value) {
  if (value === null || value === undefined || value === '') return new Date(Number.NaN)
  if (value instanceof Date) return value
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00+02:00`)
  }
  return new Date(value)
}

export function formatDate(value, options = {}) {
  const date = toDate(value)
  if (Number.isNaN(date.getTime())) throw new RangeError('A valid date is required.')
  return formatter(Intl.DateTimeFormat, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TIME_ZONE,
    ...options,
  }).format(date)
}

export function formatTime(value, options = {}) {
  const date = toDate(value)
  if (Number.isNaN(date.getTime())) throw new RangeError('A valid date is required.')
  return formatter(Intl.DateTimeFormat, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TIME_ZONE,
    ...options,
  }).format(date)
}

export function formatCurrency(value, options = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError('A finite amount is required.')
  }
  return formatter(Intl.NumberFormat, {
    style: 'currency',
    currency: 'ZAR',
    maximumFractionDigits: 0,
    ...options,
  }).format(value)
}

/** 1540 as "1 540", the way South Africans write it. */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError('A finite number is required.')
  }
  return formatter(Intl.NumberFormat, {}).format(value)
}
