/*
 * The database. `npm run db:generate` turns changes here into a new migration in
 * backend/drizzle/, which the server applies when it starts.
 */
import { sql } from 'drizzle-orm'
import {
  bigint,
  bigserial,
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

const bytes = customType<{ data: Buffer }>({ dataType: () => 'bytea' })
const time = (name: string) => timestamp(name, { withTimezone: true })

export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  // Trimmed and lower-cased.
  email: text('email').notNull().unique(),
  emailVerifiedAt: time('email_verified_at'),
  // Argon2id. Empty for a new staff member until they choose a password.
  passwordHash: text('password_hash'),
  roles: text('roles').array().notNull().default(sql`'{member}'`),
  // Encrypted (AES-256-GCM, DATA_ENCRYPTION_KEY). Empty until the app is set up.
  totpSecret: text('totp_secret'),
  // The last code step used, so a code works once.
  totpLastStep: bigint('totp_last_step', { mode: 'number' }),
  // SHA-256 of each unused recovery code.
  recoveryCodes: text('recovery_codes').array().notNull().default(sql`'{}'`),
  privacyAcceptedAt: time('privacy_accepted_at'),
  privacyVersion: text('privacy_version'),
  // False for a staff account an administrator has switched off.
  active: boolean('active').notNull().default(true),
  createdAt: time('created_at').notNull().defaultNow(),
})

export const sessions = pgTable(
  'sessions',
  {
    // SHA-256 of the cookie's value: a copy of this table can't be used to sign in.
    idHash: text('id_hash').primaryKey(),
    accountId: text('account_id').references(() => accounts.id, { onDelete: 'cascade' }),
    // visitor, mfa (code step), mfa_setup (first code step) or signed_in.
    stage: text('stage').notNull(),
    csrfToken: text('csrf_token').notNull(),
    // Encrypted, while a staff member sets up their app.
    pendingTotpSecret: text('pending_totp_secret'),
    wrongCodes: integer('wrong_codes').notNull().default(0),
    createdAt: time('created_at').notNull(),
    lastSeenAt: time('last_seen_at').notNull(),
  },
  table => [index('sessions_account').on(table.accountId)],
)

// Links in emails: confirm an address, choose a password.
export const emailTokens = pgTable('email_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  kind: text('kind').notNull(),
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  expiresAt: time('expires_at').notNull(),
})

// Wrong passwords, for the limits: per email address at sign-in, and "account:<id>" when a
// signed-in person types their own password.
export const signInFailures = pgTable('sign_in_failures', {
  email: text('email').primaryKey(),
  count: integer('count').notNull(),
  firstAt: time('first_at').notNull(),
})

// How often an address used a route with a limit of its own (src/limits.ts).
export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  resetsAt: time('resets_at').notNull(),
})

// Append-only: the API never changes or deletes a row.
export const auditLog = pgTable(
  'audit_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    at: time('at').notNull(),
    actorId: text('actor_id'),
    actorRoles: text('actor_roles').array(),
    action: text('action').notNull(),
    target: text('target'),
    detail: jsonb('detail'),
    ip: text('ip'),
  },
  table => [index('audit_at').on(table.at)],
)

// Emails wait here and a worker sends them, so a slow email service never slows a request.
export const emailOutbox = pgTable(
  'email_outbox',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    to: text('to').notNull(),
    subject: text('subject').notNull(),
    text: text('text').notNull(),
    linkLabel: text('link_label'),
    linkUrl: text('link_url'),
    createdAt: time('created_at').notNull(),
    sendAfter: time('send_after').notNull(),
    sentAt: time('sent_at'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
  },
  table => [index('outbox_waiting').on(table.sentAt, table.sendAfter)],
)

export const nominations = pgTable(
  'nominations',
  {
    id: text('id').primaryKey(),
    reference: text('reference').notNull().unique(),
    // Emptied when the person closes their account; the nomination stays.
    accountId: text('account_id').references(() => accounts.id, { onDelete: 'set null' }),
    categoryNumber: integer('category_number').notNull(),
    nominating: text('nominating').notNull(),
    nomineeName: text('nominee_name').notNull(),
    nomineeCommunity: text('nominee_community').notNull(),
    nomineeRole: text('nominee_role').notNull(),
    reason: text('reason').notNull(),
    // received, in_review, accepted, not_accepted, withdrawn
    status: text('status').notNull().default('received'),
    decisionReason: text('decision_reason'),
    decidedBy: text('decided_by'),
    idempotencyKey: text('idempotency_key'),
    createdAt: time('created_at').notNull(),
    updatedAt: time('updated_at').notNull(),
  },
  table => [
    uniqueIndex('nominations_idempotency').on(table.accountId, table.idempotencyKey),
    index('nominations_account').on(table.accountId),
  ],
)

// Small settings staff change, such as when nominations are open.
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: time('updated_at').notNull().defaultNow(),
})

// What staff change on the website (docs/api-contract.md, section 11). The website has its own
// text built in: a row here changes one part of it (the same `id`), adds to it, or hides it.
export const content = pgTable(
  'content',
  {
    module: text('module').notNull(),
    id: text('id').notNull(),
    draft: jsonb('draft').$type<Record<string, string>>(),
    // draft or submitted, while there is a draft.
    draftStatus: text('draft_status'),
    // Everyone who worked on the draft: none of them can approve it.
    draftedBy: text('drafted_by').array().notNull().default(sql`'{}'`),
    // Why an approver sent the draft back.
    note: text('note'),
    published: jsonb('published').$type<Record<string, string>>(),
    publishedAt: time('published_at'),
    // Taken off the website.
    hidden: boolean('hidden').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: time('created_at').notNull(),
    updatedAt: time('updated_at').notNull(),
  },
  table => [primaryKey({ columns: [table.module, table.id] })],
)

// Photos staff upload: made small in their browser first, so they fit in the database.
export const media = pgTable('media', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  data: bytes('data').notNull(),
  uploadedBy: text('uploaded_by'),
  createdAt: time('created_at').notNull(),
})
