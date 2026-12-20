# Design system

Status: current (December 2026). This replaces the earlier "Revised Warm Editorial" notes. For how the site got here, see `docs/ui-ux-audit.md` and `docs/consistency-audit.md`.

The site should feel like the foundation itself: warm, local, plain-spoken and trustworthy. It is used mostly on phones, often on prepaid data, so it is light, readable in sunlight and easy to use with one thumb.

The public site and the admin workspace use the same tokens, components and rules.

## 1. Flat colour, nothing see-through

Every surface is one solid colour. There are **no gradients, blur, see-through panels or glows** anywhere: not in CSS, Tailwind classes or inline SVG. Photos are never covered by a tinted overlay; text that sits near a photo gets its own solid band (see the homepage photo caption).

`npm run check:tokens` enforces this and fails the build on:

- raw hex, `rgb()` or `hsl()` values outside `src/styles/tokens.css`
- Tailwind's own palette classes (`bg-green-700`) and arbitrary colours (`bg-[#123456]`)
- gradients: `linear-gradient()`, `bg-gradient-to-*`, `bg-linear-*`, `<linearGradient>`, `<radialGradient>`
- blur: `backdrop-blur-*`, `backdrop-filter`, `blur()`, `blur-*`
- custom shadows: `shadow-[…]`, `drop-shadow`

It also checks `index.html` for gradients and blur (the one raw colour allowed there is the browser's `theme-color`), and the SVG files in `public/` for gradients and filter effects.

The logo follows the same rule. `src/components/Emblem.jsx` is the mark: four hands reaching for one loaf, the idea of the first logo drawn again as a few flat shapes on a rounded green tile. `Wordmark.jsx` draws NQOBIZITHA in clean geometric capitals, with FOUNDATION below in small gold capitals spread to the same width. On dark green the tile gets a gold edge (`onDark`). The favicons use the same drawing, and `branding/modern/` has the logo and the mark as SVG and PNG for print and social media. The first, shaded artwork stays in `branding/`.

## 2. Colour

All colours live once in `src/styles/tokens.css` as RGB channels. Tailwind maps names to them as `rgb(var(--name) / <alpha-value>)`, so opacity classes such as `bg-primary-950/80` work. `src/test/tokens.test.js` checks that every Tailwind colour reads a token that exists.

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| Forest | `primary-700` | `#30452f` | Buttons, links, current page |
| Deep forest | `primary-950` | `#1d2c20` | Dark bands, footer, admin menu |
| Honey | `accent` | `#d3a75d` | Underlines, buttons on dark green, focus on dark green |
| Clay | `accent-600` / `accent-700` | `#a9533c` / `#873d2e` | Link hover, the occasional warm word |
| Warm paper | `background` | `#faf4e9` | Tinted bands |
| Page | `surface` | `#fffdf8` | Page and cards |
| Linen | `surface-muted` | `#f0e7d6` | Sand bands, quiet panels |
| Ink | `ink` / `ink-muted` | `#2f2a24` / `#5f594f` | Text, supporting text |
| On dark | `ink-inverse` / `ink-inverse-muted` | `#ffffff` / `#dbe0d3` | Text on dark green |
| Lines | `border` / `border-strong` / `border-inverse` | `#d7cbb8` / `#857a67` / `#4a5b4b` | Dividers, form controls, lines on dark green |
| Status | `success`, `warning`, `danger`, `info`, `preview` | each with a `-50` background | Notices and badges |
| Focus | `focus-ring` | `#9c7749` | Keyboard focus on light surfaces |
| Logo | `logo-green` / `logo-gold` | `#04361e` / `#d7ab49` | The logo only: its own colours from the approved artwork |
| Logo, small words | `logo-bronze` | `#865d16` | "Foundation" in the logo on light surfaces, where `logo-gold` is too pale to read |

### Contrast (WCAG 2.2 AA)

Worked out from the token values. Text needs 4.5:1; form-control borders and focus rings need 3:1.

| Pair | Ratio |
| --- | ---: |
| `ink` on `surface` | 13.98:1 |
| `ink` on `background` | 12.98:1 |
| `ink-muted` on `surface` | 6.82:1 |
| `ink-muted` on `surface-muted` | 5.65:1 |
| `primary-700` on `surface` | 10.24:1 |
| `accent-700` on `surface` (link hover) | 7.55:1 |
| `danger` on `surface` (error text) | 6.25:1 |
| `ink-inverse` on `primary-950` | 14.65:1 |
| `ink-inverse-muted` on `primary-950` | 10.89:1 |
| `accent` on `primary-950` | 6.60:1 |
| `primary-950` on `accent` (button on dark) | 6.60:1 |
| `preview` on `preview-50` | 5.97:1 |
| `success` / `warning` / `danger` / `info` on their `-50` | 5.52 to 5.75:1 |
| `border-strong` on `surface` (form controls) | 4.15:1 |
| `focus-ring` on `background` | 3.73:1 |

Avoid honey text on light surfaces (use clay), and pale text on linen.

## 3. Type

System fonts only. Nothing is downloaded from another site.

- Headings (`h1`, `h2`): Georgia, Cambria, Times New Roman, serif. Bold, slightly tightened, balanced line breaks.
- Everything else: Inter if the device has it, otherwise Segoe UI or the system sans-serif.

| Class | Size / line height | Use |
| --- | --- | --- |
| `text-xs` | 13 / 20 px | Badges, small print |
| `text-sm` | 15 / 24 px | Captions, footer, compact buttons |
| `text-base` | 16 / 26 px | Body text, buttons, fields |
| `text-lg` | 18 / 29 px | Intros |
| `text-xl` | 20 / 28 px | Card titles, dialog titles |
| `text-2xl` | 24 / 31 px | Small section titles |
| `text-3xl` | 26 to 34 px, 1.2 | Section titles (`.section-title`) |
| `text-4xl` | 32 to 48 px, 1.12 | Page titles |
| `text-5xl` | 40 to 68 px, 1.05 | The homepage title only |

Keep lines of text under about 85 characters: `max-w-prose` for 16 px text, `max-w-2xl` for 18 px intros (`.section-copy`). Headings are left-aligned.

## 4. Layout

- `container-shell`: up to 1280 px wide, with 20, 24 or 32 px at the sides.
- `Section` sets one band of a page: `plain` (`surface`), `tint` (`background`), `sand` (`surface-muted`) or `dark` (`primary-950`). Bands are 56, 64 or 80 px tall top and bottom, depending on screen width.
- Every inner page starts with `PageHeader` (breadcrumbs, title, intro). Section titles use `SectionHeading`.
- Lists of places to go use `LinkList` (title, one line, arrow). Short sets of ideas use `Points`. Facts use `FactList` and `DetailList`.
- Space comes from the 4 px Tailwind scale. Every `Card` has the same padding: 20 px on phones, 32 px from 640 px up.

## 5. Shape and depth

| Token | Value | Use |
| --- | --- | --- |
| `rounded-sm` | 8 px | Buttons, fields, choices, badges |
| `rounded-card` (and `md`, `lg`, `xl`, `panel`) | 12 px | Cards, notices, photos, dialogs |
| `rounded-full` | round | Only things that are round |

Cards sit on the page with a 1 px `border`, not a shadow. Only things that float above the page get a shadow:

- `shadow-soft`: the open phone menu.
- `shadow-modal`: dialogs.

## 6. Dark green areas

Put `on-dark` on any `primary-950` area (`Section tone="dark"` does this for you). It sets white text, makes `.text-link` and `.inline-link` readable, and turns the focus ring honey. On dark green use `ink-inverse-muted` for supporting text, `border-inverse` for lines, and the `onDark` and `onDarkOutline` button variants.

## 7. Buttons and links

One shape and one size for every button: 8 px corners, 2 px border, at least 48 px tall (44 px for `size="sm"`).

| Variant | Looks like | Use |
| --- | --- | --- |
| `primary` | Forest, white text | The one main action in a section |
| `secondary` | Forest outline on the page colour | Other actions |
| `onDark` | Honey, dark text | The main action on dark green |
| `onDarkOutline` | White outline | Other actions on dark green |

- `Button` is for actions and `ButtonLink` is for going somewhere. Both take their classes from `src/lib/button.js`, so they never drift apart.
- `TextLink` is for "See all…" style links: bold, honey underline, arrow, 44 px tall. `TextLink back` points the arrow the other way for "Back to…" links.
- `.inline-link` is for links inside a sentence.
- `IconButton` is for icon-only buttons and always needs a `label`.
- The header keeps one main action, **Get involved**, on every page.
- From 1024 px the header has two rows: a slim dark bar (the place, **Ask for help**, **Low data**, **Sign in**) and the main row (logo, six links, **Get involved**). The bar scrolls away and the main row stays. Tabbing back up to the bar brings it down again, so the focus is never hidden.
- On phones the logo gets smaller below 390 px and again below 360 px, to leave room for the **Menu** button. Check 320 and 360 px before changing its size.

## 8. Forms

- Every field has a visible `Label` above it. A `HelperText` hint goes under the label when it helps.
- `.field` controls are at least 48 px tall with a `border-strong` edge.
- `Checkbox` and `Radio` render as large `.choice` rows (48 px or more), with the label inside the click area.
- Forms use `noValidate` and check on submit. Each problem shows under its field in `InlineError`, the field gets a 2 px `danger` border and `aria-invalid`, and focus moves to the first problem. A long form (the nomination form) moves focus to `ErrorSummary` at the top instead, which lists every problem and links to each one.
- Error messages say what to do: "Enter a name that is at least 3 letters long.", not "Invalid input".
- Practice forms say plainly that nothing is sent or saved.

## 9. Notices

- `StatusBanner` stays on the page: `preview`, `info`, `success` or `warning`. Say a thing once per page. Every awards page carries the preview banner; the admin carries "Local preview only".
- Messages that appear after an action (saved, removed) go in a `role="status"` region so screen readers hear them.
- `Badge` labels a state (`neutral`, `preview`, `success`, `warning`, `danger`, `info`). It is never the only sign of a state.

## 10. Photos

- Our own photos for anything about our work, as local WebP files with `width` and `height` set. The one exception is a photo of a place: the homepage photo of Pongolapoort Dam, from Wikimedia Commons. A photo from elsewhere is always credited where it appears (place, photographer, licence), never shows people who could be taken for people we help, and never goes in the gallery.
- On the homepage the headline sits on a solid green panel beside or over the photo, never on the photo itself, and the credit has its own solid band. On phones the photo comes first and the text sits under it.
- `Photo` and `Image` lazy-load below the first screen and show "Photo hidden to save data" in low-data mode.
- No identifiable person appears without `consent: true`, set by the foundation. Until then, use crops with no faces (hands, gloves, a sign, a road, hills), mark them `showsFaces: false`, and log every crop in `IMAGE_SOURCE_MANIFEST.json` with the photo it came from. Blur any name that would say who someone is.
- Gallery photos sit in 4:3 tiles cut to fit (`position` moves the crop); the viewer shows the whole photo, never larger than it really is.
- Alt text says what is in the photo, in a sentence. Credits name the photographer.

## 11. Motion

Motion only explains a change; nothing moves on its own, with two exceptions: the homepage slideshow (`HeroSlideshow`) and the spinner. The slideshow fades every 7 seconds, has a pause button, stops once someone picks a photo, and never starts by itself when the device asks for less motion. The spinner (`Spinner`) turns only while something is on its way, and stands still for less motion. The times and the curve are tokens in `src/styles/tokens.css`; Tailwind's `duration-fast`, `duration-base`, `duration-reveal` and `ease-editorial` read them.

| Token | Time | Use |
| --- | --- | --- |
| `--duration-fast` | 150 ms | Colour changes on hover and press |
| `--duration-base` | 250 ms | Menus, pop-ups, messages, the next step or photo |
| `--duration-reveal` | 400 ms | A new page arriving |
| `--duration-slide` | 1 s | One homepage photo fading into the next |
| `--duration-highlight` | 1.6 s | The glow on something just saved |

Curve: `--ease-editorial` (`cubic-bezier(0.2, 0.75, 0.25, 1)`).

What moves, and the class in `src/index.css` that moves it:

| Change | Class | What people see |
| --- | --- | --- |
| A new page after a click | `page-enter` (set by `PageTransition` in `src/App.jsx`, and by the admin for its sections) | It rises 8 px into place as it fades in. The first page someone opens shows at once, so nobody waits for it. |
| Something that appears because of what someone did: the next step of the practice vote, a vote checker result, the nomination review, a list of problems, a "Draft saved" message | `rise-in` | The same rise, quicker. |
| A message under a field | `fade-in` (in `InlineError`) | It fades in. |
| The phone menu | `drop-in` | It drops 8 px into place. |
| The next or previous photo, in the viewer and the homepage strip | `slide-in-next`, `slide-in-previous` | It slides 24 px in from the side it was asked for. |
| A row just saved in the admin | `just-changed` | Its background starts pale gold and fades back. |
| Pop-ups (`Dialog`) | `.dialog[open]` | They rise in over a shade that fades in. Closing is instant. |
| Rows that open (`details.disclosure`) | `::details-content` | They slide open, in browsers that can animate to a height of `auto`; elsewhere they open at once. |
| Buttons | `.btn:active` | They give 1 px under a finger or a click. |

Rules:

- Add movement with these classes, not with new keyframes or an `animation` in a component. Each one runs once, when its element appears; to run it again, give the element a new `key`.
- Move only `opacity` and `transform`, and only a little: 8 px up or down, 24 px sideways.
- Every animation fills `backwards`, so it lets go when it ends. A transform left behind would break `position: sticky` and `fixed` inside it.
- All of it sits inside `@media (prefers-reduced-motion: no-preference)`. With `prefers-reduced-motion: reduce`, none of it runs, transitions take no time at all (`0s`, not a tiny duration, so menus can take focus straight away), and smooth scrolling is off. `src/test/motion.test.jsx` checks this.

## 12. Icons and touch

- Icons come from React Icons, listed by what they mean in `src/components/ui/icons.js`: Lucide shapes for everything we draw, and the brands' own marks (Facebook, Instagram, WhatsApp, X) only on links to those brands, in the colour of the words beside them, never in brand colours. One idea, one icon: an arrow → goes to a page, ↗ opens another website, a chevron moves through photos or opens a row.
- Show icons with `Icon`, in three sizes that follow the text: 16 px (`sm`) beside small text, 18 px (`md`) beside body text and in buttons, 20 px (`lg`) beside large text, in notices and in icon-only buttons. Icons next to words are hidden from screen readers.
- Every link to another website goes through `NewTabLink` (`ButtonLink` and `TextLink` do this when given `href`), so all of them open in a new tab, say so to screen readers and show the same arrow.
- Every button and stand-alone link is at least 44 × 44 px. Links inside a sentence are the one exception WCAG allows.
- Keyboard focus is always visible: a 3 px ring, 3 px away from the element.

## 13. Voice

The words are part of the design.

- Write as the foundation: "we" for us, "you" for the reader. Short sentences, everyday words.
- Name things the way people in Pongola would: "Ask for help", "Why we do this", "How we are run".
- Say what happens to what people type: "Nothing you type is sent or saved."
- No developer words in the interface: no "demo", "mock", "MVP", "localStorage" or "prototype".
- Never invent facts, numbers, quotes, phone numbers or results. If something isn't known yet, say so ("Not set up yet").
- isiZulu comes from a fluent speaker, never from machine translation.

## 14. Code conventions

- Components and their files use PascalCase; data, hooks and helpers use camelCase. One default export per component file.
- Shared components live in `src/components/ui/` (see `docs/component-library.md`); page-only parts stay with their page.
- Foundation details come from `src/data/site.js`, menus from `src/data/navigation.js`, repeated interface text from `src/content/ui-strings.js`, dates and money from `src/lib/format.js`, and browser storage goes through `src/lib/storage.js`.
- Before a change goes in, run `npm run check` (format, lint, tests, build, size limits, token check and audit). `docs/front-end-principles.md` says how speed, layouts on every screen size, accessibility and feedback are checked, with the measured numbers.
