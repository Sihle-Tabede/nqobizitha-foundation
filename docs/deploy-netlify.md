# Putting the project on Netlify

- **Netlify** serves the website and runs the API, at one address.
- **Neon** keeps the PostgreSQL database.

Both have a free plan. `netlify.toml` describes the website and the API. Netlify starts the API when someone needs it, so there is no server to look after.

## Before you start

- **Accounts** at [Netlify](https://www.netlify.com), [Neon](https://neon.com) and [Resend](https://resend.com).
- **Email.** People confirm their address by email. In Resend, verify a domain the foundation owns and make an API key ("Sending access" is enough). To try things out without a domain, use `onboarding@resend.dev` as the sender: it only delivers to the address your Resend account was made with.
- **The code on `main`.** Netlify builds what is on GitHub's `main` branch.

## What the free plans allow

- **Netlify: 300 credits a month.** Every update of the live site costs 15, and every GB visitors download costs 20. When the credits run out, **the website is paused** until the next month. So collect changes and put them live together. The Personal plan ($9 a month) has 1,000 credits; choose it before a busy time such as the awards.
- **Neon:** 1 GB of data. It keeps only the last 6 hours to go back to, so **make your own copies** (see "Backups"). The database sleeps after 5 quiet minutes, so the first person to sign in after that waits a moment longer.

Prices change: check each company's pricing page.

## 1. The database

1. In Neon, make a project in the region **AWS US East (Ohio)**. Netlify's free plan runs the API there too, and the two should be close together. The region can't be changed later.
2. Choose **Connect** and copy the connection string with **Connection pooling** switched on. Its address has `-pooler` in it.

The connection string is a password: don't put it in a file in the project, a message or a screenshot.

## 2. The encryption key

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep the answer in a password manager. Never change it once the site is live, or staff have to set up their authenticator apps again.

## 3. The website and the API

1. In Netlify, add a new project from **GitHub** and choose this repository and the branch `main`.
2. Leave the build settings as they are: they come from `netlify.toml`.
3. Add these environment variables **before the first deploy**. Give each one a value for **Production** only, and mark the first three as secret:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | The connection string from step 1 |
   | `DATA_ENCRYPTION_KEY` | The key from step 2 |
   | `RESEND_API_KEY` | The key from Resend. It starts with `re_` |
   | `EMAIL_FROM` | The sender, for example `Nqobizitha Foundation <no-reply@your-domain>` |

4. Deploy. The build also makes the database's tables. If a setting is missing, the build stops and its log names it.
5. Give the project a good name in its settings, such as `nqobizitha-foundation`, for the address `https://nqobizitha-foundation.netlify.app`. Then deploy once more, so links in emails use the new address.

Open `https://<website>/api/v1/health`. It should say `{"status":"ok"}`.

## 4. Add the first administrator

From your own computer, in PowerShell, in the `backend` folder:

```powershell
$env:DATABASE_URL = "<the connection string>"
$env:SITE_URL = "https://<website>"
npm run staff:add -- --email person@example.org --name "Full Name" --roles administrator,approver
Remove-Item Env:DATABASE_URL, Env:SITE_URL
```

It prints a link that works for 24 hours; send it to nobody else. They choose a password, then set up an authenticator app the first time they sign in. They add everyone else under **Staff accounts** in the admin. Publishing needs a second person, so **add at least one more approver**. Nominations are opened in the admin too.

## 5. Try it

Make an account, confirm it from the email, sign in, and close the account. Then publish a small change in the admin with two people, and check that it shows on the website.

## Backups

Once a week, and before every big change, save a copy with PostgreSQL's `pg_dump`, using the connection string **without** `-pooler`:

```bash
pg_dump "<the connection string>" --format=custom --file=backup.dump
```

The file holds people's names and email addresses: keep it somewhere locked, never in the project. Try restoring one before real people use the site. Neon's paid plan can go back further by itself.

## Using the foundation's own domain

1. In Netlify, open the project's domain settings, add the domain and follow the steps.
2. Make it the **primary** domain, then deploy again. Links in emails use it.

## Later changes

Every push to `main` updates the live site and the database's tables. If a build fails, the version before it stays up. Other branches and pull requests get a preview of the website alone, with accounts closed, so nothing there touches the live database.

## How the API works here

- `backend/netlify/` holds two small files: one answers `/api/v1/*`, the other runs once an hour. The code is in `backend/src/netlify.ts` and `backend/src/hosts/`, packed by `npm run build`.
- Emails go out straight after the request that caused them. If one fails, it is tried again after the next change someone makes, or within the hour.
- Netlify keeps what staff have published for an hour, so most visits never wake the database. Publishing clears it straight away.
- The limits on signing in, emails and uploads count in the database, so they hold however many copies of the API Netlify starts.

## If something goes wrong

| What you see | Why |
| --- | --- |
| The build stops at "The server's settings need fixing" | The lines below it name each setting and what is wrong. Check that it has a value for Production. |
| The website says accounts aren't open | You are looking at a preview, not the live site. |
| `/api/v1/health` answers `unavailable` | The log of the `api` function says why. |
| No email arrives | The log of the `api` function says why Resend refused it. Usually the domain isn't verified, or the sender isn't on it. |
| Links in emails open the wrong website | Deploy again after changing the name or the domain. |
| "Site not available" | This month's credits have run out. |
