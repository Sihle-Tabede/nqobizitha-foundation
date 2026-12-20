/*
 * Counts requests per address, for the limits. The general limit counts in memory: it only
 * slows down floods. A route with its own limit (signing in, emails, uploads) counts in the
 * database, so the count holds when the host runs several copies of the API or restarts it.
 */
import type { FastifyRateLimitStore, RateLimitOptions } from '@fastify/rate-limit'
import { sql } from 'drizzle-orm'
import type { Db } from './db/postgres.js'
import { rateLimits } from './db/schema.js'

type Counted = (error: Error | null, result?: { current: number; ttl: number }) => void

/** Adds one to the count, starting again once its time is up. One statement, so none are missed. */
export async function countRequest(db: Db, key: string, timeWindow: number, now: Date) {
  const until = new Date(now.getTime() + timeWindow)
  const over = sql`${rateLimits.resetsAt} <= ${now.toISOString()}::timestamptz`
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetsAt: until })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${over} then 1 else ${rateLimits.count} + 1 end`,
        resetsAt: sql`case when ${over} then ${until.toISOString()}::timestamptz else ${rateLimits.resetsAt} end`,
      },
    })
    .returning()
  return { current: row!.count, ttl: row!.resetsAt.getTime() - now.getTime() }
}

export function limitStore(db: Db, now: () => Date) {
  class InDatabase {
    constructor(private route: string) {}
    incr(address: string, done: Counted, timeWindow: number) {
      countRequest(db, `${this.route} ${address}`, timeWindow, now()).then(
        result => done(null, result),
        (error: Error) => done(error),
      )
    }
    child() {
      return this
    }
  }
  return class InMemory {
    private counts = new Map<string, { current: number; resetsAt: number }>()
    incr(address: string, done: Counted, timeWindow: number) {
      const at = now().getTime()
      // Keeps the map small: forget who has run out, once there are many.
      if (this.counts.size > 5000) for (const [key, { resetsAt }] of this.counts) if (resetsAt <= at) this.counts.delete(key)
      let count = this.counts.get(address)
      if (!count || count.resetsAt <= at) this.counts.set(address, (count = { current: 0, resetsAt: at + timeWindow }))
      count.current += 1
      done(null, { current: count.current, ttl: count.resetsAt - at })
    }
    child({ routeInfo }: RateLimitOptions & { routeInfo: { method: unknown; url?: string } }) {
      return new InDatabase(`${routeInfo.method} ${routeInfo.url}`)
    }
  } as unknown as new () => FastifyRateLimitStore
}
