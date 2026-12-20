# Putting the project on Cloudflare and Railway

- **Cloudflare** serves the website, from places close to visitors (free).
- **Railway** runs the API and the PostgreSQL database (Hobby plan: $5 a month, which includes $5 of use).

Visitors only use the website's address. A small Worker (`frontend/worker/index.js`) passes `/api/v1/*` on to Railway, so the sign-in cookie belongs to the website. The Worker and the API share a secret: the API turns away anyone who tries to go around the website, and knows each visitor's real address for its sign-in limits.

Set it up in this order: each step needs something from the one before.

## Before you start

- **Accounts** at [Cloudflare](https://dash.cloudflare.com), [Railway](https://railway.com) (Hobby plan) and [Resend](https://resend.com).
- **Email.** People confirm their address by email, so the API won't start without it. In Resend, verify a domain the foundation owns and make an API key ("Sending access" is enough). To try things out without a domain, use `onboarding@resend.dev` as the sender: it only delivers to the address your Resend account was made with.
- **The code on `main`.** Both build what is on GitHub's `main` branch.
- **Two secrets.** Run this twice and keep both answers in a password manager. Never put them in a file in the project, a message or a screenshot.

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  ```

  The first is `DATA_ENCRYPTION_KEY`: never change it once the site is live, or staff have to set up their authenticator apps again. The second is `PROXY_SECRET`.

## 1. The website on Cloudflare

In the dashboard: **Workers & Pages > Create application > GitHub**, then choose this repository.

| Setting | Value |
| --- | --- |
| Name | `nqobizitha-foundation` (has to match `frontend/wrangler.jsonc`) |
| Branch | `main` |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler@4.176.0 deploy` |
| Build variable | `VITE_API_BASE_URL` = `/api/v1` |

Don't miss the build variable: without it the website is built with accounts and the admin switched off.

Choose **Save and Deploy**. The website opens at `https://nqobizitha-foundation.<your-subdomain>.workers.dev`. Copy that address. Signing in doesn't work yet.

Then, under **Settings > Build > Branch control**, switch off builds for other branches.

## 2. The database and the API on Railway

1. Make a new project and add a **PostgreSQL** database. Leave its name as `Postgres`.
2. In the same project, add a service from this **GitHub repository**. Its first deploy fails until the variables below are in; that is expected.
3. In the service's **Variables**, add:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}`, typed exactly like that |
   | `SITE_URL` | The website's address from step 1, with no slash at the end |
   | `DATA_ENCRYPTION_KEY` | The first secret |
   | `PROXY_SECRET` | The second secret |
   | `EMAIL_TRANSPORT` | `resend` |
   | `RESEND_API_KEY` | The key from Resend. It starts with `re_` |
   | `EMAIL_FROM` | The sender, for example `Nqobizitha Foundation <no-reply@your-domain>` |
   | `PORT` | `8787` |

   `NODE_ENV` and `HOST` are already set in the `Dockerfile`.

4. In the service's **Settings**:

   | Setting | Value |
   | --- | --- |
   | Root directory | Leave empty. The API also needs the `shared` folder |
   | Branch | `main` |
   | Region | EU West (Amsterdam), for the API **and** the database |
   | Replicas | 1. The email worker and the limits live in its memory |
   | Healthcheck path | `/api/v1/health` |
   | Serverless (sleeping) | Off |
   | Watch paths | `/backend/**`, `/shared/**`, `/Dockerfile` |

5. Under **Settings > Networking**, generate a public domain for port `8787`. Copy it.
6. Deploy. The API makes its tables when it starts. `https://<Railway address>/api/v1/health` should say `{"status":"ok"}`. Any other address there answers `forbidden`, as it should.

## 3. Join the two

In Cloudflare, open the Worker, then **Settings > Variables and Secrets**. Add both with the type **Secret**, then deploy:

| Secret | Value |
| --- | --- |
| `API_ORIGIN` | `https://<Railway address>`, with no slash at the end |
| `PROXY_SECRET` | The second secret, the same as on Railway |

Open `https://<website>/api/v1/session`. An answer with a `csrfToken` in it means they are joined.

## 4. Switch on database backups

On the Hobby plan, backups start switched off. Open the database's **Backups** tab and choose a daily and a weekly schedule. Do this before real people use the site, and try restoring one.

## 5. Add the first administrator

Install the [Railway CLI](https://docs.railway.com/cli), then, in the project folder:

```bash
railway login
railway link
railway ssh
```

Choose the API's service, not the database. On the server that opens:

```bash
node dist/cli.js staff:add --email person@example.org --name "Full Name" --roles administrator,approver
```

They get an email with a link to choose a password, and set up an authenticator app the first time they sign in. They add everyone else under **Staff accounts** in the admin. Publishing needs a second person, so **add at least one more approver**. Nominations are opened in the admin too.

## 6. Try it

Make an account, confirm it from the email, sign in, and close the account. Then publish a small change in the admin with two people.

## Using the foundation's own domain

1. Add the domain to Cloudflare (**Add a domain**) and follow the steps to move its name servers there.
2. Open the Worker, then **Settings > Domains & Routes > Add > Custom Domain**.
3. On Railway, change `SITE_URL` to `https://your-domain`. Links in emails use it.

Choose one address, with or without `www`, and send the other one to it with a redirect rule in Cloudflare. The API needs no domain of its own.

## Later changes

Every push to `main` deploys the half that changed. New database migrations run when the API starts. On Railway, if the new version doesn't answer its health check, the version before it keeps running.

To change `PROXY_SECRET`, change it on both sides. Accounts and the admin are unavailable in between.

## If something goes wrong

| What you see | Why |
| --- | --- |
| Railway's logs say "The server's settings need fixing" | The lines below it name each setting and what is wrong. |
| The website says accounts aren't open | `VITE_API_BASE_URL` was missing when Cloudflare built it. Add it and build again. |
| `/api/v1/session` answers `unavailable` | `API_ORIGIN` or `PROXY_SECRET` is missing in Cloudflare, `API_ORIGIN` doesn't start with `https://`, or the API is down. The Worker's live logs say which. |
| `/api/v1/session` answers `forbidden` | `PROXY_SECRET` isn't the same on both sides. |
| Railway tries to build the website | The root directory has to be empty, so that it finds the `Dockerfile`. |
| No email arrives | Railway's logs say why Resend refused it. Usually the domain isn't verified, or the sender isn't on it. |
| Links in emails open the wrong website | `SITE_URL` doesn't match the website's address. |
