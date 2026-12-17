import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto'
import argon2 from 'argon2'
import { generateSecret, generateURI, verifySync } from 'otplib'

/** 256 random bits, safe in a cookie or a link. */
export const newToken = () => randomBytes(32).toString('base64url')
export const newId = (prefix: string) => `${prefix}_${randomBytes(12).toString('base64url')}`
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

export function sameText(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

/** A reference people can read out: no 0/O or 1/I. */
export function newReference(prefix: string) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const pick = () => Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')
  return `${prefix}-${pick()}-${pick()}`
}

/* Passwords: Argon2id with OWASP's recommended settings. */

const argonOptions = { type: argon2.argon2id as 2, memoryCost: 19456, timeCost: 2, parallelism: 1 }
export const hashPassword = (password: string) =>
  argon2.hash(password.normalize('NFC'), argonOptions)

let decoy: Promise<string> | undefined
/**
 * Checks a password. With no stored hash (no such account) it still does the work, against a
 * throwaway hash, so a wrong email takes as long as a wrong password.
 */
export async function passwordMatches(password: string, hash: string | null | undefined) {
  const stored = hash ?? (await (decoy ??= hashPassword(newToken())))
  try {
    const right = await argon2.verify(stored, String(password).normalize('NFC'))
    return Boolean(hash) && right
  } catch {
    return false
  }
}

/* Secrets kept in the database: AES-256-GCM. */

export function encrypt(text: string, key: Buffer) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return ['v1', iv, cipher.getAuthTag(), data].map(part => (typeof part === 'string' ? part : part.toString('base64'))).join('.')
}

export function decrypt(sealed: string, key: Buffer) {
  const [version, iv, tag, data] = sealed.split('.')
  if (version !== 'v1') throw new Error('Unknown encryption version')
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'))
  decipher.setAuthTag(Buffer.from(tag, 'base64'))
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8')
}

/* Authenticator apps (TOTP): 6 digits, 30-second steps, one step of drift either side. */

export const STEP_SECONDS = 30
export const newAppSecret = () => generateSecret()
export const appUri = (secret: string, email: string) =>
  generateURI({ issuer: 'Nqobizitha Foundation', label: email, secret })

/**
 * The step the code belongs to, or null when it is wrong. A step at or before `usedStep`
 * was used already, so its code is refused.
 */
export function checkAppCode(secret: string, code: string, now: Date, usedStep?: number | null) {
  const result = verifySync({
    secret,
    token: code,
    epoch: Math.floor(now.getTime() / 1000),
    epochTolerance: STEP_SECONDS,
    ...(usedStep !== null && usedStep !== undefined ? { afterTimeStep: usedStep } : {}),
  })
  // The TOTP result carries the step; the type also covers HOTP, which has none.
  return result.valid && 'timeStep' in result ? result.timeStep : null
}

/** Eight recovery codes like a1b2-c3d4-e5f6. Store only their hashes. */
export const newRecoveryCodes = () =>
  Array.from({ length: 8 }, () => randomBytes(6).toString('hex').replace(/(.{4})(?=.)/g, '$1-'))
export const recoveryHash = (code: string) => sha256(code.trim().toLowerCase())
