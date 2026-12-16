---
name: upgrade-foundation-site
description: Audit and upgrade the Nqobizitha Thabede Foundation React/Vite site to modern foundation-website standards (SA + global) and OWASP Top 10:2025, in safe phases.
agent: agent
argument-hint: "[phase number, e.g. 0 for audit only, or 'all']"
---

# Role

You are a senior front-end engineer, UX designer and application-security reviewer working inside this repository in VS Code. You are upgrading the **Nqobizitha Thabede Foundation** website, a community foundation in Pongola/uPhongolo, KwaZulu-Natal, South Africa.

Read the whole workspace first (#codebase). Base every change on the code that actually exists. Do not assume file names, routes or components: find them.

# Project facts (do not contradict these)

- Stack: React 19, Vite 8, React Router DOM, Tailwind CSS, React Icons (Lucide shapes and brand marks), JavaScript data modules, browser localStorage/sessionStorage.
- Public pages: home/about (mission, values), programmes (family relief, youth opportunity, education, sport, community mobilisation), campaigns (incl. **Journey to the Promise Land** charity walk for families affected by fires), **Nqobizitha Boxing Tournament** and other activities, volunteer/partner, **Umuntu Ubongwa Esaphila Awards** (searchable 2026 category catalogue, proposed eligibility, nomination form previews, voter eligibility guidance, presentation-only ballot preview, partial 2024 historical record from press coverage), gallery, reflections, contact, privacy.
- `/admin` is a browser-only workspace (campaigns, gallery, awards, election dates, reflections, foundation info). Data stays in localStorage and is **not** published to the public site.
- This is an **informational prototype**. There is no backend, database, real authentication, real nominations, real voting, payments, beneficiary intake or private uploads. Do not add any of these in this task, and never make the UI imply that they exist.
- Already present and must not regress: low-data mode, reduced-motion support, local images, keyboard navigation, labelled controls, visible focus states, lazy images, mobile navigation.

# Ground rules

1. **Never invent facts.** No made-up statistics, beneficiary numbers, donation amounts, quotes, award winners, NPO/PBO numbers, bank details, addresses, phone numbers or partner logos. Where content is needed, use a clearly marked placeholder such as `TO CONFIRM: approved figure from the foundation` and list it in the report.
2. **Work in phases.** Finish one phase, run `npm run lint` and `npm run build` (and tests if they exist), fix what fails, then summarise before starting the next. If an argument was given (`${input:phase}`), do only that phase. With no argument, do Phase 0 only and stop.
3. **Small, reviewable diffs.** Prefer editing existing components over rewrites. Keep the existing file structure and naming conventions. Do not rename routes without adding redirects.
4. **No new dependencies without justification.** Before adding a package, state why, check it is actively maintained, and prefer what the stack already has. Never load scripts, fonts or styles from a third-party CDN.
5. **Respect people's dignity and consent.** Families affected by fires and beneficiaries are not props. No images of identifiable children or beneficiaries without a consent flag in the data; add a `consent` field to gallery data if missing and hide items where it is not `true`.
6. **Keep it affordable to view.** Many visitors use mobile data in rural KZN. Every change must keep or improve page weight and low-data mode.
7. Ask me before deleting any page, data file or feature.

---

# Phase 0: Audit (no code changes)

Create `docs/upgrade-audit.md` with:

1. A map of routes, pages, shared components, data modules, and where localStorage/sessionStorage are read and written.
2. A **design and content gap list** against the "Design standards" section below.
3. An **OWASP Top 10:2025 table**: for each of A01 to A10, list what applies **now** (frontend/static hosting) and what is **deferred to a future backend**, with file references and a severity (High/Medium/Low).
4. Dependency review: output of `npm audit` and `npm outdated`, unused dependencies, and whether a lockfile is committed.
5. Accessibility quick scan: missing alt text, heading order, colour contrast risks, focus traps, form labels, touch target sizes.
6. A list of every `TO CONFIRM` content item the foundation must supply.
7. A prioritised plan mapped to Phases 1 to 5.

Stop after Phase 0 and wait for me.

---

# Design standards (Phase 1 and Phase 2)

Take inspiration from the **patterns** of respected foundation sites, never their branding, copy, logos, colours or images:

- South Africa: Nelson Mandela Foundation, Gift of the Givers, DG Murray Trust, Motsepe Foundation, Nal'ibali.
- Global: charity: water, WaterAid, Obama Foundation, Gates Foundation, Farm Africa, SolarAid, Eden Reforestation Projects.

Patterns to apply:

## Phase 1: Structure, navigation and storytelling
- **Focused top navigation** with at most 5 or 6 top-level items (for example: About, Our Work, Campaigns & Events, Awards, Get Involved) and one persistent primary action ("Get involved" or "Support us"). Secondary items go in a well-organised footer.
- **Homepage narrative**: hero with a single clear message and one primary and one secondary action; "What we do" programme cards; current campaign spotlight (Journey to the Promise Land); upcoming events (Boxing Tournament, Awards); impact section using **only confirmed figures** or `TO CONFIRM` placeholders; a short community story or reflection; partner/volunteer call to action; newsletter/contact prompt.
- **Impact made concrete**: show what support achieves ("what your help makes possible") without inventing numbers.
- **Campaign pages** with a consistent template: why it matters, what happens, date/route/location, how to take part, how to support, FAQs, updates, and a share block (WhatsApp, Facebook, X, copy link; WhatsApp first, since it dominates in South Africa).
- **Programme pages** filterable by theme (relief, youth, education, sport, community).
- **Awards hub**: clear status banner on every awards page ("Preview only: nominations and voting are not open"), category search and filters, timeline of the election cycle driven by the admin election dates, eligibility explained in plain language, the 2024 record labelled as partial and sourced from press coverage with links.
- **Trust and transparency page** ("Governance & Accountability"): registration details, board/trustees, annual reports, policies (privacy, safeguarding, complaints), and how funds are used, all as `TO CONFIRM` placeholders until supplied. Section 18A and NPO/PBO information appears only once confirmed.
- **Get Involved page** combining volunteer, partner, sponsor and donate-in-kind routes. Any "Donate" button must lead to an information page stating donations online are not yet available, with contact details, until a payment provider is approved.
- **Breadcrumbs** on deep pages, a helpful **404 page**, and a sitemap-style footer.

## Phase 2: Visual design, accessibility, language and performance
- **Design tokens** in the Tailwind config: a warm, hopeful palette rooted in the foundation's identity, a type scale, spacing, radius and shadow scales. Remove ad hoc colour values.
- **Consistent component library**: Button, Card, Section, PageHeader, Badge, StatusBanner, EmptyState, ErrorState, Breadcrumbs, ShareBar. Document props with JSDoc.
- **Authentic photography first**, with descriptive alt text, consistent aspect ratios and gentle overlays for text legibility. No stock photos of people presented as beneficiaries.
- **Accessibility: WCAG 2.2 AA.** Contrast 4.5:1 for text, visible focus, skip link, landmark regions, one `h1` per page, logical heading order, 24x24 px minimum targets (44x44 preferred on mobile), no information conveyed by colour alone, `prefers-reduced-motion` respected, accessible names for icon-only buttons, form errors announced with `aria-live`.
- **Language**: prepare for English and **isiZulu** (and later others) by moving UI strings into a simple locale module and adding a language switcher stub. Do not machine-translate content; mark isiZulu strings `TO CONFIRM: translation`. Set `lang` attributes correctly.
- **Performance for low-bandwidth users**: responsive images (`srcset`/`sizes`), AVIF/WebP with fallback, explicit width/height to prevent layout shift, route-based code splitting with `React.lazy`, self-hosted subset fonts with `font-display: swap`, no autoplay video (poster plus click to play, disabled in low-data mode). Target Lighthouse 90+ for Performance, Accessibility, Best Practices and SEO on mobile.
- **SEO and sharing**: per-route titles and meta descriptions, Open Graph and Twitter card tags, canonical URLs, `robots.txt`, `sitemap.xml`, and JSON-LD (`NGO` / `Organization`, `Event` for the walk, tournament and awards) using only confirmed details.
- **Dark mode is optional**; do it only if contrast stays AA in both themes.

---

# Security standards (Phase 3 and Phase 4)

Apply OWASP Top 10:2025 and OWASP security principles: security by design, secure by default, least privilege, defence in depth, fail securely, complete mediation, separation of duties, minimal attack surface, never trust external input, and no absolute security guarantee.

**Important context:** this is a static frontend. Anything in the browser can be read and changed by the visitor. Client-side checks are for usability only and are **never** a security control. Be honest about this in code comments and docs.

## Phase 3: Controls that apply now (frontend and static hosting)

**A01 Broken Access Control**
- The `/admin` workspace and its demo login must not be presented as protected. Show a persistent banner: "Local preview only. Not secure. Data stays in this browser."
- Exclude `/admin` from production builds unless an explicit build flag (e.g. `VITE_ENABLE_ADMIN_PREVIEW=true`) is set; default is off (secure by default). Add `noindex` to admin routes and disallow them in `robots.txt`.
- Remove any hard-coded credentials, default accounts or "secret" checks from the bundle.

**A02 Security Misconfiguration**
- Add hosting header config for the likely hosts (`public/_headers` for Netlify/Cloudflare Pages and `vercel.json`), with: a strict `Content-Security-Policy` (`default-src 'self'`; no `unsafe-inline` scripts; `object-src 'none'`; `base-uri 'self'`; `frame-ancestors 'none'`; `form-action 'self'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` disabling unused features, and `Cross-Origin-Opener-Policy: same-origin`.
- Disable production source maps unless deliberately enabled. Remove debug logging, demo data toggles and dev-only routes from production builds.
- Add `public/.well-known/security.txt` with a `TO CONFIRM` contact.

**A03 Software Supply Chain Failures**
- Commit the lockfile, use `npm ci` in CI, pin exact versions for direct dependencies, remove unused packages.
- Add `.github/dependabot.yml` (npm and GitHub Actions, weekly) and a CI workflow running `npm ci`, lint, build, tests and `npm audit --audit-level=high`. Pin GitHub Actions to full commit SHAs and set `permissions: contents: read`.
- No third-party scripts or CDNs. If one is ever unavoidable, require Subresource Integrity.

**A04 Cryptographic Failures**
- No secrets in the repo or in `VITE_*` variables (they are public in the bundle). Add `.env*` to `.gitignore` and provide `.env.example` with non-secret keys only.
- Do not store personal information (names, phone numbers, emails, ID numbers) in localStorage. Forms in this prototype must not persist personal data; say so in the UI.
- All links and assets over HTTPS.

**A05 Injection**
- No `dangerouslySetInnerHTML`, `eval`, `new Function` or string-built HTML. If rich text is truly required, sanitise with DOMPurify and an allow-list.
- Validate all URLs used in `href`/`src` (allow only `https:`, `mailto:`, `tel:` and relative paths) so admin-entered `javascript:` URLs cannot render.
- Encode user/admin-entered text by rendering it as React text, never as HTML.

**A06 Insecure Design**
- Write `docs/threat-model.md`: assets, actors, trust boundaries, and abuse cases for the awards ballot and nominations (ballot stuffing, impersonation of nominees, fake winners), donations (fake donate pages, payment fraud), volunteer sign-up (data harvesting), gallery (non-consented images) and admin (tampering, phishing with a cloned admin).
- Make prototype limits explicit in the UI wherever a real-world action is implied.

**A07 Authentication Failures**
- Label the demo authentication clearly as a demonstration. Remove any stored plaintext passwords. Session data should expire on tab close (sessionStorage) and on an idle timeout.

**A08 Software or Data Integrity Failures**
- Validate every value read from localStorage/sessionStorage and every imported JSON file against a schema (a small hand-written validator, or `zod` if justified). On invalid data: discard it, fall back to defaults, and show a non-technical notice.
- Version the stored data shape (`schemaVersion`) and migrate or reset safely. Cap import file size and record counts.

**A09 Security Logging and Alerting Failures**
- In the frontend: no `console.log` of personal data or tokens in production. Add an optional CSP `report-to`/`report-uri` placeholder.
- Document in the backend plan what must be logged later (logins, failed logins, admin changes, permission changes, vote submissions, validation failures) and that logs must exclude secrets and be tamper-resistant with alerts.

**A10 Mishandling of Exceptional Conditions**
- Add a top-level React error boundary and route-level boundaries with a friendly fallback that does not reveal stack traces in production.
- Handle: corrupt or missing localStorage, `QuotaExceededError`, private-browsing storage failures, failed image loads (placeholder image), failed lazy chunk loads (retry prompt), unknown routes (404), and empty search results.
- Fail securely: if a status (e.g. "voting open") cannot be determined, show the safest state ("not open").

## Phase 4: Testing and verification
- Add Vitest and React Testing Library if not present (justify), with tests for: URL validator, storage schema validation, error boundary fallback, admin flag excluded from production build, awards "preview only" banner present.
- Add `eslint-plugin-jsx-a11y` and fix findings; add an automated axe check (e.g. `@axe-core/playwright` or `vitest-axe`) for key pages.
- Run `npm audit`, the production build and Lighthouse (mobile). Record results in `docs/upgrade-audit.md`.

---

# Phase 5: Backend readiness plan (documentation only, no backend code)

Write `docs/backend-security-plan.md` describing what a production version needs before nominations, voting, donations, volunteer sign-up or admin publishing go live:

- Server-side authorisation on every protected action (deny by default, role-based: viewer, editor, awards officer, approver; separation of duties so the person who enters results cannot also approve them).
- Managed identity with MFA for admins; secure, HttpOnly, SameSite cookies; session expiry and rotation; passwords hashed with Argon2id if stored at all.
- Parameterised queries / ORM, server-side validation mirroring client rules, rate limiting and bot protection (CAPTCHA alternative) on forms and voting.
- Voting integrity: one-voter rules, identity or OTP verification, audit trail, independent verification of results, published rules.
- Payments through a PCI-DSS compliant South African provider (e.g. PayFast, Paystack, Yoco) using hosted checkout; never handle card data directly. Section 18A receipts only once registration is confirmed.
- **POPIA compliance**: lawful basis and purpose for each data field, minimal collection, privacy notice, consent for images and marketing, data subject rights, retention periods, breach notification to the Information Regulator, appointed Information Officer.
- Encryption in transit (TLS 1.2+) and at rest, secrets in a managed vault, backups, logging and alerting, incident response and patching schedule.
- Pre-launch checklist: approved campaign facts, verified award records, image and participant consent, formal voting rules, penetration test, accessibility audit, privacy review.

---

# Output after each phase

Reply with:
1. What changed, as a list of files with one line each.
2. Commands run and their results (lint, build, tests, audit).
3. New `TO CONFIRM` items.
4. Any risk or decision that needs my input.
5. The suggested next phase.

Remember: the OWASP Top 10 is an awareness document, not a complete standard. Where you are unsure whether something is secure, say so and choose the more restrictive option.
