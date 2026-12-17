/*
 * The rules a nomination follows (docs/api-contract.md, section 7). The form in
 * src/pages/Nominate.jsx uses the same limits; the API in backend/ checks
 * them again with checkNomination. Keep it free of browser-only and build-only code.
 */
export const NOMINATION_LIMITS = Object.freeze({
  nomineeName: [3, 100],
  nomineeCommunity: [2, 100],
  nomineeRole: [3, 120],
  reason: [40, 600],
})

export const NOMINATION_FIELDS = [
  'categoryNumber',
  'nominating',
  'nomineeName',
  'nomineeCommunity',
  'nomineeRole',
  'reason',
  'requirementsConfirmed',
  'agreesToReview',
]

function lengthProblem(value, [min, max]) {
  const length = typeof value === 'string' ? value.trim().length : 0
  if (!length) return 'missing'
  if (length < min) return 'too_short'
  if (length > max) return 'too_long'
  return ''
}

/**
 * Field codes for a nomination ('' when a field is fine).
 * @param {object} values The nomination as sent.
 * @param {{requirements: string[]} | undefined} category The category it names, if it exists.
 */
export function checkNomination(values, category) {
  const confirmed = Array.isArray(values.requirementsConfirmed) ? values.requirementsConfirmed : []
  const allConfirmed = Boolean(
    category?.requirements.every((_, index) => confirmed.includes(index)),
  )
  return {
    categoryNumber: values.categoryNumber === undefined ? 'missing' : category ? '' : 'invalid',
    nominating: values.nominating === 'other' || values.nominating === 'self' ? '' : 'invalid',
    nomineeName: lengthProblem(values.nomineeName, NOMINATION_LIMITS.nomineeName),
    nomineeCommunity: lengthProblem(values.nomineeCommunity, NOMINATION_LIMITS.nomineeCommunity),
    nomineeRole: lengthProblem(values.nomineeRole, NOMINATION_LIMITS.nomineeRole),
    reason: lengthProblem(values.reason, NOMINATION_LIMITS.reason),
    requirementsConfirmed: !category || allConfirmed ? '' : 'missing',
    agreesToReview: values.agreesToReview === true ? '' : 'missing',
  }
}

/** Whether nominations are open at `at` (milliseconds), by the window the API gives. */
export const windowIsOpen = (window, at) =>
  Boolean(window?.opensAt && window?.closesAt) &&
  Date.parse(window.opensAt) <= at &&
  at < Date.parse(window.closesAt)
