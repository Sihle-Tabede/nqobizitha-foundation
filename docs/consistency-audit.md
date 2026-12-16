# Consistency & Redundancy Audit

Audit date: 14 December 2026

> Update, 15 December 2026: this audit describes the code as it was on 14 December. Since then `src/components/PageHero.jsx` has been replaced by `PageHeader` on every page, and `src/admin/admin.css` has been removed: the admin now uses the shared components and tokens, with no blur, glow or raw colours. On 16 December the icons moved from `lucide-react` to React Icons (listed in `src/components/ui/icons.js`), `SectionHeading` and `Breadcrumbs` moved into `src/components/ui/`, and the unused `ErrorState`, `Skeleton`, `SiteHeader` and `SiteFooter` were removed. The current rules are in `docs/design-system.md` and `docs/component-library.md`.

Phase 0 is complete. No source code, routes, pages, data files or features were changed.

## Executive findings

The project has two partially independent systems:

1. The public Tailwind/React UI.
2. A separate admin CSS/React UI under `src/admin/`.

It also has newly added warm-editorial UI primitives in `src/components/ui/`, while many existing public components still use old Tailwind classes and custom CSS. As a result, the codebase currently contains more than one palette, more than one button/card/banner implementation, multiple copies of page headers and share/status patterns, and direct browser-storage access scattered across contexts and pages.

The intended canonical direction should extend the warm editorial tokens already introduced in `tailwind.config.js` and `docs/design-system.md`, rather than creating a new third palette.

## 1. Colour inventory

### Counts

| Category | Count / scope |
| --- | --- |
| Raw hex/rgb values in source | 191 matches across `src/index.css`, `src/admin/admin.css` and inline source |
| Raw hex/rgb matches in public/admin CSS | 190 in CSS; 91 in `src/index.css`, 99 in `src/admin/admin.css` |
| Tailwind palette/arbitrary colour uses | 338 matches across 40 JSX files |
| Direct warm semantic token uses | 60 matches across 19 JSX/CSS files |

The exact values and line references are too numerous to list individually here. The full source inventory is captured by:

- `src/index.css:1-220`
- `src/admin/admin.css:1-99` and subsequent values
- `src/pages/**/*.jsx`
- `src/components/**/*.jsx`

### Direct Tailwind palette usage

The largest remaining direct palette families are emerald, amber, slate, rose and red. Representative locations:

- Public home: `src/pages/Home.jsx:40-125`
- About: `src/pages/About.jsx:11-104`
- Awards: `src/pages/Awards.jsx:28-125`
- Campaign card: `src/components/CampaignCard.jsx:10-61`
- Footer: `src/components/Footer.jsx:24-88`
- Navbar: `src/components/Navbar.jsx:27-88`
- Admin UI: `src/admin/admin.css:1-99`

Examples that should merge:

| Existing values | Merge target |
| --- | --- |
| `emerald-950`, `#062b23`, `#102923`, `foundation.950` | `primary` / `surface-inverse` |
| `emerald-900`, `emerald-800`, `#064e3b`, `#1f4a3b`, `foundation.800/900` | `primary` and `primary-hover`, with a small shade scale |
| `emerald-50`, `emerald-100`, `#effaf3`, `foundation.50/100` | `surface-muted` / `primary-50` |
| `amber-400`, `#f4c84a`, `community.400`, terracotta accents | Decide one accent: existing warm editorial ochre or terracotta |
| `amber-50/100/200/300`, `#fff9e9`, `community.100/300` | `surface-muted`, `warning`, `preview` and `accent` as separate semantic meanings |
| `slate-950/900/800/700/600/500/400`, warm ink `#241f1a` | `ink`, `ink-muted`, `border` and surfaces |
| `red-900/700/50`, `rose-600/50`, `#992a39`, `#9b2f2f` | `danger` / `danger-foreground` |
| `green-50`, `#24704f`, success classes | `success` / `success-foreground` |
| `sky-50/200`, `#315d78` | `info` / `info-foreground` |
| White, `#fff`, warm cream `#fbf8f1`, sand `#f3eddf` | `surface`, `background`, `surface-muted` |

### Raw arbitrary values

Representative arbitrary values include:

- `src/pages/Home.jsx:65`, `src/pages/About.jsx:32-39`
- `src/pages/Campaigns.jsx:35-44`
- `src/pages/VotingPreview.jsx:30-44`
- `src/components/ui/*.jsx`
- `src/index.css:1-220`
- `src/admin/admin.css:1-99`

### Contrast check

Core warm editorial pairs already checked in `docs/design-system.md:56-83`:

| Pair | Ratio | Result |
| --- | ---: | --- |
| Warm ink `#241f1a` on cream `#fbf8f1` | 15.40:1 | Pass AA |
| Warm ink `#241f1a` on sand `#f3eddf` | 13.99:1 | Pass AA |
| White on deep forest `#15382f` | 12.82:1 | Pass AA |
| White on terracotta `#b84e38` | 5.02:1 | Pass AA |
| White on terracotta dark `#8f3928` | 7.54:1 | Pass AA |
| Preview `#6f4c16` on sand `#f3eddf` | 6.61:1 | Pass AA |
| Deep forest `#15382f` on cream `#fbf8f1` | 12.08:1 | Pass AA |
| Warm ink `#241f1a` on ochre `#c99a46` | 6.37:1 | Pass AA |

Unverified high-risk text pairs in existing JSX/CSS:

- Pale emerald/sand text over semi-transparent dark backgrounds.
- `text-slate-400/500/600` on cream and amber surfaces.
- `text-emerald-50/65/70/75/85` over forest, gold and image overlays.
- Gold/amber eyebrow and metadata text on cream or white.
- `text-white/65/75/85` over photos and translucent surfaces.
- Small admin text on pale green/amber/red surfaces.

These pairs must be measured after the final token mapping. No pair should rely on opacity as a text-contrast mechanism.

## 2. Typography inventory

### Font families

- Public root: `Inter, "Segoe UI", ui-sans-serif, system-ui, sans-serif` in `src/index.css:9-18`.
- Display: Georgia/Cambria/Times in `src/index.css:9-18` and `tailwind.config.js:56-59`.
- Admin: Manrope declaration in `tailwind.config.js:56-59`, but `src/admin/admin.css:1` declares Manrope and falls back to system sans-serif. No bundled Manrope source is present.
- Public components mostly use Tailwind sans/default classes.

Canonical proposal:

- Display: the currently configured editorial serif only if approved.
- Body: Segoe UI/system sans, with no external font download.
- Remove all Manrope-only declarations from admin CSS and use the canonical body family.
- Do not add a second expressive or web font until a self-hosted subset is approved.

### Sizes and weights

310 matched typography utility/value occurrences. Main public patterns:

| Role | Existing values |
| --- | --- |
| Eyebrow | 10 px, 11 px |
| Small metadata | 12 px |
| Body small | 14 px |
| Body | 15 px, 16 px |
| Large body | 18 px |
| Card title | 18 px, 20 px, 24 px |
| Section title | 30 px, 36 px, 44 px |
| Display | 36 px, 48 px, 60 px, clamp variants |

Weights currently include normal, medium, semibold, bold, extrabold and black. These should be mapped to:

- 400 body
- 600 emphasis
- 700 action/heading
- 800 display

Line heights repeat 1.05, 1.08, 1.12, 1.25, 1.5, 1.625, 1.75, 1.85 and fixed 20/24/28/32 px values.

Letter spacing includes tracking-tight, normal, `0.045em`, `0.16em`, `0.20em`, `0.22em`, `0.23em`, `0.25em` and ad hoc values.

Heading consistency:

- Most pages use `PageHero` h1 and section h2/h3.
- `src/components/Footer.jsx:45` and `src/components/Footer.jsx:70` add h2/h3 after page content.
- Account cards use strong labels instead of headings in `src/pages/Account.jsx:22`.
- Many page/card headings are forced to the old center alignment in `src/index.css:58-62`.
- Admin headings are left-aligned separately in `src/admin/admin.css:1-3`.

Canonical proposal:

- One h1 per public route.
- Page/section/card heading variants from one component.
- Sentence-case page headings.
- Named text tokens: `text-xs/sm/base/lg/xl/2xl/3xl/4xl/5xl`.
- Named display size and line-height pairs.

## 3. Spacing and layout

### Counts

178 spacing/radius/depth/arbitrary layout utility matches.

Existing:

- Container: `px-4`, `px-6`, `px-8`, `max-w-7xl` in `src/index.css:34`.
- Section spacing: `py-12/14/16/20/24`; desktop 64/80/96 px patterns.
- Card padding: `p-5/p-6/p-7/p-8/p-9/p-10`.
- Grids: 2/3/4 columns, repeated `gap-3/4/5/6/8/10`.
- Breakpoints: standard Tailwind `sm/md/lg/xl`, plus custom 320/359 px CSS in `src/index.css:115-120`.
- Arbitrary 700 px, 560 px and 650 px widths/heights in floating nav/gallery/admin CSS.

Canonical proposal:

- 4/8 px spacing scale.
- Section `sm/md/lg` padding tokens.
- Container width token.
- 16/24/32 px card padding variants.
- 12/16/24/32 px grid gaps.
- Remove per-file arbitrary section paddings.
- Keep standard breakpoints and document 320 px reflow.

## 4. Shape and depth

### Counts

178 radius/shadow/shape utility matches include 21 in `src/index.css`, 7 in admin CSS and repeated page/component usage.

Current radii:

- Full pills
- 8 px
- 11 px
- 12 px
- 13 px
- 14 px
- 16 px
- 19 px
- 22 px
- 24 px
- 25 px
- 32 px
- Arbitrary `rounded-[1.5rem]`, `rounded-[2rem]`

Canonical merge:

- `radius-sm`: 8 px
- `radius-md`: 16 px
- `radius-lg`: 24 px
- `radius-full`: full/pill

Shadows:

- Public: soft, card and modal tokens in `tailwind.config.js:80-84`.
- Admin: many repeated custom shadows in `src/admin/admin.css`.
- Inline card/nav/drawer shadows in public JSX.

Canonical proposal:

- `shadow-none`
- `shadow-soft`
- `shadow-card`
- `shadow-modal`

Z-index:

- Navbar 40
- Floating navigation 60
- Skip links 100/150
- Dialogs/native top layer
- Admin sidebar 85
- Mobile overlay values

Canonical proposal:

- `z-header`
- `z-navigation`
- `z-overlay`
- `z-modal`
- `z-notification`

## 5. Motion inventory

The code uses:

- 150 ms button/nav
- 160 ms card/link
- 180 ms icon
- 200 ms shared button
- 250 ms active component
- 320 ms floating navigation
- 400 ms reveal token

Representative locations:

- `src/index.css:50-220`
- `src/components/CircularGallery.jsx:38-73`
- `src/components/ui/Button.jsx:38-52`
- `src/components/ui/*.jsx`

Reduced-motion behavior exists in `src/index.css:58-63` and `src/index.css:115-120`.

Low-data mode currently pauses optional photographs in `src/components/AdaptiveImage.jsx:1-28`, but no shared reduced-motion/low-data helper exists. Card and carousel CSS motion can still run under low-data unless guarded.

Canonical proposal:

- `duration-fast=150ms`
- `duration-base=250ms`
- `duration-reveal=400ms`
- `ease-editorial`
- one `useLowMotion` convention
- no motion in low-data mode

## 6. Component redundancy inventory

### Duplicated wrappers

| Job | Existing implementations | Canonical |
| --- | --- | --- |
| Status banner | `src/components/StatusBanner.jsx`, `src/components/ui/StatusBanner.jsx`, `src/components/DemoNotice.jsx`, repeated inline amber blocks | `components/ui/StatusBanner` |
| Share bar | `src/components/ShareBar.jsx`, `src/components/ui/ShareBar.jsx`, repeated links | `components/ui/ShareBar` |
| Page header | `src/components/PageHero.jsx`, `src/components/ui/PageHeader.jsx`, manual About/NotFound headers | `components/ui/PageHeader` |
| Section heading | `src/components/SectionHeading.jsx`, repeated eyebrow/h2/copy blocks | `components/ui/SectionHeading` |
| Breadcrumbs | `src/components/Breadcrumbs.jsx`, no admin/public shared wrapper | `components/ui/Breadcrumbs` |
| Buttons | `src/index.css` `.btn-*`, `src/components/ui/Button.jsx`, inline Tailwind buttons | `components/ui/Button` |
| Cards | `.card`, `.pathway-card`, campaign/activity/event cards, repeated page cards | `components/ui/Card` variants |
| Modal/dialog | Gallery native dialog, admin custom modal/focus trap, UI dialog | `components/ui/Dialog` / `Modal` |
| Form fields | Nominate, eligibility, sign-in/sign-up, admin editor, UI form primitives | `components/ui/Form` |
| Empty/error/loading | `ui/States.jsx`, bespoke awards/gallery empty states, generic text fallback | `ui/States` |
| Header | public `Navbar.jsx`, admin topbar/sidebar; public and admin layouts differ intentionally | Public `SiteHeader`, admin `AdminLayout` |
| Footer | public `Footer.jsx`; no public layout wrapper | `SiteFooter` inside public layout |

### Near-duplicate cards

- `src/components/CampaignCard.jsx`
- `src/components/ActivityCard.jsx`
- `src/components/EventCard.jsx`
- `src/pages/Programmes.jsx`
- `src/pages/GetInvolved.jsx`
- `src/pages/Home.jsx`
- `src/pages/Account.jsx`

They vary on image, date, icon, status and CTA. Merge into named Card variants: `ProgrammeCard`, `CampaignCard`, `EventCard`, `StoryCard`, `AwardCard`, `PartnerCard`, `GalleryCard`.

### Duplicate image wrappers

- `src/components/AdaptiveImage.jsx`
- repeated `<picture>/<img>` in `src/components/Logo.jsx`
- `CircularGallery`
- Gallery dialog
- admin thumbnails

There is no shared low-data, consent, fallback and aspect-ratio contract. A single `Image` component is required.

### Export consistency

Mixed export style:

- 23 named/default exports and 16 UI barrel exports.
- `src/App.jsx:1-28` uses named route components and lazy imports.
- Context exports are named.
- Most pages and components use default export.

Canonical proposal:

- Components: one default export per file.
- Utilities/data/hooks: named exports.
- Data modules: named exports to support tree shaking.
- UI barrel export only for deliberate imports.

## 7. Icon and image inventory

### Icons

Lucide stroke defaults vary from 14 px to 36 px.

Representative:

- Metadata icons: 14-16 px.
- Card/action icons: 18-20 px.
- Feature icons: 24-27 px.
- Hero icon: 30-36 px.

Canonical proposal:

- `xs=14`, `sm=16`, `md=20`, `lg=24`, `xl=32`.
- Default stroke width 2.
- Decorative icons `aria-hidden=true`.
- Icon-only buttons use `IconButton`.

### Images

Aspect ratios:

- Hero: 470 px and ad hoc large blocks.
- Cards: 208 px/224 px/h-56.
- Gallery: 4:3.
- Logo: 1200:800 and 450:324.

Alt text:

- Gallery: `photoAlt` in `src/data/stories.js:47-160`.
- Decorative images: often `alt=""`.
- Stock images: explicitly labelled illustrative.
- Several public cards use decorative alt text even with adjacent text.

Canonical proposal:

- 16:9 hero
- 4:3 card
- 1:1 avatar
- 16:10? No confirmed third ratio needed.
- Shared `Image` for width/height, lazy, decode async, fallback, low-data and consent.
- No identifier can be shown until gallery consent is true.

## 8. Data and content duplication

### Foundation details

The foundation name appears across:

- `src/App.jsx:33-44`
- `src/components/Footer.jsx:38-70`
- `src/components/Logo.jsx:1-44`
- `src/pages/About.jsx:1-22`
- `src/context/DemoAuth.jsx:3`

Canonical location:

- Add `src/data/site.js`.
- Export canonical name, short name, location, socials, contact placeholders and registration placeholders.

### Social links

Canonical source currently:

- `src/data/content.js:11-20`

But links are consumed through `socialLinks` only; no hard-coded Facebook/Instagram duplicate search showed after review. Still move it to `site.js` so the complete public identity is one module.

### Campaign

Campaign object:

- `src/data/content.js:96-110`

Referenced by:

- `src/pages/Campaigns.jsx`
- `src/pages/Home.jsx`
- `src/components/CampaignCard.jsx`

It is mostly centralised but campaign copy and goal/route appear again in Home and Donate.

### Activities and events

Activities are central in `src/data/content.js:112-139`.

Potential duplication:

- Awards event details in `src/pages/Activities.jsx:20-28`
- Awards milestone data in `src/data/content.js:25-37`
- Awards routes and status text repeated across Awards pages.

Canonical reference:

- One event record per id.
- Award timeline record should drive every award page.

### Award categories

Canonical:

- `src/data/awardCategories2026.js`

No separate category list was found, but repeated category copy/status appears in page components and admin. Admin category counts are derived from the same module.

### Foundation location spelling

Current conventions are mixed:

- `Pongola (uPhongolo)`
- `Pongola`
- `uPhongolo`
- `KwaZulu-Natal`

Canonical use:

- Full location: `Pongola/uPhongolo, KwaZulu-Natal`
- Prefer `uPhongolo` for municipal/programme copy.
- Prefer `Pongola` only for place-name/route copy where it is the official local name.

### Name spelling

Canonical:

- Full: `Nqobizitha Thabede Foundation`
- Short: `Nqobizitha Foundation`
- Award: `Umuntu Ubongwa Esaphila Awards`

Avoid shortened names in accessible titles except logo/compact UI.

### Dates

Formats are inconsistent:

- `5 October 2026`
- `19 Dec 2024`
- ISO values in data
- Human dates in page copy

Canonical proposal:

- Display: `5 October 2026`
- Time: 24-hour `14:30`
- Date helpers: en-ZA / `Africa/Johannesburg`
- Currency: `R300,000`
- Phone: `+27 ...`

## 9. UI copy and pattern duplication

### Get involved labels

Current:

- `Get involved`
- `Get Involved`
- `Get involved`
- `Be part of the change`
- `Explore activities`
- `Volunteer`
- `Partner`

Canonical proposal:

- Main action: `Get involved`
- Specific cards: `Volunteer`, `Partner`, `Support`, `Explore awards`
- Section/hero CTA: sentence case.

### Preview status wording

Current variants:

- `Preview only`
- `Preview: nominations and voting are not open`
- `Test account only`
- `Demo`
- `Not open yet`
- `Coming soon?`
- `Preview only - no payment`
- `Ballot preview only`

Canonical proposal:

- `Preview only`
- `Not available yet`
- `No live submission`
- `No payment will be processed`
- `No vote was submitted`

Use one status component and one copy constant module.

### Empty/error copy

Repeated variants:

- `No items found`
- `Try changing or clearing filters`
- `No categories matched your search`
- Gallery withheld/approved pending copy
- `Could not load`
- `Try again`

Canonical proposal:

- `No results found`
- `Try changing or clearing the filters`
- `The page could not be loaded`
- `Try again`

No UI copy should be duplicated in more than one component/page.

## 10. Code and tooling inventory

### Storage calls

Direct storage operations:

- `src/admin/AdminWorkspace.jsx:34,49`
- `src/context/Preferences.jsx:7,20`
- `src/context/DemoAuth.jsx:11,15,36,46`
- `src/admin/AdminElections.jsx:17,37,44`

This is 10 direct calls, with 3 keys and one session key plus inconsistent try/catch fallback behavior.

Canonical:

- `src/lib/storage.js`
- `safeReadStorage`
- `safeWriteStorage`
- `safeRemoveStorage`
- JSON validation at read boundary
- quota/blocked-storage fallback notice

### Component naming

PascalCase React files generally follow convention.

Likely cleanup:

- `src/pages/Events.jsx` is not imported and has no route; the route redirects to `/activities` in `src/App.jsx:145`.
- `src/components/DemoNotice.jsx` duplicates status UI.
- The two old `StatusBanner`/`ShareBar` wrappers duplicate UI primitives.
- `src/components/ui/ShareBar.jsx` and `src/components/ui/StatusBanner.jsx` should be the only implementations.
- `src/components/StatusBanner.jsx` and `src/components/ShareBar.jsx` are compatibility wrappers that can be removed after imports are migrated.
- `src/components/Events.jsx`? no such file. `src/pages/Events.jsx` is dead and has no route direct import.

No deletion occurs in this phase.

### Export style

- Page and public components mostly use default exports.
- Data, contexts and UI `index.js` use named exports.
- Utility exports are mixed by design and may remain consistent if each folder defines a standard convention.

### Console calls

No `console.log` was found.

`src/components/ErrorBoundary.jsx:13` contains `console.error` only in development. It is appropriate, but production logging should exclude personal data and a future backend plan should define error telemetry.

### Dependencies

Direct dependencies:

- React
- React DOM
- React Router DOM
- Lucide

Direct dev dependencies:

- Vite
- React plugin
- Tailwind
- PostCSS
- Autoprefixer
- ESLint and related plugins
- Vitest and testing-library packages
- jsdom
- vitest-axe

No new dependency is clearly unused. Manual search should be followed by `npx depcheck` in Phase 4, if approved by the dependency rule.

## 11. Proposed canonical system

### Semantic palette

Keep the existing warm editorial system in `tailwind.config.js` and `docs/design-system.md`:

- `primary`
- `primary-foreground`
- `accent`
- `accent-foreground`
- `secondary`
- `background`
- `surface`
- `surface-muted`
- `surface-inverse`
- `border`
- `ink`
- `ink-muted`
- `ink-inverse`
- `success/foreground`
- `warning/foreground`
- `danger/foreground`
- `info/foreground`
- `preview/foreground`
- `focus-ring`

Existing foundation/communitiy/editorial semantic groups should be migrated into these names; they should not remain parallel public palettes.

### Typography

- One body family.
- One display family.
- Named text sizes.
- 400/600/700/800 weights.
- Sentence-case headings.
- 60-75 character body measure.

### Components

- `Button`
- `IconButton`
- `Card`
- `PageHeader`
- `Section`
- `Container`
- `Badge`
- `StatusBanner`
- `Modal/Dialog`
- `Form` primitives
- `EmptyState`
- `ErrorState`
- `Skeleton`
- `Image`
- `Timeline`
- `Steps`
- `Accordion`
- `FilterBar`
- `ShareBar`
- `SiteHeader`
- `SiteFooter`

### Wording

- `Get involved`
- `Preview only`
- `Not available yet`
- `No live submission`
- `Try again`
- `No results found`
- `Try changing or clearing the filters`

### Naming and spelling

- Full foundation name in editorial copy.
- Short name only in compact UI/logo.
- `Umuntu Ubongwa Esaphila Awards`.
- `uPhongolo` in municipal context.
- `Pongola` in route/place context.
- South African/British English: `organisation`, `programme`, `colour`, `centre`.
- Date helper for `en-ZA`.
- 24-hour time.
- `R` currency.
- `+27` phone format.

## 12. Migration plan

### Phase 1: Tokens

- Consolidate tailwind.config.js and CSS variables.
- Remove raw hex/rgb and arbitrary colour classes.
- Map existing emerald/amber/slate usage to semantic tokens.
- Define typography, spacing, radius, shadow, z-index and motion.
- Add `npm run check:tokens`.

### Phase 2: Components

- Retire duplicate StatusBanner, ShareBar and PageHero variants.
- Build one public layout and one admin layout.
- Consolidate card variants.
- Add the shared Image component.
- Convert repeated form blocks.
- Keep only one UI primitive export path.

### Phase 3: Data and copy

- Add `src/data/site.js`.
- Create `src/content/ui-strings.js`.
- Centralise campaign/event/programme/reflection references.
- Add date/currency/phone formatters.
- Replace direct storage calls with `src/lib/storage.js`.

### Phase 4: Code conventions

- Standardise PascalCase components/camelCase utilities.
- Remove confirmed dead files and compatibility wrappers.
- Remove unused imports/dependencies and run Prettier.
- Update design-system usage rules.

### Phase 5: Verification

- Repeat this inventory.
- Report before/after counts.
- Run lint, build, token check and tests.
- Check keyboard/reduced-motion on Home, Campaign, Awards, Gallery and Admin.
- Test 375 px and 1280 px across every route.

## 13. Proposed counts and targets

Targets are not behaviours but canonical cleanup targets:

| Metric | Audit baseline | Phase 5 target |
| --- | ---: | ---: |
| Hex/rgb matches in source | 191 | 0 outside token/CSS definition file |
| Direct Tailwind palette/arbitrary colour matches | 338+ | 0 in components |
| Typography utility patterns | 310 | Canonical named token set |
| Spacing/radius/layout pattern matches | 178+ | Canonical 4/8 spacing/radius tokens |
| Direct storage calls | 10 | 1 storage helper module |
| Status/banner implementations | 4+ | 1 |
| Share implementations | 2+ | 1 |
| Page header implementations | 2+ and manual copies | 1 |
| Card implementations | 7+ | Named card variants |
| Foundation-name definitions | 5+ | 1 |

## 14. TO CONFIRM items

- Exact approved brand primary, accent and secondary hex values.
- Whether terracotta or ochre is the preferred primary accent.
- Whether the foundation name "Nqobizitha Thabede Foundation" must always be the accessible title.
- Approved public location wording.
- Canonical contact details and phone format.
- Confirmed campaign values and award dates.
- Whether the public account/demo routes remain visible.
- Whether `src/pages/Events.jsx` may be deleted after confirming no external path depends on it.

Phase 0 was completed as a no-code audit before later implementation phases.

## 15. Phase 1 implementation status

Implemented:

- Added semantic CSS variables in `src/styles/tokens.css`.
- Added semantic Tailwind mappings in `tailwind.config.js`.
- Migrated public and admin direct palette usage to primary/accent/surface/ink/state tokens.
- Migrated arbitrary surface and raw CSS values to semantic variables.
- Added `scripts/check-tokens.mjs` and `npm run check:tokens`.
- Included token checking in `npm run check`.
- Removed legacy foundation/editorial/community Tailwind colour groups.
- Restored all accidental foundation-brand wording changes from the bulk migration.

Verified:

- `npm run lint`: passed.
- `npm run test`: 12 tests passed.
- `npm run build`: passed.
- `npm run check:tokens`: passed.
- `npm audit --audit-level=high`: 0 vulnerabilities.

## 16. Phase 2 implementation status

Implemented:

- Added a shared `PublicLayout` with header, main landmark and footer.
- Added `SiteHeader` and `SiteFooter` layout entry points.
- Added an `AdminLayout` wrapper for the build-gated admin workspace.
- Added the canonical UI `Image` component with low-data and error fallbacks.
- Migrated page, card and gallery image usage to the UI image component.
- Migrated status banners and sharing controls to one UI implementation.
- Added Card variants for programme, campaign, event, story, award, gallery and partner presentations.
- Migrated the Gallery modal to the shared UI dialog component.
- Removed the old `AdaptiveImage`, `StatusBanner`, `ShareBar` and `DemoNotice` copies.

Verified:

- `npm run lint`: passed.
- `npm run test`: 12 tests passed.
- `npm run build`: passed.
- `npm run check:tokens`: passed.
- Dev server root, CSS and representative routes returned HTTP 200.
- Production preview root and representative routes returned HTTP 200.
- The confirmed white-screen CSS issue was resolved by a clean Vite restart and semantic token validation.

## 17. Phase 3 implementation status

Implemented:

- Added `src/data/site.js` as the source for foundation name, short name, location, description, social links and unconfirmed contact/registration placeholders.
- Updated public metadata, shared navigation/footer, contact/about pages, admin reference content and stories to use the central site data.
- Added `src/content/ui-strings.js` for shared preview status and browser-storage messages.
- Added `src/lib/format.js` for en-ZA dates, 24-hour times, ZAR currency and South African phone-number formatting.
- Replaced direct browser-storage access in preferences, demo authentication, election planning and the admin workspace with `src/lib/storage.js`.
- Added validation/fallback results for storage reads, quota/size-aware writes and explicit remove/write failures.
- Reused the canonical campaign goal in the donation preview and campaign page; replaced duplicated currency formatting with the shared formatter.
- Validated persisted admin timestamps before formatting.
- Added focused tests for storage validation/failure/size handling and locale-specific formatters.

Not supplied and therefore left unset in `src/data/site.js`: public phone number, email address, NPO number and PBO number.

Verified:

- `npm run check`: passed.
- ESLint: passed.
- Vitest: 18 tests passed.
- Production build: passed.
- Token check: passed.
- `npm audit --audit-level=high`: 0 vulnerabilities.

## 18. Phase 4 implementation status

Implemented:

- Added Prettier configuration plus `npm run format` and `npm run format:check`; formatting checks now run as part of `npm run check`.
- Formatted JavaScript, JSX, CSS, root configuration, and manifest files consistently.
- Added JSX-aware unused-variable linting and removed the unused `Users` import from `src/admin/AdminWorkspace.jsx`.
- Documented PascalCase component/camelCase utility naming, export conventions, shared component usage, and formatting/storage/data rules in `docs/design-system.md`.
- Removed the unused `@testing-library/user-event` dependency after confirming it had no test or application imports.
- Searched for console logging; no `console.log`, `console.debug`, or `console.info` calls were found.

Removed with user approval:

- `src/pages/Events.jsx`, an unimported page that was not reachable through the application.
- `src/components/EventCard.jsx`, which was only used by the orphaned page.

The existing `/events` redirect to `/activities` remains unchanged. No route or data file was removed.

Verified:

- `npm run check`: passed.
- Prettier check: passed.
- ESLint: passed.
- Vitest: 18 tests passed.
- Production build and token check: passed.
- `npm audit --audit-level=high`: 0 vulnerabilities.

Phase 5 verification is complete; see the refreshed inventory and verification results below.

## 19. Phase 5 verification status

### Refreshed inventory

Current scan: 80 JavaScript, JSX and CSS source files; there are no standalone SVG files. Raw-colour checks and class counts were rerun across JavaScript, JSX and CSS; the baseline used occurrence counts, while several current layout figures below are distinct-token counts, so those figures are not directly comparable.

| Metric | Phase 0 baseline | Phase 5 result |
| --- | ---: | ---: |
| Raw hex/rgb/hsl values outside the token file | 191 matches | 0 |
| Raw colour values in `src/styles/tokens.css` | Not separated | 42 |
| Direct Tailwind palette or arbitrary colour classes | 338+ matches | 0 |
| Text-size Tailwind utilities | 310 typography matches* | 9 distinct utility patterns |
| CSS `font-size` values | Included in baseline | 17 distinct declarations |
| Spacing/layout utilities | 178+ spacing/radius/depth matches* | 86 distinct utility patterns |
| Radius utilities / CSS radius values | Included in baseline | 5 utility variants / 23 CSS values |
| Shadow utilities / CSS shadow values | Included in baseline | 8 utility variants / 18 CSS values |
| Browser-storage operations outside shared helper | 10 | 0 |
| Foundation-name definitions in canonical site data | 5+ scattered definitions | 1 |
| Social URLs in canonical site data | Previously split | 5 |

*The Phase 0 typography and spacing figures counted broad pattern matches, not just distinct values. The current sub-counts use a narrower scan and should be treated as an updated inventory, not a like-for-like reduction percentage.

The only browser storage API access is inside `src/lib/storage.js`; the additional `localStorage` text in `src/admin/AdminWorkspace.jsx` is a user-facing privacy notice, not an access.

### Responsive and accessibility verification

- The route sweep covered 23 paths at 375 px and 1280 px. All returned HTTP 200; no horizontal overflow, broken images or client-side errors were observed.
- Representative screenshots were reviewed at both viewport widths. The mobile navigation shortens labels and stays within the viewport; no unintended layout inconsistency was identified.
- On initial load, the first Tab reaches “Skip to main content”. After client-side navigation, focus moves to the main landmark. The latter is also verified in the browser under React Strict Mode.
- The regression test wraps the app in `StrictMode` and confirms the initial route does not steal focus from the skip link.
- Under `prefers-reduced-motion: reduce`, measured transition and animation durations were 0.01 ms.
- Gallery filtering responded to keyboard activation. No story cards are currently shown because approved gallery content is consent-gated; the pending-approval notice is displayed.
- `/admin` redirects to `/` because the admin preview is build-gated in this environment; its interface could not be visually or keyboard-tested.

### Phase 5 files changed

- `src/App.jsx` — made route focus and scroll effects respond only to actual location changes, avoiding initial focus theft during Strict Mode effect replay.
- `src/test/appAccessibility.test.jsx` — added Strict Mode coverage for initial focus.
- `docs/consistency-audit.md` — added the refreshed inventory and verification results.

No files were deleted in Phase 5.

### Verification

- `npm run check`: passed.
- Prettier check and ESLint: passed.
- Vitest: 19 tests passed.
- Production build: passed.
- `npm run check:tokens`: passed.
- `npm audit --audit-level=high`: 0 vulnerabilities.

### Remaining confirmations

- Confirm the foundation-approved primary/accent colours and public contact details.
- Confirm campaign targets, routes, dates and other figures before they are presented as final.
- Enable the admin preview only when its deployment and access model are approved.

All five consistency phases are complete. No additional code phase is proposed; proceed with the remaining foundation confirmations before enabling live submissions, donations or admin access.
