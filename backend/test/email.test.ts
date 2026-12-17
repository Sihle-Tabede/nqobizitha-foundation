import { randomBytes } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readConfig } from '../src/config.js'
import { emailHtml, makeSender } from '../src/email.js'

const key = randomBytes(32).toString('base64')
const resendConfig = () =>
  readConfig({
    NODE_ENV: 'test',
    DATA_ENCRYPTION_KEY: key,
    EMAIL_TRANSPORT: 'resend',
    RESEND_API_KEY: 're_test_123',
    EMAIL_FROM: 'Nqobizitha Foundation <no-reply@mail.example.org>',
  })

afterEach(() => vi.unstubAllGlobals())

describe('sending with Resend', () => {
  it('sends the email with the key, the sender and a key against sending it twice', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ id: 'abc' }), { status: 200 }))
    vi.stubGlobal('fetch', fetch)
    await makeSender(resendConfig(), () => {})({ to: 'a@example.org', subject: 'Hi', text: 'Hello', html: '<p>Hello</p>', key: 'outbox-1' })
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit & { headers: Record<string, string> }]
    expect(url).toBe('https://api.resend.com/emails')
    expect(init.headers.Authorization).toBe('Bearer re_test_123')
    expect(init.headers['Idempotency-Key']).toBe('outbox-1')
    expect(JSON.parse(String(init.body))).toEqual({
      from: 'Nqobizitha Foundation <no-reply@mail.example.org>',
      to: ['a@example.org'],
      subject: 'Hi',
      text: 'Hello',
      html: '<p>Hello</p>',
    })
  })

  it('keeps what Resend said when it refuses', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(JSON.stringify({ name: 'validation_error', message: 'The mail.example.org domain is not verified' }), { status: 403 }),
    )
    await expect(makeSender(resendConfig(), () => {})({ to: 'a@example.org', subject: 'Hi', text: 'Hello' })).rejects.toThrow(
      'Resend answered 403 (validation_error: The mail.example.org domain is not verified)',
    )
  })

  it('won’t start without a key or with the placeholder sender', () => {
    expect(() => readConfig({ DATA_ENCRYPTION_KEY: key, EMAIL_TRANSPORT: 'resend', EMAIL_FROM: 'x <no-reply@mail.example.org>' })).toThrow(/RESEND_API_KEY/)
    expect(() => readConfig({ DATA_ENCRYPTION_KEY: key, EMAIL_TRANSPORT: 'resend', RESEND_API_KEY: 're_1' })).toThrow(/EMAIL_FROM/)
  })
})

describe('the HTML version', () => {
  it('escapes the text and shows the link as a button and as an address', () => {
    const html = emailHtml('Hello <b>you</b>\n\nSecond part', { label: 'Confirm', url: 'https://site.example/verify-email?token=a&b' })
    expect(html).toContain('Hello &lt;b&gt;you&lt;/b&gt;')
    expect(html).toContain('<p style="margin:0 0 16px">Second part</p>')
    expect(html).toContain('href="https://site.example/verify-email?token=a&amp;b"')
    expect(html).not.toContain('<b>')
  })
})
