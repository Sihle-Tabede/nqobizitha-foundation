/*
 * Failures, as docs/api-contract.md lists them: { "error": { "code", "fields"?, "retryAfterSeconds"? } }.
 * Throw an ApiFailure anywhere in a handler; the app turns it into the answer.
 */
export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly extra: { fields?: Record<string, string>; retryAfterSeconds?: number } = {},
  ) {
    super(code)
  }
}

export const fail = (status: number, code: string, extra?: ApiFailure['extra']) =>
  new ApiFailure(status, code, extra)

/** 422 with a code for each field that needs fixing. */
export const invalid = (fields: Record<string, string>) =>
  new ApiFailure(422, 'validation_failed', { fields })

/**
 * The request's JSON object, with only the fields allowed. Anything else is turned away
 * (a `roles` field sent at sign-up, say), as the contract requires.
 */
export function readBody(body: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (body === undefined || body === null) return {}
  if (typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'bad_request')
  const extra = Object.keys(body).filter(key => !allowed.includes(key))
  if (extra.length) throw invalid(Object.fromEntries(extra.map(key => [key, 'unexpected'])))
  return body as Record<string, unknown>
}

export const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** Throws 422 when any field has a problem code. */
export function check(fields: Record<string, string>) {
  const problems = Object.fromEntries(Object.entries(fields).filter(([, code]) => code))
  if (Object.keys(problems).length) throw invalid(problems)
}
