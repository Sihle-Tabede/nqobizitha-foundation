/*
 * The accounts calls, one for each endpoint in docs/api-contract.md, and what we say when
 * one goes wrong. Pages use these; the sign-in state itself lives in src/context/Auth.jsx.
 */
import { api } from './api'
import { PASSWORD_MIN } from '@shared/accountRules.js'

const post = (path, body) => api(path, { method: 'POST', body })

export const getSession = () => api('/session')
export const signIn = (email, password) => post('/auth/sign-in', { email, password })
export const verifyCode = code => post('/auth/mfa/verify', { code })
export const verifyRecoveryCode = recoveryCode => post('/auth/mfa/verify', { recoveryCode })
export const confirmAppSetup = code => post('/auth/mfa/setup/confirm', { code })
export const signUp = ({ name, email, password }) =>
  post('/auth/sign-up', { name, email, password, acceptPrivacyNotice: true })
export const resendConfirmation = email => post('/auth/verify-email/resend', { email })
export const confirmEmail = token => post('/auth/verify-email', { token })
export const askForPasswordLink = email => post('/auth/password/forgot', { email })
export const chooseNewPassword = (token, password) =>
  post('/auth/password/reset', { token, password })
export const signOut = () => post('/auth/sign-out')
export const signOutEverywhere = () => post('/auth/sign-out-everywhere')
export const updateName = name => api('/account', { method: 'PATCH', body: { name } })
export const changePassword = (currentPassword, newPassword) =>
  post('/account/password', { currentPassword, newPassword })
export const closeAccount = password => post('/account/close', { password })

// Nominations (section 7 of the contract).
export const getNominationWindow = () => api('/nominations/window')
/** `key` stays the same when the same nomination is sent again, so it is only saved once. */
export const sendNomination = (nomination, key) =>
  api('/nominations', { method: 'POST', body: nomination, headers: { 'Idempotency-Key': key } })
export const myNominations = () => api('/nominations/mine')
export const withdrawNomination = id => post(`/nominations/${encodeURIComponent(id)}/withdraw`)

/** A new key for one nomination. */
export function newRequestKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

const minutes = seconds => {
  const count = Math.max(1, Math.ceil((seconds ?? 60) / 60))
  return count === 1 ? 'a minute' : `${count} minutes`
}

/** What to say when a request fails for a reason other than a field that needs fixing. */
export function problemMessage(error) {
  switch (error?.code) {
    case 'invalid_credentials':
      return 'The email address or password isn’t right. Check both and try again.'
    case 'email_not_verified':
      return 'Please confirm your email address first. Open the link we sent you, or ask for a new one below.'
    case 'rate_limited':
      return `That’s too many tries for now. Wait ${minutes(error.retryAfterSeconds)}, then try again.`
    case 'invalid_code':
      return 'That code isn’t right. Codes change every 30 seconds, so type the newest one.'
    case 'mfa_expired':
      return 'For your safety we stopped after a few minutes or a few wrong codes. Please sign in again.'
    case 'link_expired':
      return 'This link has run out or has already been used. Ask for a new one.'
    case 'session_expired':
    case 'not_signed_in':
      return 'You’ve been signed out. Please sign in again.'
    case 'network':
    case 'timeout':
      return 'We can’t reach our accounts service. Check your connection and try again.'
    case 'nominations_closed':
      return 'Nominations have closed, so we couldn’t send this one.'
    case 'conflict':
      return 'This changed while you were looking at it. Refresh the page to see where it is now.'
    case 'forbidden':
      return 'Your account can’t do this.'
    case 'csrf_failed':
      return 'Something went wrong. Refresh the page and try again.'
    default:
      return 'Something went wrong on our side. Please try again in a few minutes.'
  }
}

const newPasswordMessages = {
  too_short: `Use at least ${PASSWORD_MIN} characters.`,
  too_long: 'Use 128 characters or fewer.',
  too_common: 'That password is too easy to guess. Try three or four random words.',
  incorrect: 'That isn’t your password.',
}

// What to say under a field, by the field's name and the code the rules or the API gave.
const fieldMessages = {
  name: {
    missing: 'Enter your name.',
    too_long: 'Use 80 characters or fewer.',
  },
  email: {
    missing: 'Enter your email address.',
    invalid: 'Enter an email address like name@example.com.',
  },
  password: { missing: 'Enter a password.', ...newPasswordMessages },
  newPassword: { missing: 'Enter a new password.', ...newPasswordMessages },
  currentPassword: {
    missing: 'Enter your current password.',
    incorrect: 'That isn’t your current password.',
  },
  code: {
    missing: 'Enter the 6-digit code.',
    invalid: 'Enter the 6 digits from your app.',
  },
  recoveryCode: { missing: 'Enter one of your recovery codes.' },
  acceptPrivacyNotice: { missing: 'Tick the box to say you’ve read how we use your details.' },
}

export const fieldMessage = (field, code) =>
  code ? (fieldMessages[field]?.[code] ?? 'Check this answer.') : ''

/** The API's field problems as messages, for the fields this form has. */
export function fieldProblems(error, fields) {
  const found = {}
  for (const field of fields) {
    if (error?.fields?.[field]) found[field] = fieldMessage(field, error.fields[field])
  }
  return found
}
