/*
 * Emails go into the outbox table inside the request, and a worker sends them a moment
 * later. A request never waits for the email service, and an email that fails is tried
 * again (up to 5 times, waiting longer each time).
 */
import { and, asc, eq, gte, isNull, lte, sql } from 'drizzle-orm'
import type { Config } from './config.js'
import type { Db } from './db/postgres.js'
import { emailOutbox } from './db/schema.js'

export type Email = { to: string; subject: string; text: string; link?: { label: string; path: string } }

const messages = {
  confirm: (name: string, path: string): Omit<Email, 'to'> => ({
    subject: 'Confirm your email address',
    text: `Hello ${name}. Open this link within 24 hours to confirm your email address.`,
    link: { label: 'Confirm my email address', path },
  }),
  alreadyJoined: (): Omit<Email, 'to'> => ({
    subject: 'Someone tried to join with your email address',
    text: 'You already have an account. If this was you, sign in or choose a new password. If it wasn’t, you can ignore this email.',
    link: { label: 'Choose a new password', path: '/forgot-password' },
  }),
  reset: (path: string): Omit<Email, 'to'> => ({
    subject: 'Choose a new password',
    text: 'Someone asked to change the password for your account. If it was you, open this link within an hour. If it wasn’t, ignore this email: your password stays the same.',
    link: { label: 'Choose a new password', path },
  }),
  passwordChanged: (everywhere: boolean): Omit<Email, 'to'> => ({
    subject: 'Your password has changed',
    text: `Your password was changed and you were signed out ${everywhere ? 'everywhere' : 'on your other devices'}. If you didn’t do this, choose a new password now.`,
    link: { label: 'Choose a new password', path: '/forgot-password' },
  }),
  closed: (): Omit<Email, 'to'> => ({
    subject: 'Your account is closed',
    text: 'We’ve closed your account and deleted your name, email address and password.',
  }),
  staffWelcome: (name: string, path: string): Omit<Email, 'to'> => ({
    subject: 'You’ve been added to the Nqobizitha admin',
    text: `Hello ${name}. You now have a staff account for the Nqobizitha Foundation website. Open this link within 24 hours to choose your password. The first time you sign in, we’ll ask you to set up an authenticator app.`,
    link: { label: 'Choose my password', path },
  }),
  staffAdded: (name: string): Omit<Email, 'to'> => ({
    subject: 'You’ve been added to the Nqobizitha admin',
    text: `Hello ${name}. Your account can now help look after the Nqobizitha Foundation website. Sign in again with the same password. If you haven’t set up an authenticator app yet, we’ll ask you to.`,
    link: { label: 'Sign in', path: '/sign-in' },
  }),
  nominationReceived: (reference: string, nominee: string): Omit<Email, 'to'> => ({
    subject: `We’ve received your nomination (${reference})`,
    text: `Thank you for nominating ${nominee}. Your reference is ${reference}. We’ll let you know when it has been looked at. You can see it, or withdraw it, on your account page.`,
    link: { label: 'Go to my account', path: '/account' },
  }),
}
export { messages as emails }

/** Puts an email in the outbox. Call it with the request's transaction, so both happen or neither. */
export async function queueEmail(db: Db, to: string, email: Omit<Email, 'to'>, now: Date) {
  await db.insert(emailOutbox).values({
    to,
    subject: email.subject,
    text: email.text,
    linkLabel: email.link?.label ?? null,
    linkUrl: email.link?.path ?? null,
    createdAt: now,
    sendAfter: now,
  })
}

/** How many emails went to this address in the last hour, for the per-address limit. */
export async function recentEmailsTo(db: Db, to: string, now: Date) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(emailOutbox)
    .where(and(eq(emailOutbox.to, to), gte(emailOutbox.createdAt, new Date(now.getTime() - 3600_000))))
  return row?.count ?? 0
}

export type OutgoingEmail = {
  to: string
  subject: string
  text: string
  html?: string
  /** The same key for every try of one email, so a retry never sends it twice. */
  key?: string
}
export type Sender = (email: OutgoingEmail) => Promise<void>

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)

/** A plain HTML version: the words, the link as a button, our name. No images or tracking. */
export function emailHtml(text: string, link?: { label: string; url: string }) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map(part => `<p style="margin:0 0 16px">${escapeHtml(part).replace(/\n/g, '<br>')}</p>`)
    .join('')
  const button = link
    ? `<p style="margin:24px 0"><a href="${escapeHtml(link.url)}" style="background:#1f3a2b;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">${escapeHtml(link.label)}</a></p><p style="margin:0 0 16px;font-size:14px;color:#555555">Or copy this address into your browser:<br>${escapeHtml(link.url)}</p>`
    : ''
  return `<!doctype html><html><body style="margin:0;padding:24px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1a1a1a;background:#ffffff"><div style="max-width:560px">${paragraphs}${button}<p style="margin:24px 0 0;color:#555555">Nqobizitha Foundation</p></div></body></html>`
}

export function makeSender(config: Config, log: (line: string) => void): Sender {
  if (config.EMAIL_TRANSPORT === 'resend') {
    return async email => {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          ...(email.key ? { 'Idempotency-Key': email.key } : {}),
        },
        body: JSON.stringify({
          from: config.EMAIL_FROM,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          ...(email.html ? { html: email.html } : {}),
        }),
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) {
        // Resend says what's wrong (an unverified domain, a wrong key), which is worth keeping.
        const answer = (await response.json().catch(() => null)) as { name?: string; message?: string } | null
        const why = [answer?.name, answer?.message].filter(Boolean).join(': ')
        throw new Error(`Resend answered ${response.status}${why ? ` (${why})` : ''}`)
      }
    }
  }
  // Development: print it, link and all, so it can be opened from the terminal.
  return async email => log(`\n  Email to ${email.to}: ${email.subject}\n  ${email.text.replace(/\n/g, '\n  ')}\n`)
}

/** Sends what is waiting. Returns how many were sent. */
export async function sendWaiting(
  db: Db,
  config: Config,
  send: Sender,
  now: Date,
  limit = 20,
  onFailure?: (id: number, why: string) => void,
) {
  const waiting = await db
    .select()
    .from(emailOutbox)
    .where(and(isNull(emailOutbox.sentAt), lte(emailOutbox.sendAfter, now), lte(emailOutbox.attempts, 4)))
    .orderBy(asc(emailOutbox.id))
    .limit(limit)
  let sent = 0
  for (const email of waiting) {
    const url = email.linkUrl ? `${config.SITE_URL}${email.linkUrl}` : ''
    const link = url ? `\n\n${email.linkLabel}: ${url}` : ''
    try {
      await send({
        to: email.to,
        subject: email.subject,
        text: `${email.text}${link}\n\nNqobizitha Foundation`,
        html: emailHtml(email.text, url ? { label: email.linkLabel ?? url, url } : undefined),
        key: `outbox-${email.id}-${email.createdAt.getTime()}`,
      })
      await db.update(emailOutbox).set({ sentAt: now, attempts: email.attempts + 1 }).where(eq(emailOutbox.id, email.id))
      sent += 1
    } catch (error) {
      onFailure?.(email.id, (error as Error).message)
      const wait = 60_000 * 2 ** email.attempts
      await db
        .update(emailOutbox)
        .set({
          attempts: email.attempts + 1,
          lastError: String((error as Error).message).slice(0, 300),
          sendAfter: new Date(now.getTime() + wait),
        })
        .where(eq(emailOutbox.id, email.id))
    }
  }
  return sent
}
