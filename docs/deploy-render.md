# Putting the project on Render

`render.yaml` describes everything: the website (a static site), the API (a Node.js service) and the PostgreSQL database. Render calls this a Blueprint. Visitors only use the website's address; it passes `/api/v1/*` on to the API, so the sign-in cookie belongs to the website.

## Before you start

- **Plans.** `render.yaml` starts everything on free plans, to try it out. On those, the API sleeps after 15 quiet minutes and the next visitor waits about a minute to sign in, and **Render deletes the free database 30 days after it is made (with 14 days' grace), with no backups**. Before real people use the website, change `plan: free` under the database (for example to `0.1c-256mb`) and under the API (for example to `0.5c-512mb`). Render's pricing page has the current prices.
- **Email.** The API won't start without it, because people confirm their address by email. In [Resend](https://resend.com), verify a domain the foundation owns and make an API key ("Sending access" is enough). To try things out without a domain, use `onboarding@resend.dev` as the sender: it only delivers to the address your Resend account was made with.

## 1. Push the code

Render builds what is on GitHub's `main` branch.

## 2. Make the Blueprint

In the Render Dashboard: **New > Blueprint**, then choose this repository. Render reads `render.yaml` and asks for two values:

| Setting | What to type |
| --- | --- |
| `RESEND_API_KEY` | The key from Resend. It starts with `re_`. |
| `EMAIL_FROM` | The sender, for example `Nqobizitha Foundation <no-reply@your-domain>`. |

Everything else is filled in: Render makes the encryption key and connects the database. The API makes its tables when it starts.

## 3. Check the two addresses

`render.yaml` expects these:

- the website at `https://nqobizitha-foundation.onrender.com`
- the API at `https://nqobizitha-foundation-api.onrender.com`

If Render shows different ones (because a name was taken), change the two places marked `ADDRESS` in `render.yaml`, commit and push. Then open `https://<website>/api/v1/health`. It should say `{"status":"ok"}`.

## 4. Add the first administrator and open nominations

On a **paid** API, open the service's **Shell** in the Dashboard:

```bash
node dist/cli.js staff:add --email person@example.org --name "Full Name" --roles administrator,approver
node dist/cli.js nominations:window --opens 2027-01-10 --closes 2027-02-28T23:59:00+02:00
```

On the **free** plan there is no Shell, so run the same jobs from your computer:

1. In the Dashboard, open the database, then **Networking**, and allow your own IP address for now.
2. Copy the database's **External Database URL**. It is a password: don't save it in a file or send it to anyone.
3. In PowerShell, in the `backend` folder:

   ```powershell
   $env:DATABASE_URL = "<External Database URL>?sslmode=require&uselibpqcompat=true"
   $env:SITE_URL = "https://nqobizitha-foundation.onrender.com"
   npm run staff:add -- --email person@example.org --name "Full Name" --roles administrator,approver
   npm run nominations:window -- --closes 2027-02-28T23:59:00+02:00
   Remove-Item Env:DATABASE_URL, Env:SITE_URL
   ```

4. Remove your IP address from the database again.

The new administrator gets an email with a link to choose a password, and sets up an authenticator app the first time they sign in. They add everyone else under **Staff accounts** in the admin. Publishing needs a second person, so add at least one more approver.

## 5. Check that limits see each visitor

The API limits how often one address may try to sign in, so it must see visitors' own addresses and not Render's. Render doesn't publish how many proxies stand in between, so check once:

1. Find your own address (search the web for "what is my IP").
2. Open the website, then the API's **Logs** in the Dashboard. Look at `remoteAddress` on the line for `/api/v1/session`.
3. If it isn't yours, change `TRUST_PROXY` in `render.yaml` by one, push, and look again. Too low, and all visitors share one limit, which can lock everyone out. Too high, and someone could dodge the limits with a made-up address.

Do this again if you change how the website is hosted.

## 6. Try it

Make an account, confirm it from the email, sign in, send a nomination and withdraw it. Then close the account.

## Using the foundation's own domain

1. In the Dashboard, open the website, then **Settings > Custom Domains**, and follow the steps.
2. Change `SITE_URL` in `render.yaml` to `https://your-domain`, commit and push. Links in emails use it.

The API needs no domain of its own.

## Later changes

Every push to `main` deploys the half that changed. New database migrations run when the API starts. If a build fails, the version before it keeps running. To deploy only when the GitHub checks pass, change `autoDeployTrigger` to `checksPass` for both services; Render then waits for the checks, so they have to be running.

The admin (`/admin`) is in the build because `VITE_API_BASE_URL` is set. Leave `VITE_ENABLE_ADMIN_PREVIEW` unset: it only adds the old practice version to builds without the API.

## If something goes wrong

| What you see | Why |
| --- | --- |
| The API's logs say "The server's settings need fixing" | The lines below it name each setting and what is wrong. |
| "We can't reach our accounts service" | The API is asleep, still starting, or at another address (step 3). |
| No email arrives | The API's logs say why Resend refused it. Usually the domain isn't verified, or the sender isn't on it. |
| Links in emails open the wrong website | `SITE_URL` doesn't match the website's address. |
