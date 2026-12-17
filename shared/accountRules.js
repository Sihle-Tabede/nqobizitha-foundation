/*
 * The rules every account form follows. The sign-up, reset and account pages check them
 * before sending anything, and the server must check exactly the same rules again
 * (docs/api-contract.md). The website (frontend/) and the API (backend/) both import this file, so the two never disagree.
 * Keep it free of browser-only and build-only code.
 */

export const NAME_MAX = 80
export const EMAIL_MAX = 254
// No rules about capitals, numbers or symbols: length is what makes a password hard to guess.
export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 128
export const CODE_LENGTH = 6

// Something, an @, something, a dot, something. The real check is the email we send.
const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const normaliseEmail = email =>
  String(email ?? '')
    .trim()
    .toLowerCase()

/** Returns an error code for the field, or '' when it is fine. */
export function checkName(name) {
  const value = String(name ?? '').trim()
  if (!value) return 'missing'
  if (value.length > NAME_MAX) return 'too_long'
  return ''
}

export function checkEmail(email) {
  const value = normaliseEmail(email)
  if (!value) return 'missing'
  if (value.length > EMAIL_MAX || !emailShape.test(value)) return 'invalid'
  return ''
}

export function checkNewPassword(password) {
  const value = String(password ?? '')
  if (!value) return 'missing'
  if ([...value].length < PASSWORD_MIN) return 'too_short'
  if ([...value].length > PASSWORD_MAX) return 'too_long'
  // One character over and over ("aaaaaaaaaaaa") is the same as no password.
  if (new Set(value).size < 4) return 'too_common'
  return ''
}

/** Six digits, ignoring spaces people type to split the code in two. */
export const cleanCode = code => String(code ?? '').replace(/\s+/g, '')
export const looksLikeCode = code => new RegExp(`^\\d{${CODE_LENGTH}}$`).test(cleanCode(code))
