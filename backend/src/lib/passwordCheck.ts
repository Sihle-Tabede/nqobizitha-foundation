import { createHash } from 'node:crypto'
// The same rules the website checks before sending anything.
import { checkNewPassword } from '../../../shared/accountRules.js'

// Passwords people choose most often, refused even without the breach check.
const common = new Set([
  'password1234',
  'password12345',
  'password123456',
  '123456789012',
  '1234567890123',
  'qwertyuiopas',
  'qwerty123456',
  'iloveyou1234',
  'nqobizitha123',
  'letmein12345',
])

/** Asks Have I Been Pwned whether the password appeared in a breach. Never sends the password. */
async function breached(password: string) {
  const hash = createHash('sha1').update(password).digest('hex').toUpperCase()
  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) return false
    const body = await response.text()
    return body.split('\n').some(line => {
      const [suffix, count] = line.trim().split(':')
      return suffix === hash.slice(5) && Number(count) > 0
    })
  } catch {
    // If the service is down, the length and common-password rules still apply.
    return false
  }
}

/** The field code for a new password ('' when fine), as docs/api-contract.md lists them. */
export async function newPasswordProblem(password: unknown, { checkBreaches }: { checkBreaches: boolean }) {
  const value = typeof password === 'string' ? password : ''
  const problem = checkNewPassword(value)
  if (problem) return problem
  if (common.has(value.toLowerCase())) return 'too_common'
  if (checkBreaches && (await breached(value))) return 'too_common'
  return ''
}
