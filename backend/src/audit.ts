/*
 * The audit log (security plan, section 13): who did what, when. No passwords, tokens or codes,
 * ever. Rows can only be added (the database refuses changes and deletions).
 */
import type { Db } from './db/postgres.js'
import { auditLog } from './db/schema.js'

export type AuditEntry = {
  action: string
  actor?: { id: string; roles: string[] } | null
  target?: string | null
  detail?: Record<string, unknown>
  ip?: string | null
}

export function audit(db: Db, now: Date, entry: AuditEntry) {
  return db.insert(auditLog).values({
    at: now,
    action: entry.action,
    actorId: entry.actor?.id ?? null,
    actorRoles: entry.actor?.roles ?? null,
    target: entry.target ?? null,
    detail: entry.detail ?? null,
    ip: entry.ip ?? null,
  })
}
