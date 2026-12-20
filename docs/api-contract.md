# API contract

Status: **draft, 16 December 2026.** The API in `backend/` (Node.js, Fastify, PostgreSQL) answers sections 1 to 5 (accounts), section 6 (published content), section 7 (nominations, including staff decisions) and section 11 (publishing, staff accounts and the audit log, but not elections). Its tests are in `backend/test/`, and the website's account tests (`src/test/accounts.test.jsx`) run against it too.

The website calls sections 1 to 5 and 7. Sections 6 and 8 to 11 (apart from the audit log) describe what it will need next; it still shows practice versions of those screens.

Read this with `docs/backend-security-plan.md`, which says *why* each control exists. This document says *what* the requests and answers look like. Where the two disagree, the security plan wins and this document must be corrected.

## 1. Basics

### Where the API lives

- Base address: `/api/v1` on the website's own domain, for example `https://<site>/api/v1/session`. The host forwards `/api/v1/*` to the backend (on Cloudflare, the Worker in `frontend/worker/`; on Render, a rewrite in `render.yaml`). With `PROXY_SECRET` set, the backend answers `403 forbidden` to anything that didn't come through the Worker, except the health check.
- `GET /api/v1/health` answers `200 { "status": "ok" }` while the server is up, for the host's health check. No session, no cookie, no limit.
- Keeping it on the same domain means the sign-in cookie is first-party, `SameSite=Lax` works, no CORS rules are needed, and the website's Content Security Policy (`connect-src 'self'`) already allows it. If the API must live on another domain, `connect-src`, CORS (with credentials, one exact origin) and the cookie settings all have to change together.
- The website finds the API through `VITE_API_BASE_URL` (see `src/lib/accountsOpen.js`). While it is empty, the website says accounts aren't open yet and never calls the API.

### Requests

- Bodies are JSON: `Content-Type: application/json`, at most 16 KB. Anything else gets `415` (wrong type) or `413` (too large).
- Unknown fields are turned away with `422 validation_failed`, the unknown field marked `unexpected`. Never quietly ignore them: a field such as `roles` sent at sign-up must fail.
- Every request that changes something (`POST`, `PATCH`, `PUT`, `DELETE`) carries the header `X-CSRF-Token`, with the token from the latest answer that included `csrfToken` (see 2.2).
- Text is trimmed where the field says so, and stored as typed otherwise. Emails are compared trimmed and lower-cased.
- Times are ISO 8601 in UTC (`2026-12-16T09:30:00.000Z`). Money is a whole number of cents in rand (`amountCents: 500` is R5.00).

### Answers

- JSON, with `Cache-Control: no-store` on everything under `/api/v1`.
- `204` has no body.
- Failures always look like this:

```json
{
  "error": {
    "code": "validation_failed",
    "fields": { "email": "invalid", "password": "too_short" },
    "retryAfterSeconds": 60
  }
}
```

`code` is always there. `fields` appears only with `validation_failed`, and `retryAfterSeconds` only with `rate_limited` (send the same number in a `Retry-After` header). Never send stack traces, SQL, internal names or whether an account exists (security plan, section 16).

### Error codes

The website turns each code into words (`src/lib/accounts.js`). Use these codes and no others for the accounts endpoints; add to the list here before using a new one.

| Status | `code`                   | When                                                                                   |
| ------ | ------------------------ | -------------------------------------------------------------------------------------- |
| 400    | `bad_request`            | The body isn't a JSON object.                                                          |
| 400    | `invalid_code`           | A wrong authenticator or recovery code. The challenge carries on.                      |
| 400    | `link_expired`           | An emailed link's token is unknown, used or out of date. Say nothing about which.     |
| 401    | `invalid_credentials`    | Wrong email or password, or a closed account. The same answer, in the same time.       |
| 401    | `not_signed_in`          | The request needs a session and there isn't one.                                       |
| 401    | `session_expired`        | There was a session, but it ran out (idle or lifetime). Clear the cookie.              |
| 401    | `mfa_expired`            | The code step ran out (5 minutes) or had 5 wrong codes. Start sign-in again.           |
| 403    | `csrf_failed`            | Missing or wrong `X-CSRF-Token`. The website fetches a new token and tries once more.  |
| 403    | `email_not_verified`     | Right password, but the email isn't confirmed yet. Only ever after a right password.   |
| 403    | `forbidden`              | Signed in, but this role may not do this.                                              |
| 404    | `not_found`              | No such endpoint, or a record the person may not know exists.                          |
| 409    | `conflict`               | The record changed since it was read (send `version`, see section 11).                 |
| 409    | `nominations_closed`     | Nominations aren't open for that category now (section 7).                            |
| 409    | `voting_closed`          | Voting isn't open, or the nominee isn't on the ballot (section 8).                      |
| 413    | `too_large`              | Body over 16 KB.                                                                       |
| 415    | `unsupported_media_type` | Body isn't JSON.                                                                       |
| 422    | `validation_failed`      | One or more fields need fixing; see `fields`.                                          |
| 429    | `rate_limited`           | Too many tries; see `retryAfterSeconds`.                                               |
| 500    | `server_error`           | Anything unexpected. Log it; tell the person nothing more.                             |
| 503    | `unavailable`            | Planned downtime, or a provider (email, payments) is down.                             |

Field codes inside `fields`: `missing`, `invalid`, `too_short`, `too_long`, `too_common`, `incorrect`, `unexpected`.

## 2. Sessions and security

### 2.1 The session cookie

- Name `__Host-session`; `Secure; HttpOnly; SameSite=Lax; Path=/`; no `Domain`. Its value is a random 256-bit id. Store only a hash of it, so a copy of the database can't be used to sign in.
- Scripts can't read it, and the website never stores tokens or personal details in `localStorage` or `sessionStorage`.
- Start a **new** session id (and a new CSRF token) whenever someone signs in, passes the code step, or changes or resets their password. Delete the old one.

| Who                                         | Ends after this long without a request | Ends after this long at most |
| ------------------------------------------- | -------------------------------------- | ---------------------------- |
| Visitor (not signed in), for the CSRF token | 2 hours                                | 2 hours                      |
| Member                                      | 7 days                                 | 30 days                      |
| Staff (any staff role)                      | 30 minutes                             | 12 hours                     |
| The code step during sign-in                | -                                      | 5 minutes                    |

The website also signs staff out after 30 minutes without a click or key press, but the server's limit is the one that counts.

### 2.2 The CSRF token

`GET /session` returns `csrfToken`, which belongs to the session in the cookie (visitors get a visitor session). Every changing request sends it back as `X-CSRF-Token`; compare in constant time. Answers that start a new session (sign-in, the code step, app setup) include the new `csrfToken`. After `sign-out`, the website calls `GET /session` again for a new one.

### 2.3 Passwords

- At least **12** characters and at most **128** (counted as characters, not bytes). No rules about capitals, numbers or symbols. All characters allowed, spaces too. `shared/accountRules.js` holds these numbers for the website.
- Turn away passwords that appear in breached-password lists (`too_common`), for example with the Have I Been Pwned range API, which never sends the password.
- Hash with **Argon2id**. Never log or email a password.

### 2.4 Rate limits

| What                                    | Limit                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------- |
| `POST /auth/sign-in`                    | 5 wrong passwords per email address in 15 minutes, then `429`; also 60 tries per IP in 15 minutes |
| `POST /auth/mfa/verify`, setup confirm  | 5 wrong codes per challenge, then `mfa_expired`                           |
| Sign-up, resend, forgotten password     | 20 per IP per hour each (a school or a phone network puts many people behind one address), 3 emails per address per hour. Over the limit for an address: answer `202` as usual and send nothing |
| `POST /account/password`, `/account/close` | 5 wrong passwords per account per 15 minutes                           |
| `POST /nominations`                    | 30 per IP per hour                                                        |
| Everything else                         | 300 requests per IP per 5 minutes                                         |

### 2.5 Roles

Every account is a `member`. Staff accounts also hold one or more staff roles, which only an administrator can give (section 11). Nobody becomes staff by signing up, and `roles` is never accepted from a sign-up or account request.

| Role                   | `role` value           | What it may do                                                    |
| ---------------------- | ---------------------- | ----------------------------------------------------------------- |
| Member                 | `member`               | Their own account, nominations and volunteer application          |
| Content editor         | `content_editor`       | Draft website content                                             |
| Awards officer         | `awards_officer`       | Draft award categories, nominees and past winners; voting setup   |
| Independent reviewer   | `independent_reviewer` | Read the vote and payment records; raise questions                |
| Results officer        | `results_officer`      | Prepare results                                                   |
| Approver               | `approver`             | Approve and publish what someone else drafted                     |
| Administrator          | `administrator`        | Staff accounts and roles; nomination dates; drafts, not approval  |
| Auditor                | `auditor`              | Read the audit log                                                |

Staff roles need two-step sign-in (section 4). Nobody approves their own work: the server checks the approver isn't the person who drafted or prepared it. The website hides what a role can't use (`src/lib/roles.js`), but the server must check every request.

## 3. Accounts

### `GET /session`

Who is signed in. Never fails for a visitor.

```json
200 { "user": null, "csrfToken": "…", "expired": false }
200 {
  "user": { "id": "acc_…", "name": "Sample Person", "email": "sample@example.org", "roles": ["member"] },
  "csrfToken": "…",
  "expiresAt": "2026-12-23T09:30:00.000Z"
}
```

`expired: true` means the cookie belonged to a session that has run out. The website then says "You've been signed out because your session ended". `user` is `null` during the code step: nobody is signed in until it is passed.

### `POST /auth/sign-up`

```json
{ "name": "Sample Person", "email": "sample@example.org", "password": "…", "acceptPrivacyNotice": true }
```

- `name`: 1 to 80 characters after trimming. `email`: a valid address, at most 254 characters. `acceptPrivacyNotice` must be `true`; store when it was accepted and which version of the notice.
- `202 { "status": "check_email" }`, **whether or not the address already has an account**. For a new address, create the account unconfirmed and email a link to `/verify-email?token=…` that works once, for 24 hours. For an address that has an account, email its owner instead ("Someone tried to join with your email address").
- `422` with `fields` for problems.

### `POST /auth/verify-email/resend`

`{ "email": "…" }` → always `202 { "status": "check_email" }`. Sends a new link only if the address has an unconfirmed account.

### `POST /auth/verify-email`

`{ "token": "…" }` → `200 { "status": "verified" }`, or `400 link_expired`. Doesn't sign anyone in. The website reads the token from the link, removes it from the address bar and posts it; tokens are stored hashed and used once.

### `POST /auth/sign-in`

`{ "email": "…", "password": "…" }`. Answers, after a right password:

```json
200 { "status": "signed_in", "user": { … }, "csrfToken": "…" }
200 { "status": "mfa_required", "csrfToken": "…" }
200 { "status": "mfa_setup_required", "csrfToken": "…",
      "setup": { "secret": "BASE32SECRET", "otpauthUri": "otpauth://totp/…" } }
```

- Members get `signed_in` (and the session cookie).
- Staff with an authenticator app get `mfa_required`: a short session for the code step only.
- Staff without one yet get `mfa_setup_required` with a new secret to add to their app (section 4).
- Failures: `401 invalid_credentials` (same answer and timing for an unknown address, a wrong password or a closed account), `403 email_not_verified` (only after a right password), `429 rate_limited`, `422` if a field is empty.

### `POST /auth/sign-out`

Ends this session. `204`, and the cookie is cleared. Works even if the session has already ended.

### `POST /auth/sign-out-everywhere`

Signed in. Ends every session of this account, this one too. `204`.

### `POST /auth/password/forgot`

`{ "email": "…" }` → always `202 { "status": "check_email" }`. If there's an account, email a link to `/reset-password?token=…` that works once, for 1 hour.

### `POST /auth/password/reset`

`{ "token": "…", "password": "…" }` → `200 { "status": "password_changed" }`. Also: marks the email as confirmed (they opened the email), ends **every** session of the account, cancels other reset links and emails "Your password has changed". Failures: `400 link_expired`, `422` for the password. Doesn't sign anyone in.

### `PATCH /account`

Signed in. `{ "name": "…" }` → `200 { "user": { … } }`. Email addresses can't be changed yet; when they can, the new address must be confirmed by a link before it replaces the old one.

### `POST /account/password`

Signed in. `{ "currentPassword": "…", "newPassword": "…" }` → `200 { "status": "password_changed", "csrfToken": "…" }` (the token of the new session). A wrong current password is `422` with `fields.currentPassword: "incorrect"`. Ends every other session, starts a new one here and emails the owner.

### `POST /account/close`

Signed in. `{ "password": "…" }` → `200 { "status": "closed" }`, cookie cleared. Ends every session and deletes the name, email and password hash. Keep only what the retention schedule requires (for example nominations already sent, with the person's details removed). A wrong password is `422` with `fields.password: "incorrect"`.

## 4. Two-step sign-in for staff

Authenticator apps (TOTP, RFC 6238): SHA-1, 6 digits, 30-second steps, one step of clock drift either side. Store the secret encrypted.

### Setting it up

The first time a staff member signs in, `sign-in` answers `mfa_setup_required` with `setup.secret` (base32) and `setup.otpauthUri` (`otpauth://totp/Nqobizitha%20Foundation:<email>?secret=…&issuer=Nqobizitha%20Foundation&digits=6&period=30`). The website shows the key in groups of four, a button to copy it and a link that opens the app on a phone. If the backend can make a QR code, add `setup.qrSvg` (an SVG as a string); the website will show it as an image.

### `POST /auth/mfa/setup/confirm`

`{ "code": "123456" }` → `200 { "status": "signed_in", "user": { … }, "csrfToken": "…", "recoveryCodes": ["a1b2-c3d4-e5f6", …] }`. Eight recovery codes, shown once; store only their hashes. Failures: `400 invalid_code`, `401 mfa_expired`.

### `POST /auth/mfa/verify`

`{ "code": "123456" }` or `{ "recoveryCode": "a1b2-c3d4-e5f6" }` → `200 { "status": "signed_in", … }`. A code works once: remember the last step used and refuse it and earlier ones. A recovery code works once. Failures: `400 invalid_code`, `401 mfa_expired` after 5 minutes or 5 wrong codes.

Losing both the phone and the recovery codes: an administrator resets the person's two-step sign-in after checking who they are out of band, and the event goes in the audit log.

## 5. Emails the accounts part sends

| When                                   | Subject                                          | Link                       |
| -------------------------------------- | ------------------------------------------------ | -------------------------- |
| Sign-up, new address; resend           | Confirm your email address                       | `/verify-email?token=…`    |
| Sign-up, address already has an account | Someone tried to join with your email address    | `/forgot-password`         |
| Forgotten password                     | Choose a new password                            | `/reset-password?token=…`  |
| Password reset or changed              | Your password has changed                        | `/forgot-password`         |
| Account closed                         | Your account is closed                           | none                       |
| New staff account (section 11)         | You've been added to the Nqobizitha admin        | `/reset-password?token=…` (24 hours) |

In development (`EMAIL_TRANSPORT=console`) the API prints them in its terminal instead of sending them. Links are absolute in emails. The pages they open ask search engines to leave them out and send no referrer.

## 6. Public content

The website's text, events and photos are built in (`src/data/`). What staff publish is laid over it, so the website still works when the API can't be reached. The fields of each section are in `shared/contentRules.js`, which the API and the admin both use.

- `GET /content`: anyone, no session. `200 { "modules": { "events": { "items": [ { "id", "title", … } ], "hidden": [ "id" ] }, … } }`. Only sections with something published or taken down are there. An item with a built-in item's `id` replaces its text; any other is added; `hidden` ones are left out. Fields for staff only (notes on past winners) are never sent. `Cache-Control: no-store`, so a change shows at once.
- `GET /media/{id}`: an uploaded photo (`image/webp` or `image/jpeg`), which never changes: `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`.

Text is plain text: the website shows it as text, never as HTML. Links must be `https:`.

## 7. Nominations

Needs a signed-in member with a confirmed email. The form is `src/pages/Nominate.jsx`.

### `GET /nominations/window`

Anyone. `200 { "opensAt": "…" | null, "closesAt": "…" | null, "open": true | false }`. The website sends nominations only while `open` is true; otherwise the form stays a practice form. Staff set the dates (`npm run nominations:window` in `backend/` for now).

### `POST /nominations`

Header `Idempotency-Key`: 8 to 100 letters, digits, `-` or `_` (a missing or odd key is `400 bad_request`). The same key from the same member returns the same answer, so a retry can't send it twice.

```json
{
  "categoryNumber": 3,
  "nominating": "other",
  "nomineeName": "…",
  "nomineeCommunity": "…",
  "nomineeRole": "…",
  "reason": "…",
  "requirementsConfirmed": [0, 1, 2],
  "agreesToReview": true
}
```

Same limits as the form: name 3 to 100 characters, community 2 to 100, role 3 to 120, reason 40 to 600; `nominating` is `other` or `self`; every requirement of the category confirmed. The server checks nominations are open for the category's cycle (`409 nominations_closed` otherwise).

`201 { "nomination": { "id": "nom_…", "reference": "NOM-7K3Q", "status": "received", "sentAt": "…" } }`

### `GET /nominations/mine`

The member's own nominations, newest first, and where each one is: `received`, `in_review`, `accepted`, `not_accepted` (with a short reason), `withdrawn`.

```json
200 { "nominations": [ { "id": "nom_…", "reference": "NOM-7K3Q-M2PA", "categoryNumber": 1,
  "categoryTitle": "Best Maskandi Artist", "nominating": "other", "nomineeName": "…",
  "status": "not_accepted", "reason": "…" | null, "sentAt": "…" } ] }
```

### `POST /nominations/{id}/withdraw`

The member withdraws their own nomination while it is `received` or `in_review`: `200 { "nomination": { … } }` as in the list. Someone else's nomination is `404 not_found`; one that has been decided or withdrawn is `409 conflict`.

When a member closes their account, their nominations stay, no longer linked to anyone.

### Staff

- `GET /admin/nominations?category=&status=` (awards officer, approver).
- `POST /admin/nominations/{id}/decision` `{ "decision": "accept" | "decline", "reason": "…" }`. A decline needs a reason (3 to 300 characters), which the member sees. Who decided goes in the audit log; nobody decides on a nomination they sent (`403 forbidden`). Only a `received` or `in_review` nomination can be decided (`409 conflict` otherwise).
- A nominee's name becomes public only once an approver publishes the nominee list (section 11).

## 8. Voting and payments

The full design is in `docs/voting-system.md`. Voting needs no account. A vote counts only when the payment provider confirms the money.

### `GET /elections/current`

The rules and state of this year's vote: `state` (`not_open`, `open`, `closed`, `results_published`), opening and closing times, `pricePerVoteCents`, the most votes per payment, the categories and approved nominees (`id`, `name`, `categoryNumber`), `rulesVersion` and `rulesLockedAt`. If the state can't be read, the website must treat it as `not_open`.

### `POST /votes/checkout`

Header `Idempotency-Key`. Body `{ "nomineeId": "nmn_…", "votes": 10, "contact": "optional email or phone, for the receipt" }`. The server checks voting is open, the nominee is approved, and works out the amount itself from the locked price: never trust an amount from the browser. Otherwise `409 voting_closed`.

`201 { "reference": "V-4F7K-92QD", "amountCents": 5000, "checkoutUrl": "https://<provider>/…" }`. The website sends the person to `checkoutUrl` (the provider's own page: this website never sees card details), and the provider sends them back to `/awards/check-vote?ref=V-4F7K-92QD`.

### `POST /payments/{provider}/webhook`

Server to server only. Check the provider's signature and the amount, handle each event once, then mark the vote `counted`, `failed` or `refunded`. Not behind the CSRF check, never reachable from the browser's session.

### `GET /votes/{reference}`

Anyone with the reference code: `{ "reference", "nomineeName", "categoryNumber", "votes", "status": "pending" | "counted" | "failed" | "refunded" | "late", "paidAt" }`. No personal details. Rate-limit it (section 2.4) so references can't be guessed.

### `GET /elections/{id}/results`

After approval only: the totals, then the list of every payment (reference, time, nominee, votes, status; no personal details) as JSON and CSV, with the SHA-256 fingerprint published when voting closed.

## 9. Contact messages

`POST /contact-messages`, no account needed: `{ "name", "email" or "phone", "topic": "general" | "media" | "partnership" | "awards", "message": 10 to 2000 characters, "acceptPrivacyNotice": true }` → `202`. Rate-limited and checked for spam. Not for asking for help (section 10).

## 10. Asking for help

**Don't build until the foundation has approved a private process** (security plan, section 9). Until then `/request-assistance` keeps pointing people to phone numbers and in-person help.

When it is approved: `POST /assistance-requests`, the fewest fields possible, stored encrypted, readable only by named case workers, every read written to the audit log, deleted on a published schedule.

## 11. The admin

Staff only, each endpoint for the roles below.

### Drafts and publishing

The sections are `events`, `hiking`, `campaigns`, `programmes`, `gallery`, `reflections`, `foundation` (content editor, approver, administrator) and `awards`, the past winners (awards officer, approver, administrator). The award categories aren't here: the nomination rules are built on them.

| Endpoint | Who | Does |
| --- | --- | --- |
| `GET /admin/content` | Anyone with a section | Every record in their sections: `{ "needsTwoPeople", "records": [ { "module", "id", "draft", "draftStatus", "note", "published", "hidden", "version", "updatedAt", "needsSomeoneElse" } ] }` |
| `POST /admin/content/{module}` `{ "data", "id"? }` | The section's roles | A new draft. `id` names a built-in item to change |
| `PATCH /admin/content/{module}/{id}` `{ "version", "data" }` | The section's roles | Change the draft, or start one |
| `DELETE /admin/content/{module}/{id}` | The section's roles | Delete the draft; the website stays as it is |
| `POST …/submit` `{ "version" }` | The section's roles | Ask for approval |
| `POST …/approve` `{ "version" }` | Approver | Publish. `403 needs_someone_else` for anyone who worked on the draft |
| `POST …/send-back` `{ "version", "reason" }` | Approver | Back to draft, with a reason |
| `POST …/withdraw` `{ "reason", "title"? }` | Approver | Take it off the website, built-in items too |
| `POST …/restore` `{ "version" }` | Approver | Put it back |
| `POST /admin/media` `{ "data", "consent": true }` | Website roles | Upload a photo: base64 WebP or JPEG up to 200 KB, with no camera details in it. `201 { "url" }` |
| `POST /admin/nominations/window` `{ "opensAt", "closesAt" }` | Approver, administrator | When nominations are open; both `null` closes them |

A `version` that isn't the newest gets `409 conflict`. `CONTENT_NEEDS_TWO_PEOPLE=false` lets one person write and publish (the default in development only). Every step goes in the audit log.

### Elections (not built)

`GET /admin/elections/{id}`, `PATCH` (dates and price while unlocked), `POST …/lock`, `POST …/unlock` with a reason that is published. Results: `POST …/results/prepare` (results officer), `POST …/results/approve` (approver, not the preparer).

### Staff accounts

Administrator only:

- `GET /admin/staff`.
- `POST /admin/staff` `{ "name", "email", "roles": [...] }`: makes the account and emails a link to choose a password. Two-step sign-in is set up at first sign-in. Someone who already has a confirmed account keeps it and gets the roles as well; `409 account_not_ready` if theirs isn’t confirmed or is switched off.
- `PATCH /admin/staff/{id}` `{ "roles": [...] }`: ends the person's sessions so the new roles apply.
- `POST /admin/staff/{id}/reset-two-step`, `…/deactivate`, `…/activate`, and `…/send-link` for someone who hasn’t chosen a password yet.

An administrator can't change their own roles.

### Audit log

`GET /admin/audit-log?from=&to=&actor=&action=` (administrator, approver, auditor). Append-only: nobody can change or delete it through the API. The newest 500 entries that match, newest first: `200 { "entries": [ { "id", "at", "actorId", "actorRoles", "action", "target", "detail" } ] }`. `detail` holds what changed (for example `before`, `after` and `reason` for a decision); never passwords, tokens or codes. The database refuses changes and deletions too (a trigger), not just the API. The browser workspace's activity log shows what this will contain, but it isn't one.

## 12. Before launch

- Every endpoint above has tests for the right role, the wrong role (`403`), nobody signed in (`401`) and a stale CSRF token (`403`).
- The API's tests (`backend/test/`) cover roles, sessions, two-step sign-in, nominations and the audit log, and the website's account tests run against it. Add a test with every new endpoint.
- Set `VITE_API_BASE_URL=/api/v1` only in a build that goes live with the API behind that address.
- The privacy notice on `/privacy` is reviewed and extended for POPIA before accounts open (security plan, section 10).
