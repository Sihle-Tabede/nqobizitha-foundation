# Nqobizitha Thabede Foundation — Accessible Community Website

The website of the Nqobizitha Thabede Foundation in uPhongolo, KwaZulu-Natal, and the API behind it. Accounts, nominations and the admin work for real. **Voting and donations are still practice versions**: no money moves and no votes count.

## Project layout

The project has two halves, each a package of its own with its own `package.json`, `node_modules` and tests:

```text
nqobizitha-foundation/
├── frontend/   the website: React and Vite (src/, public/, index.html, its config files)
├── backend/    the API: Node.js, TypeScript, Fastify and PostgreSQL (src/, test/, drizzle/)
├── shared/     the rules both use, so they never disagree: accountRules.js,
│               nominationRules.js, roles.js and awardCategories2026.js
├── branding/   the logo artwork, kept out of the website itself
├── docs/       the API contract, the security plan, the design system and audits
├── scripts/    dev.mjs, which starts both halves together
├── package.json  commands that run either half, or both, from here
├── Dockerfile    how Railway builds the API (frontend/wrangler.jsonc is Cloudflare's part)
├── render.yaml   the other way to host it: everything on Render
└── .node-version the Node.js version CI and Render use (the Dockerfile names it too)
```

The website imports the shared files as `@shared/…` (set in `frontend/vite.config.js`); the API imports them by path. Paths such as `src/…`, `public/…` and `IMAGE_SOURCE_MANIFEST.json` in the sections below are inside `frontend/` unless they say `backend/`.

## Why this website exists (inferred from the supplied project)

Community information about relief, youth opportunities, events, the Nqobizitha Boxing Tournament and the Umuntu Ubongwa Esaphila Awards is dispersed across public posts. Families, young people, volunteers, donors and sponsors need a **clear, affordable, accessible and trustworthy** way to discover activities, understand fundraising purposes, find verified updates and learn how to take part.

**The ZIP supplied did not contain a separately stated, official problem statement.** This is a working problem framing inferred from existing content; compare it against the foundation's approved statement before publishing.

## Navigation and page structure (December 2026 revision)

The header has six main links: **Home, About, Our work, Campaigns, Awards and Contact**. Beside them is one button, **Get involved**, which is on every page. A slim bar above them has **Ask for help**, the low-data switch and **Sign in** (or **Account** once signed in, **Admin** for staff); it scrolls away while the main links stay. The link for the section you are in stays underlined on the pages under it too: **Awards**, for example, stays underlined on the nomination form. Every header and footer link is listed once in `src/data/navigation.js`, so the two never disagree.

On phones and tablets the same links sit behind a **Menu** button at the top. The menu closes with Escape (focus goes back to the button) and closes when you choose a page. The quieter pages (Ask for help, Support a cause, Events, Photos, Why we do this, How we are run) are listed below the main links in the menu, and in the footer.

The homepage, from top to bottom:

1. "One Bread Can Feed a Community." with a line about who we are, **Get involved**, **See what we do**, and a link for families who need help. Beside it (above it on phones), a slideshow of eight photos from the awards and the boxing tournament. They change every 7 seconds, can be paused, and each downloads only when its turn comes. Low-data mode leaves them out.
2. **What we do**: families in crisis, young people, boxing and the community awards.
3. The current campaign: the walk from Pongola to Durban for two families.
4. **Three ways to help**: give your time, back a campaign, share what you have.
5. The awards: "Give people their flowers while they are still here."
6. **In pictures**: photos from the photos page, one from each album in turn (walks, boxing, awards), leaving out any photo already used higher up the page. It disappears when there is no photo the site may show (see "Maintaining the gallery and awards records").
7. A pointer to the foundation's Facebook page for news.

Every other page opens with the same `PageHeader`: breadcrumbs, title and a short intro. All pages share one set of buttons, links, lists, cards, forms and notices from `src/components/ui/`, and one flat colour palette with no gradients, blur or glow. Icons come from React Icons, one for each idea, listed in `src/components/ui/icons.js`; links to Facebook, Instagram, WhatsApp and X carry the brand's mark. See `docs/design-system.md` and `docs/component-library.md`.

No route was removed. Old addresses (such as `/events`, and `/awards/eligibility`, now the voting rules) still redirect to the page that replaced them.

## Included pages and boundaries

- `/about`: foundation introduction, purpose, founder and values.
- `/programmes`, `/activities`, `/campaigns`: detailed work and participation information.
- `/gallery`: photos in albums, one for each kind of event (charity walks, the boxing tournament, the awards), with links at the top to jump to each. Open a photo to see it larger; **Previous** and **Next** or the arrow keys move through its album. Photos where nobody can be recognised show now. Photos of people show only once the foundation confirms everyone in them agreed (`consent: true`), and until then each album says more are coming. With no photo to show at all, the page says we are still asking for permission.
- `/reflections`: editorial community reflections (not invented beneficiary testimonials).
- `/awards`: awards dates, the 2026 categories, how nominating and voting will work, and the partial press-sourced 2024 recipient archive.
- `/awards/rules`, `/awards/vote`, `/awards/check-vote`, `/awards/results`: the proposed voting rules, a practice vote (no money moves), a vote checker for reference codes, and example results with every vote listed and a fingerprint anyone can check. Voting is paid and open to anyone, and a vote counts only once the payment provider confirms the money. `/awards/eligibility` forwards to the rules. See `docs/voting-system.md`.
- `/get-involved`: volunteering and partnership opportunities via public contact channels.
- `/contact`: published Facebook and Instagram channels. No fake contact submission.
- `/privacy`: online safety and what the website keeps.
- `/request-assistance`: no confidential intake form until secure infrastructure exists.
- `/donate`: preview-only amounts with no payment processing or donor-data collection.

## The admin

Staff look after the website at `/admin`. They sign in with their own account, a password and a code from an authenticator app, and each role sees only its own sections.

**The first administrator.** Stop the API (in development only one program can open the database), then:

```bash
cd backend
npm run staff:add -- --email you@example.org --name "Your Name" --roles administrator,approver
```

Open the link it prints to choose a password (it works for 24 hours). Then start the project again, sign in at `/sign-in`, add the key it shows to an authenticator app, and keep the recovery codes somewhere safe. After that, **Staff accounts** in the admin adds everyone else. Running the command for someone who already has an account adds the roles to it.

**Publishing.** Someone saves a draft and sends it for approval; an approver checks it and publishes it, or sends it back with a reason. On the live site the approver has to be someone who didn't work on the draft, so **the live site needs at least two staff accounts**. While developing, one person can do both (`CONTENT_NEEDS_TWO_PEOPLE` in `backend/.env` changes this).

| Section | What it does |
| --- | --- |
| Events, Campaigns, Our work, Photos, Why we do this, Past winners | Change what is there, add to it, take it down and put it back |
| Hiking club | The date, time and place of the next hike |
| About the foundation | Slogan, about text, mission, vision, public email address and phone number, NPO and PBO numbers |
| Nominations | When nominations are open; reading them and deciding on each one |
| Staff accounts | Adding people, their roles, switching accounts off, resetting a lost authenticator app |
| Activity log | Who did what. It can't be changed or deleted |
| Award categories | To read only: the nomination form is built on them |
| Voting | **Still practice**: it stays in the browser and changes nothing |

**How it reaches the website.** The text in `src/data/` is built into the website. What is published is kept in the database, and the pages lay it over the built-in text when they open (`src/lib/published.js`). If the API can't be reached, the built-in text shows. The name, the logo, the social media links and the homepage slideshow are still changed in the code.

**Photos** are uploaded from the device. The admin makes each one smaller than 90 KB first, which also removes what the camera wrote in the file (such as where it was taken), and asks for a tick that everyone in it agreed.

A build without the API (`VITE_API_BASE_URL` empty) has no admin, unless `VITE_ENABLE_ADMIN_PREVIEW=true` adds the old practice version, which has no password and keeps its drafts in the browser. Never deploy that one.

## Accounts

People sign in with an email address and a password. Members join on **Join us**, confirm their email from a link, and can then nominate: while nominations are open, the form sends the nomination and the account page lists it, with a way to withdraw it. While they are closed, the form stays a practice form that sends nothing. Staff accounts are made by an administrator, never by joining, and staff also type a 6-digit code from an authenticator app (set up the first time they sign in, with eight recovery codes). There are pages for a forgotten password, choosing a new one, and the account itself (name, password, signing out everywhere, closing the account).

The website talks to the foundation's API in `backend/`, described in `docs/api-contract.md`. The sign-in lives in a cookie scripts can't read; the website stores no tokens and no personal details in the browser. What it shows or hides by role (`src/lib/roles.js`) is not protection: the server checks every request.

**Which mode a build is in** is set by `VITE_API_BASE_URL` (see `.env.example`):

| `VITE_API_BASE_URL` | What the website does |
| --- | --- |
| Empty (a build with no API behind it) | Accounts are closed. Sign in and Join us say so and offer a guest visit, and the code that talks to the API is left out of the build. |
| `/api/v1` | Accounts are open, against the API at that address. |

`npm run dev` sets it through `.env.development` and passes `/api/v1` on to the API in `backend/`, so the website and the API share one address, as they will when live. `npm run dev` in the project folder starts both (see "Getting started"). Without it, the sign-in pages say they can't reach our accounts service.

**Going live**: `docs/deploy-cloudflare-railway.md` has the steps, with the website on Cloudflare and the API on Railway (`docs/deploy-render.md` is the other way, all on Render). It means building with `VITE_API_BASE_URL=/api/v1` once the API is running behind that address. The website's account tests (`src/test/accounts.test.jsx`) run against the real API, started with an empty database (`src/test/apiServer.js`), and `backend/test/` tests the API on its own.

## Accessibility and affordability

- Accessible headings, labelled controls, accessible filter statuses, keyboard focus indicators and a skip-to-content link.
- Movement only explains a change: after a click the new page rises into place (the first page shows at once), the phone menu drops down, pop-ups rise in, the next photo slides in from the side it was asked for, and a row just saved in the admin glows for a moment. Nothing moves on its own. When a device asks for reduced motion (`prefers-reduced-motion`), nothing moves at all, including the scroll to a section.
- The photo viewer uses the native `<dialog>`: Escape closes it and focus goes back to the photo you opened. It has a visible close button, and **Previous**, **Next** and the left and right arrow keys move through an album.
- The low-data switch in the header **hides photos so they are not downloaded** and remembers the choice in this browser. Browsers advertising `Save-Data` initialise the toggle automatically when no preference is stored.
- Photos are local WebP files, lazy-loaded below the first screen. Each homepage photo comes in two sizes (17 to 73 KB). Cards use smaller 4:3 crops, and the first photo on a page starts downloading together with the page itself. The emblem is drawn in the page as a small SVG, so it costs no download. System fonts only, so nothing is downloaded from another site.
- Each page's code downloads only when it is needed: when someone opens the page, or points at or tabs to a link to it. A few seconds after the first page has loaded, the pages in the header download quietly too, except in low-data mode. If a click has to wait for a download, a thin bar along the top shows it was heard. If a download fails, the page says so and offers **Try again**, and the header and footer keep working.
- On the nomination form, a box at the top says how many answers need fixing and links to each question.
- Sizes have limits that are checked: `npm run check:budget` after a build (the main script under 112 KB compressed, each page's script under 15 KB, the styles under 10 KB), and `src/test/budget.test.js` for photos (90 KB on pages, 200 KB in the photo viewer). `docs/front-end-principles.md` lists the ten principles the site is built to, how each one is checked, and the measured load times.
- No OGL/WebGL dependency, paid gallery library, API subscription, tracking scripts, or advertising pixels.

## Security and privacy boundaries

- The API keeps names, email addresses, scrambled passwords and nominations (see "Accounts" and `docs/backend-security-plan.md`). There is no private photo upload, payment processing or real voting.
- Visitors are advised not to share identity documents, precise addresses, banking information or sensitive beneficiary stories publicly.
- Source data is rendered with React's standard escaped text rendering, **not** injected as raw HTML.
- External links use `rel="noopener noreferrer"` with `target="_blank"` where relevant.
- Security headers (Content Security Policy, HSTS and others) are set in one place: `render.yaml`. Another host needs the same ones.
- A build leaves out every photo that still waits for consent, not only its place in the gallery (`frontend/vite.config.js`).
- The website must be served over HTTPS.
- Dependencies are pinned to the existing lockfile versions instead of `latest`; update them intentionally after review.
- This release is **not** evidence of completed penetration testing, WCAG conformance, POPIA compliance or deployment security. Those require additional assessment.

## Getting started

Requirements: Node.js 22.12+ and npm.

The first time, in the project folder:

```bash
npm run install:all                 # installs backend/ and frontend/
npm --prefix backend run setup      # makes backend/.env with a new encryption key (once)
```

Then, every time:

```bash
npm run dev
```

This starts the API (`http://127.0.0.1:8787/api/v1`) and the website (`http://localhost:5173`) in one terminal, each line marked `[backend]` or `[frontend]`. Ctrl+C stops both. Emails, links included, print on the `[backend]` lines.

| In the project folder | What it does |
| --- | --- |
| `npm run dev` | Starts both halves. |
| `npm run dev:frontend` / `npm run dev:backend` | Starts one half. |
| `npm test` | Runs both halves' tests. |
| `npm run build` | Builds both: `backend/dist/` and `frontend/dist/`. |
| `npm run check` | Everything to check before a release, in both halves. |

You can also work inside one folder: `cd frontend` or `cd backend`, then `npm run dev`, `npm test`, `npm run check`. In `frontend/`, `npm run check` covers formatting, lint, tests, the build, the size limits, the colour-token check and a dependency audit; `npm run preview` serves the build.

**Deploying:** `render.yaml` sets up the website, the API and the database on Render. Follow `docs/deploy-render.md`.

### The API

The API is the package in `backend/`: Node.js 22+, TypeScript, Fastify, PostgreSQL (through Drizzle), Argon2id for passwords and authenticator apps for staff. In development it needs no database server: it uses PGlite, a PostgreSQL that runs inside Node, and keeps its files in `backend/.data/`. Emails print in its terminal, links included.

The website's tests start the API themselves, so `npm install` in `backend/` is needed before `npm test` in `frontend/`. More, including adding staff, opening nominations and sending real emails, is in `backend/README.md`.

## Maintaining the gallery and awards records

Content is stored in:

- `src/data/stories.js` — editorial reflections, gallery items, partial awards-recipient entries and their references.
- `src/data/content.js` — campaign goals, programme details, annual awards milestones and official social links.

People can be recognised in the eight homepage photos. Everyone in them agreed (confirmed on 20 December 2026), and `IMAGE_SOURCE_MANIFEST.json` records it as `consent` for each one. Full-size originals stay in `photo-originals/`, which Git ignores.

When the hiking club has a new date, change `hike` in `frontend/src/data/content.js`. Until then the website says the next hike is coming soon.

Add photos **only when you have the right and consent to publish them**. Record every web image in `IMAGE_SOURCE_MANIFEST.json`, including crops (for example, a crop that leaves out faces) and which photo each came from. For each photo, collect source/photographer, rights, the date, event description, publish permission and additional guardian authorisation where children are identifiable. Ensure meaningful `photoAlt` text. Never silently represent illustrative imagery as documentary photography.

Each photo in `suppliedGalleryItems` (in `src/data/stories.js`) says whether anyone can be recognised in it. A photo with `showsFaces: false` (people seen from behind, or a crop that leaves faces out) can go up now. Any other photo stays hidden until the foundation has asked everyone in it, and a parent or guardian for any child, and adds `consent: true` to it. A photo with no `showsFaces` at all is treated as one with faces. A crop names the photo it came from with `cropOf`, and steps aside once that photo can go up, so an album never shows the same moment twice. Only mark a photo `showsFaces: false` after checking every face in it, at full size.

### Photos that are not ours

The photo of Pongolapoort Dam beside the hiking club is by Robert Cutts, shared on Wikimedia Commons under CC BY-SA 2.0. We resized it, cut a version with less sky for phones, and warmed the colours slightly; our changed copies are shared under the same licence. It shows the place, not our work, so the line under it names the place, the photographer and the licence. Keep that line for as long as the photo is used. Use photos from elsewhere only for places and things: never a photo of people that could be taken for people we help, and never in the gallery, which is for what the foundation has really done. Record each one in `IMAGE_SOURCE_MANIFEST.json` with its source, photographer, licence and what we changed.

Past winners listed in this version are **press-caption references only** from the 2024 Zululand Observer article, not a full or officially verified archive. Confirm exact name spelling, category, year and consent before adding official profiles. Do not invent testimonials, donation totals, campaign outcomes, event dates or winner biographies.

Current news sources used for the editorials:

- [Zululand Observer, 19 December 2024 — Pongola NPO recognises good deeds](https://www.citizen.co.za/zululand-observer/news-headlines/local-news/2024/12/19/pongola-npo-recognises-good-deeds/)
- [Daily Sun, June 2025 — Nqobizitha tournament reporting](https://www.snl24.com/dailysun/celebs/uzalo-stars-cebo-mthembu-and-thembinkosi-thwala-to-box-in-real-life-at-nqobizitha-tournament-in-kzn-20250608/)

## Before launching real community services

1. Approve the problem statement, foundation identity, official URLs, campaign facts and image permissions.
2. Provide a private, accessible reporting channel with consent, data-minimisation, documented retention periods, owner accountability and safeguarding for vulnerable beneficiaries (POPIA review).
3. Build protected server-side submissions with schema validation, rate limits, spam controls, sanitised uploads, encrypted storage in transit/at rest, fine-grained admin access, audit records and tested incident response.
4. Use an authorised payment processor and verify the beneficiary of payments; never collect card details directly in the frontend.
5. Before awards voting opens on this website, build what `docs/voting-system.md` describes: votes counted only from payments the provider confirms, approved and locked rules, a public list of every vote with its fingerprint, an independent check of the count, and a published way to question it.
6. Test with real low-end devices, South African mobile connectivity and assistive technologies; review accessibility against WCAG 2.2 AA.
7. Configure/verify security headers, HTTPS, hosting privacy, backups, CI tests and dependency updates on the actual hosting platform.

## Approved brand identity

The header, footer, admin and favicons show the **modern logo**: four hands reaching for one loaf, the idea of the first logo drawn again in flat shapes (`src/components/Emblem.jsx` and `Wordmark.jsx`, put together in `Logo.jsx`). SVG and PNG copies for print and social media are in `branding/modern/`. The first artwork is kept in `branding/`.

The footer credits **TABEXA Technologies**, who designed and developed the website. The original logo is `branding/tabexa-technologies-logo.jpg`; the copy the website shows is `frontend/public/images/tabexa-technologies.webp`.

The favicons use the same shapes on a green tile: `public/favicon.svg`, `public/favicon.png` (48 px, for browsers without SVG icons) and `public/apple-touch-icon.png` (180 px, for phone home screens).

The shaded artwork files are in `branding/` for print and other uses. Their lettering says "Nqobizitha Foundation", a shorter form of the full name, Nqobizitha Thabede Foundation.
