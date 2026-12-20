# The foundation's API

The website's backend. It answers what `docs/api-contract.md` describes: accounts (sections 1 to 5), published content (section 6), nominations with staff decisions (section 7), and publishing, staff accounts and the audit log (section 11). `docs/backend-security-plan.md` says why each control is there.

| Part | What we use |
| --- | --- |
| Language | TypeScript on Node.js 22+ |
| Web server | Fastify, with `@fastify/cookie` and `@fastify/rate-limit` |
| Database | PostgreSQL through Drizzle ORM. In development and tests: PGlite, a PostgreSQL that runs inside Node, so nothing else needs installing |
| Passwords | Argon2id (`argon2`), plus an optional check against breached passwords (Have I Been Pwned, which only ever receives the first 5 characters of a hash) |
| Staff two-step sign-in | Authenticator apps (TOTP, `otplib`), secrets encrypted with AES-256-GCM, 8 recovery codes stored as hashes |
| Emails | An outbox table and a worker in the same process. `console` prints them; `resend` sends them through resend.com |
| Checks | Zod for settings; the shared rules in `../shared/accountRules.js` and `../shared/nominationRules.js` for requests, the same files the website uses |

## Running it

```bash
npm install
npm run setup      # once: makes backend/.env with a new DATA_ENCRYPTION_KEY
npm run dev        # http://127.0.0.1:8787/api/v1, restarting when the code changes
```

Or start the API and the website together with `npm run dev` in the project folder (see the main README). Emails, with their links, print in this terminal.

PGlite keeps the database in `backend/.data/pglite`. Delete that folder to start again with an empty one.

## Jobs run by hand

**Stop the API first.** PGlite lets only one program open the database at a time. (With PostgreSQL, `DATABASE_URL` set, there's no need.)

```bash
# A staff member: verified, no password yet. They get an email to choose one (24 hours),
# and set up their authenticator app the first time they sign in.
npm run staff:add -- --email person@example.org --name "Full Name" --roles administrator

# Roles, comma-separated: content_editor, awards_officer, independent_reviewer,
# results_officer, approver, administrator, auditor

# Someone who already has an account keeps it and gets the roles as well.

# For an only administrator who has lost their phone and recovery codes.
npm run staff:reset-two-step -- --email person@example.org

# When nominations are open (times are UTC unless given, e.g. 2027-02-28T23:59:00+02:00).
npm run nominations:window -- --opens 2027-01-10 --closes 2027-02-28T23:59:00+02:00
npm run nominations:window -- --close
```

In development the staff email's link prints in the terminal too, so the first administrator can be added without email working. The staff email itself goes out the next time the API runs.

## Sending real emails (Resend)

In development the API prints emails in its terminal (`EMAIL_TRANSPORT=console`). To send them for real through resend.com:

1. Make a Resend account, then an API key at resend.com/api-keys ("Sending access" is enough).
2. In `backend/.env` (never in the website's `VITE_*` settings, never committed):

   ```
   EMAIL_TRANSPORT=resend
   RESEND_API_KEY=re_…
   EMAIL_FROM=Nqobizitha Foundation <onboarding@resend.dev>
   ```

   `onboarding@resend.dev` is Resend's address for testing: it only delivers to the address your Resend account was made with. To email anyone else, verify a domain the foundation owns at resend.com/domains (Resend lists the DNS records to add), and use an address on it, such as `Nqobizitha Foundation <no-reply@yourdomain>`.
3. `npm run email:test -- --to you@example.org` sends one email straight away. Then restart the API.

Each email has a plain-text and a simple HTML version (the link as a button; no images or tracking). If Resend refuses one (an unverified domain, a wrong key), the API's terminal says why and it tries again later, up to 5 times. Links in emails start with `SITE_URL`: `http://localhost:5173` while developing, so they only open on the computer running the website.

## Checks

```bash
npm run check      # typecheck, tests, build, dependency audit (fails on high or worse)
```

The tests (`test/`) start the API in memory with an empty PGlite database for each test and a clock they can move forward. They cover joining, confirming, signing in, the limits, sessions running out, two-step sign-in, recovery codes, password reset and change, closing an account, nominations, staff decisions, publishing, photos, staff accounts, roles, the audit log being append-only and the email outbox.

`npm audit` lists four moderate advisories, all in `drizzle-kit`, which only runs while making migrations and never in the API. They don't fail the check.

## Changing the database

Edit `src/db/schema.ts`, then `npm run db:generate` to write a migration into `drizzle/`. The API applies new migrations when it starts. `drizzle/0001_audit_log_append_only.sql` was written by hand: keep it.

## Going live

`docs/deploy-cloudflare-railway.md` has the steps for Railway, with the website on Cloudflare; `docs/deploy-render.md` has them for Render. On any host:

- `NODE_ENV=production`. The API refuses to start without `DATABASE_URL`, an `https://` `SITE_URL` and a real email transport. The cookie becomes `__Host-session`, `Secure`.
- `npm ci --include=dev && npm run build`, then `npm start` (runs `dist/server.js`; keep `drizzle/` next to `dist/`). Jobs run with `node dist/cli.js <job>`.
- Put it behind the website's own address at `/api/v1` and set `TRUST_PROXY` to the number of proxies in front of it, so limits per IP address see the real address. Behind the Cloudflare Worker, set `PROXY_SECRET` instead: the API then answers only the Worker and takes the address from it.
- Keep `DATA_ENCRYPTION_KEY` in the host's secret store. Losing it means every staff member sets up their app again.
- Run one copy of the API: the email worker and the per-IP limits live in its memory. More copies need the worker moved out and a shared store for the limits.
- Back up the database, and test restoring it (security plan, section 15).

Once an hour the API deletes sessions and links that have run out, emails older than 30 days, and uploaded photos nothing has used for a week (`src/cleanup.ts`).

In production a change needs two people: whoever worked on a draft can't approve it (`CONTENT_NEEDS_TWO_PEOPLE`). So add at least two staff members, one of them an approver.

Not built yet (the website still shows practice versions): voting and payments, contact messages. The contract describes each.
