# UI/UX Audit - Phase 0

Audit date: 2026-12-14

> Update, 15 December 2026: this audit describes the code as it was on 14 December. Since then `src/components/PageHero.jsx` has been replaced by `PageHeader` on every page, and `src/admin/admin.css` has been removed: the admin now uses the shared components and tokens, with no blur, glow or raw colours. On 16 December the icons moved from `lucide-react` to React Icons (listed in `src/components/ui/icons.js`), `SectionHeading` and `Breadcrumbs` moved into `src/components/ui/`, and the unused `ErrorState`, `Skeleton`, `SiteHeader` and `SiteFooter` were removed. The current rules are in `docs/design-system.md` and `docs/component-library.md`.

This is a read-only UI/UX audit for the redesign brief. No application code, content or visual styles were changed.

## 1. Sitemap and page section order

### Public routes

| Route | Page | Sections in current order |
| --- | --- | --- |
| `/` | Home | Dark foundation hero; About preview; three engagement cards; campaign spotlight; upcoming boxing/awards cards; awards/reflections cards; image gallery preview; footer |
| `/about` | About | Page hero; story and stock image; values cards; founder/leadership feature; local recognition callout; TVET/skills ambition |
| `/programmes` | Programmes | Page hero; theme filter; programme card grid; get-involved dark call-to-action |
| `/campaigns` | Campaigns | Page hero; featured campaign card; route/purpose and participation panels; FAQ accordion; share bar; transparency section; official-channel update callout |
| `/activities` | Activities | Page hero; activity/award feature; activity card grid; gallery link; confirmed-date status callout |
| `/events` | Legacy redirect | Redirects to `/activities` |
| `/gallery` | Gallery | Page hero; explanatory copy; category filters; status/empty state; gallery card grid; native lightbox dialog; contact callout |
| `/reflections` | Reflections | Page hero; editorial summary panel; reflection card list; story-sharing callout |
| `/awards` | Awards hub | Page hero; breadcrumbs; persistent preview banner; overview and actions; category search/filter; category requirement cards; nomination journey; past-winners record; voting unavailable banner |
| `/awards/nominate` | Nomination preview | Page hero; breadcrumbs; preview banner; local draft form; eligibility checklist; review state |
| `/awards/eligibility` | Voter eligibility | Page hero; breadcrumbs; preview banner; residence route choice; evidence checklist; proposed verification journey |
| `/awards/vote` | Voting preview | Page hero; breadcrumbs; preview banner; category selector; placeholder ballot; review/complete preview state |
| `/get-involved` | Get involved | Page hero; participation pathway cards; volunteer section; partner/sponsor section; awards involvement section |
| `/donate` | Donate preview | Page hero; campaign summary; non-transactional amount selector; preview confirmation state |
| `/request-assistance` | Assistance status | Page hero; dignity explanation; not-open warning; future preparation guidance; emergency disclaimer |
| `/contact` | Contact | Page hero; public-channel cards; location and safety notice |
| `/privacy` | Privacy and safety | Page hero; guidance cards; pre-launch privacy requirements; contact actions |
| `/governance` | Governance and accountability | Page hero; breadcrumbs; placeholder cards for registration, trustees, reports and policies |
| `/sign-in` | Member preview sign-in | Preview notice; member-preview entry action; sign-in status state |
| `/sign-up` | Member preview sign-up | Preview notice; temporary member-entry action; status state |
| `/account` | Community account preview | Page hero; test-account warning; account identity; awards and involvement shortcuts |
| Unknown route | 404 | Friendly not-found message; return-home and programmes actions |

### Build-gated route

| Route | Page | Purpose |
| --- | --- | --- |
| `/admin` and `/admin/*` | Local administration preview | Dashboard, campaigns, gallery, awards, elections, reflections, foundation profile and local planning tools |

The admin preview is outside the normal default production build and is already labelled as non-secure/local-only.

## 2. Current visual design inventory

### Colour families

The public site uses a green-led palette with gold accents and small rose/danger cues.

| Role | Current examples | Use |
| --- | --- | --- |
| Foundation deep green | `#062b23`, `#064e3b`, `#065f46`, `emerald-950/900/800` | Headers, footer, primary areas, buttons |
| Foundation fresh green | `emerald-50/100/700`, `#047857`, `#066c4e` | Surface highlights, icons and selected states |
| Warm gold | `#f4c84a`, `amber-400/300/200/100`, `#a16207` | Main conversion action, eybrows and highlights |
| Warm off-white | `#fbfaf6`, `#f8f7f0`, sand/cream surfaces | Page and card backgrounds |
| Neutral text | `#162119`, `slate-950/900/800/700/600/500/400` | Primary and secondary copy |
| Semantic rose/red | `red-900/700/50`, `rose-50/600`, `#992a39` | Errors and warnings |
| Preview/warning | `amber-50/200/300/950` | Prototype notices and status |
| Borders and muted backgrounds | `slate-200/100/50`, emerald/slate/white alpha borders | Cards, fields and dividers |

The source contains well over 100 ad hoc hex/rgba values across public and admin CSS. Tailwind tokens define foundation and community families, but most components still mix ad hoc Tailwind colors, arbitrary hex values and plain CSS values. This creates risk of inconsistent contrast and means a redesign would benefit from removing `emerald-*`, `amber-*`, `slate-*` and raw hex usage except inside semantic token definitions.

### Typography

Current public typography is system sans-serif rather than the Tailwind `Manrope` declaration, because no matching self-hosted Manrope source or webfont face is loaded.

| Area | Current pattern |
| --- | --- |
| Hero title | 36/48/60 px, extra-bold, tight leading |
| Section title | 30/36/44 px, extra-bold, tight leading |
| Card title | 18/20/24/30 px, extra-bold |
| Body copy | 14/15/16 px, 24/28/32 px line-height |
| Eyebrow | 10/11 px, extra-bold, uppercase, wide tracking |
| Metadata | 11/12 px, bold, often low contrast |

Inconsistent text alignment is imposed globally by `main :is(h1,h2,h3) { text-align: center; }`. This forces headings to be centered even where a left-reading editorial layout would improve comprehension. Home, card grids and feature stories mix centered and left-aligned patterns because global CSS is combined with page-level utilities.

### Spacing

| Type | Current values |
| --- | --- |
| Section padding | `py-16`, `py-20`, `py-24`, plus ad hoc `py-12/14/16/20` |
| Page container | `px-4`, `px-6`, `px-8`, `max-w-7xl` |
| Card padding | 20/24/28/32/36 px, commonly `p-6/p-7/p-8/p-9/p-10` |
| Stack spacing | 12/16/20/24/28/32/40 px and larger |
| Grid gaps | 12/16/20/24/28/32/40 px |
| Component gaps | 8/12/16/20/24 px |

The spacing system is familiar but not normalized. Arbitrary combinations such as `py-14`, `py-16`, `py-20`, `py-24`, `p-7`, `p-9`, `mt-5`, `mt-7`, `rounded-[1.5rem]`, and `rounded-[2rem]` occur repeatedly and should be replaced with named 4/8 px tokens.

### Radius

| Radius | Typical use |
| --- | --- |
| Full/pill | Buttons, badges, chips, account/navigation controls |
| 12 px | Fields and small cards |
| 16 px | Standard card and feature elements |
| 24 px | `rounded-3xl`, major cards and page features |
| 32 px | `rounded-[2rem]`, large hero/media features |
| 22 px / custom | Gallery and fixed navigation surfaces |

There are too many near-duplicate radius values. A compact 8/16/24/full scale will improve consistency.

### Depth

The site uses many soft shadows but only a few repeated patterns:

- Floating navigation: layered blur and drop shadow.
- Standard cards: `0 18px 55px rgba(20,45,31,.07)`.
- Portal/editor/modal: stronger admin shadows.
- Buttons: emerald or amber tinted shadows.
- About feature: `0 25px 70px rgba(...,.14)`.
- Gallery: local image shadows.

The shadow system is visually close across components and should be reduced to light card, raised interactive and modal elevation tokens.

### Iconography

Lucide icons are used consistently as stroke icons. Most decorative icons have `aria-hidden="true"` and 18-27 px dimensions. In a few areas icon-only controls have no visible text, but accessible labels are generally present. Stroke and sizing are inconsistent, from 14 px in metadata to 36 px in feature panels.

### Motion

Motion is mostly CSS: 150-320 ms navigation, card hover, button hover and a simple gallery transition. Global reduced-motion CSS disables transitions and smooth scrolling. Low-data mode prevents optional image requests but not every card or menu animation. During redesign, motion durations should be named tokens and explicitly disabled in low-data mode.

## 3. Duplicated and near-duplicate components

The following UI patterns are implemented repeatedly instead of through one component API:

1. Cards: `.card`, `.pathway-card`, About value cards, Get Involved cards, programme cards and campaign cards.
2. Page headers: `PageHero` plus page-specific manual heroes.
3. Section headings: `SectionHeading` plus manual `eyebrow/title/copy` blocks.
4. Status notices: amber `role="note"` blocks, `StatusBanner`, `DemoNotice` and ad hoc warning cards.
5. Buttons: `.btn-primary`, `.btn-terracotta`, `.btn-secondary`, `.btn-ghost-dark`, plus inline Tailwind and admin-specific buttons.
6. Breadcrumbs: a reusable component exists but is not applied consistently to every deep page.
7. Filters: awards category search, gallery category buttons and programme theme buttons use separate markup.
8. Empty states: some bespoke cards, while several lists have no explicit empty or loading state.
9. Share controls: `ShareBar` exists only on Campaigns and is not reused across the rest of the site.
10. Dialogs: native gallery dialog is separate from the custom admin editor.
11. Forms: auth, nomination, eligibility and election fields each use separate labels and styling.
12. Footers: public footer and admin sidebar/topbar share branding but are separate systems.

The redesign should consolidate these into `src/components/ui/` while preserving the existing routes and public-page behavior.

## 4. UX issues by page

### Home

**Current hierarchy**

- The green headline, campaign spotlight and awards cards form a strong local foundation message.
- The hero does not include an authentic foundation photograph; it is a text/grid design.
- The visitor sees several destinations before the one clear next action: Get Involved, About, three pathway cards, campaign, activities, awards and reflections.
- The `Ways to Engage` section repeats "Get involved" concepts already repeated in the footer and hero.
- The gallery comes after much of the narrative and is empty when gallery consent is withheld.

**Issues**

- The five-second test is close but the hero does not explicitly name "uPhongolo" early enough for all desktop/mobile compositions.
- Three cards, then campaign, then events, then awards/reflections may feel like too many competing actions.
- The campaign has no date/route block that is visually distinct.
- No confirmed impact figures are shown. An impact band with placeholders would be clearer than repeated route copy.
- The low-data state of the homepage is not visibly different enough from normal mode.
- Gallery previews provide no identity or consent context.

**Recommended next step**

- Primary: Get involved.
- Secondary: Explore our work.
- Remove lower repeated pathway CTAs that compete with that primary action.

### About

- Story and founder are clear, but the stock image is not verified authentic foundation photography.
- The founder section is text-heavy and visually dominated by a dark card.
- There is no board/team, governance, financial accountability or document section.
- The TVET ambition is prominent but could look like an official, funded commitment unless marked as advocacy.
- The page has no strong volunteer/partner action at the end.

### Programmes

- The card grid is visually consistent and filterable.
- Programme descriptions are broad but some cards link nowhere for details.
- Themes are not standardised as user-facing labels beyond each category.
- No separate need/who-it-is-for/how-to-take-part detail view exists.
- The dark final callout is clear but only offers general Get Involved.

### Campaigns

- The featured campaign card is strong, but the R300,000 target is not visibly treated as placeholder/unconfirmed.
- The route section and FAQ are useful, but the campaign lacks a dedicated date/location/route visual timeline.
- The campaign status is not shown as Upcoming/Active/Completed.
- Online support is preview-only but the card still has a "Support this campaign" action that opens a preview page.
- Updates are mainly social-channel links rather than an in-page update timeline.
- Sharing controls exist but are not consistently designed around other pages.

### Activities / Boxing

- The boxing, awards and walk are presented as a simple three-card list.
- `Activities` content has no event date block, schedule or location details.
- The 2026 awards date text must not be treated as final if approval is pending.
- No separate boxing page has confirmed event schedule, entry, attendance, safety or code-of-conduct guidance.
- The energy level is not distinct enough from awards and general foundation content.

### Awards hub

- The persistent preview banner is clear.
- `h1`, search/filter and cards are visually centered rather than editorial.
- Category cards repeat the same layout and could use more filter density.
- The skip-number 14 could confuse visitors unless explained consistently.
- The timeline is not yet visually driven by election dates.
- Past-winner cards use a press-source note but can still be mistaken for an official archive.
- Nomination and voter paths have clear next actions but inconsistent return/breadcrumb behavior.
- Deep flows are centered and form-heavy, with limited visual difference between preview and information.

### Nomination preview

- Clear but long, with the eligibility checkboxes separated from the nominee narrative.
- Review is a second page state rather than a deliberate summary step.
- Several fields lack compact inline guidance and all errors are not focused consistently.
- The form uses a real "submit" feel despite explicitly being preview-only.
- The final state does not offer a dead-end-free next step beyond edit/restart.

### Voter eligibility

- The resident route choice and evidence checklist are clear.
- It may imply that checking evidence types constitutes eligibility.
- Former-resident language and authorised reviewer counts need approved copy.
- The page has no clear timeline or approved election status.
- The preview state should appear earlier and visually louder.

### Voting preview

- The ballot preview is understandable and uses good spacing.
- Placeholder nominee positions are clearly labelled.
- A full selection/confirmation state may feel close to a real vote despite the warning.
- Category selection, nominee and confirmation are one column and may become visually dense on mobile.
- No confirmation receipt or preview watermark is persistent in every state.

### Get involved

- Persona coverage is broad and clear.
- It mixes actual destination actions and hash-jump actions inside the same card set.
- Volunteer and partner details are still public-contact based rather than dedicated guided flows.
- Donate is grouped under involvement but has no confirmed giving status.
- The page needs persona-based next steps and an explicit contact/safety FAQ.

### Donate preview

- The amount selector and preview state are visually polished.
- R300,000, R370+ km and preset amounts can appear confirmed if surrounding copy is overlooked.
- No campaign/status tag or route/date timeline is present.
- Custom amount and preset amount can briefly disagree.
- The preview CTA should not use the language or visual hierarchy of a payment button.

### Assistance

- The dignity-led opening is one of the strongest calm service layouts.
- It clearly explains that live requests are unavailable.
- There is no actual safe contact form or verified phone/email card, only the public Facebook channel.
- No evidence of urgent-support routing or authorised team owner is shown.
- The emergency disclaimer is clear but could be separated from general support messaging.

### Gallery

- Filter and native dialog behavior are good.
- The supplied archive is currently withheld, so this route is an empty state rather than a gallery.
- No distinction exists between approved, pending, rejected and withheld media states.
- Uniform cards can feel editorially flat without a date/year.
- Dialog copy and source credit are not always available.
- No keyboard lightbox arrow support or proper previous/next controls beyond native close behavior.

### Reflections

- Comfortable editorial concept, but all cards share the same generic card shape.
- No author, date or reading time metadata.
- There are no pull quotes or reading-layout variants.
- "Category" and "prompt" can use more consistent hierarchy.
- There is no loading/empty state or related-reflection navigation.

### Contact

- Facebook/Instagram cards are clear and low-risk.
- There is no phone/email/WhatsApp card or approved location details.
- No static map or next-response-time expectation.
- The page may dead-end once both external channels are unavailable.

### Privacy

- Strong prototype honesty and safety information.
- It is a five-card wall rather than a scannable policy with a table of contents.
- No privacy field/data table or consent section for future forms.
- No explicit WhatsApp or public-channel privacy warning near the relevant contact point.

### Governance

- Clear placeholders but no content or document structure.
- Four equal cards can look like completed governance content.
- The page lacks board/team profiles, annual reports, policies, complaints and registration evidence.
- It needs a strong "documents pending verification" status.

### 404 and error

- 404 is friendly and has two next actions.
- Error boundary is generic and no route-level loading/skeleton or search is available.
- Unknown routes should return a real 404 response in static-host configuration if deployed.

### Sign-in, sign-up and account

- Preview-only account language is generally clear.
- Sign-in/sign-up remain in information architecture even though they do not create real accounts.
- Account dashboard has four equal cards and a test-account warning but no preview lifecycle state.
- Public visitors may confuse `Sign In` with an actual account service.

### Footer

- Clear link groups and strong social actions.
- The footer has too much repeated call-to-action language.
- It lacks a sitemap-style grouped index for Gallery, Reflections, Privacy, Governance and Contact.
- Footer link targets are 32 px high, below the preferred 44 px mobile target.
- Registration, donation and legal placeholders are not visible.

## 5. Accessibility review

### Contrast risks

- Pale text on pale emerald, amber or sand backgrounds may fail 4.5:1.
- `text-slate-400/500`, `text-emerald-50/65/70/75/85`, `text-emerald-950/70/80` and small amber text need pairwise contrast tests.
- Gold text on warm gold/white surfaces can be low contrast.
- The 10-12 px eyebrow size can be too small when paired with pale contrast.
- White text on a semi-transparent image overlay may be unpredictable without stronger overlay contrast.
- The admin interface uses many mutually similar pale green/amber states and needs independent contrast review.

### Heading order

- Most public pages have a `PageHero` h1 and section h2/h3 hierarchy.
- Home uses h2 in cards and h3 under section headings inconsistently.
- Footer uses h2/h3 outside the main content.
- Account cards use bold text and not h2 for some destinations.
- Reflections use h3 for cards after a page h1 and h2 summary.
- Automated route-by-route heading checks are still required.

### Alt text

- Gallery items have descriptive alt text only after the archive is approved.
- About and Donate stock images are labelled illustrative.
- Decorative images often use `alt=""`; this is appropriate where adjacent text carries the meaning.
- The Circular Gallery fallback uses meaningful text when low-data mode is on.
- The gallery currently has no consent metadata in the public data export.
- Self-hosted images do not consistently include intrinsic aspect ratios across all cards.

### Focus and keyboard

- Public and admin skip links exist.
- Native gallery dialog provides browser focus handling but lacks a custom keyboard lightbox journey.
- Circular Gallery removed a non-native tab target and exposes previous/next buttons.
- Admin editor uses a custom focus trap, but the mobile drawer does not fully trap focus.
- Pointer-only gallery drag is supplemented by buttons.
- Accordion native `<details>` controls are keyboard accessible.
- Route focus moves to `#main-content`, but sticky header may cover hash targets and linked content.
- `scroll-padding-top` is not explicit.

### Touch and reflow

- Primary and secondary buttons use a 44 px minimum in the shared styles.
- Several footer links use `min-h-8`, and text links in cards may be below 44 px.
- The mobile floating dock has six 55 px tall cells.
- At 320 px, the six-item dock and 12 px edge should be tested for text overlap.
- The 80/88 px topbar plus fixed dock can consume substantial vertical height.
- Long footer/social labels may wrap or crowd the 320 px layout.
- Long isiZulu strings are not currently represented by locale fixture text.

### Motion

- Reduced-motion CSS disables global transitions and smooth scroll.
- Low-data mode pauses images but not hover/card motion.
- No moving video or autoplay exists.
- Circular Gallery pointer interactions and card transforms should remain off in low-data mode.

## 6. Missing and weak states

- Loading skeleton: no reusable skeleton component; lazy-route fallback is plain text.
- Empty: only awards and gallery have partial empty handling.
- Error: top-level error boundary exists, but route-level errors and failed data loads do not.
- Search no-result: awards handles it; programme and gallery filters are partial.
- Image error: `AdaptiveImage` has a text fallback, but only some pages consistently use it.
- Admin import/storage: basic fallback is present but no full import UI/schema notice.
- Forms: custom nomination and eligibility errors are not uniformly connected to first invalid fields.
- 404: present but static hosting may need a real 404 response.

## 7. Proposed information architecture

### Top navigation: maximum six items

The existing six items are close to the target, but "Get Involved" should become the persistent primary action while top-level navigation remains:

1. Home
2. About
3. Our Work
4. Campaigns & Events
5. Awards
6. Gallery or Reflections, moved to a secondary/footer area

Recommended primary nav labels:

- Home
- About
- Our Work
- Campaigns & Activities
- Awards
- Get Involved (persistent primary button, possibly not one of the six)

To preserve content:

- Gallery moves to a secondary `Explore` footer group and/or under Campaigns & Activities.
- Reflections moves to Discover/News.
- Governance moves to Trust & accountability.
- Privacy and Contact move to footer utility links.

### Footer groups

1. Discover
   - About
   - Our work
   - Gallery
   - Reflections
2. Participate
   - Campaigns & activities
   - Volunteer
   - Partner
   - Donate preview
3. Awards
   - Award categories
   - Eligibility
   - Nomination preview
   - Voting preview
   - 2024 partial history
4. Trust
   - Governance
   - Privacy
   - Accessibility
   - Contact
   - Registration details placeholders
5. Contact/social
   - WhatsApp placeholder
   - Facebook
   - Instagram
   - Email placeholder
   - Location placeholder

## 8. Five-second homepage target

The redesigned home should answer in this order:

1. Who: Nqobizitha Thabede Foundation.
2. Where: Pongola/uPhongolo, KwaZulu-Natal.
3. What: community relief, youth opportunities, sport and recognition.
4. Primary action: Get involved.
5. Secondary action: Explore our work.

The recommended home sequence is:

1. Split or photo-led hero with the foundation name and purpose.
2. What we do - five programmes.
3. Featured campaign.
4. Upcoming activities strip.
5. Approved impact facts or honest placeholder impact cards.
6. Awards teaser with preview status.
7. Reflection/story cards.
8. Volunteer/partner/support cards.
9. Footer.

## 9. TO CONFIRM content for redesign

- Final foundation brand palette and exact approved logo colors.
- Permission to use authentic local photography.
- Hero image subjects, rights and consent.
- Board/team/founder approved biographies and photos.
- Approved mission and values wording.
- R300,000 campaign goal and whether it may be publicly shown.
- Campaign route, dates, location and participation instructions.
- Confirmed amount-raised totals.
- Boxing Tournament date, venue, programme, categories, entry and code of conduct.
- Awards 2026 official date/timeline and category rules.
- 2024 past-winner official names and confirmation.
- Governance, registration, NPO/PBO/Section 18A status and board details.
- Annual reports and financial summary availability.
- Approved privacy, safeguarding, complaints and appeals policies.
- Official phone, email, WhatsApp and physical-address information.
- Security/support contact for footer and security.txt.
- Payment provider and donation destination.
- Volunteer/partner capacity and response process.
- Assistance owner and secure channel.
- Canonical production domain.
- isiZulu translations and language-launch scope.

## 10. Prioritised plan

### Phase 1 - Design system foundations

Priority: high.

1. Replace raw public/admin colors with semantic foundation tokens.
2. Test all text/background pairs for WCAG 2.2 AA.
3. Introduce a type scale, 4/8 px spacing scale, 8/16/24/full radii and three shadows.
4. Remove the global centered h1/h2/h3 rule.
5. Define 150/250/400 ms motion and low-data behavior.
6. Define a respectful original decorative motif only if the foundation approves.

### Phase 2 - Core component library

Priority: high.

1. Build tokens-backed Button, Container, Section, PageHeader and Breadcrumbs.
2. Add Card variants and StatusBanner preview/info/success/warning states.
3. Build Timeline, Steps, Accordion, Dialog/Lightbox and ShareBar.
4. Build form primitives with clear labels and described errors.
5. Build filter, search, empty, skeleton and error states.
6. Add build-gated `/styleguide`.

### Phase 3 - Page redesign

Priority: high.

1. Rebuild Home as the five-second narrative.
2. Rework Campaign and Activities for confirmed date/route/step structure.
3. Clarify the Awards and preview-only flows.
4. Consolidate Get Involved persona routes.
5. Add governance and verified contact states.
6. Redesign Gallery, Reflections and 404 around editorial layouts.

### Phase 4 - Interaction and responsiveness

Priority: high.

1. Test 320/375/414/768/1024/1280/1536 px layouts.
2. Remove horizontal overflow and sticky-header focus collisions.
3. Add skeleton/empty/error states.
4. Add low-data indicators and disable motion/images appropriately.
5. Add English/isiZulu-ready copy structure and +30% text stress tests.

### Phase 5 - Polish and verification

Priority: pre-launch.

1. Run lint, tests and production build.
2. Run Lighthouse on Home, Campaign, Awards and Gallery.
3. Run axe and keyboard-only journeys.
4. Fix 44 px target issues and contrast failures.
5. Record before/after page changes and final TO CONFIRM content.

## 11. Audit conclusion

The current application already has a strong foundation-green identity, clear prototype boundaries and useful low-data/navigation behaviors. The main redesign risks are:

- Over-reliance on centered headings and repeated cards.
- Too many green, gold and slate shades across ad hoc classes.
- Competing CTAs and repeated campaign/awards pathways.
- Unverified campaign, event and award facts presented close to normal information.
- An empty gallery because consented photography is not available.
- Weak loading, error and skeleton states.
- Missing authentic governance, contact and impact information.
- Potential contrast and mobile target issues that must be measured by browser tools.

No code changes were made in this phase. Phase 1 should start only after visual content decisions and brand-colour/content approvals are available.

## 12. Phase 1 implementation status

Selected direction: revised warm editorial palette.

Implemented foundation changes:

- Deep forest replaced the bright-green primary in shared public components.
- Terracotta became the main hopeful conversion accent.
- Warm cream/sand and warm ink replaced pure-white/pure-black visual defaults.
- Georgia/Cambria is used for editorial display hierarchy without downloading a font.
- Tailwind now provides typography, spacing, radius, shadow and motion tokens.
- Shared page hero, section heading, logo text, navbar and footer classes use the warm palette.
- The global forced-centered heading rule was removed; section components still opt into centered text.

Contrast checks passed for the core warm palette pairs, including white-on-terracotta and ink-on-sand.

The remaining ad hoc green/amber classes and raw CSS values require replacement in later phases.
