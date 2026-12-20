# Component library

Status: current (December 2026). The look behind these components is in `docs/design-system.md`. Paths starting `src/` are inside `frontend/`; `shared/` sits beside it.

Shared building blocks live in `src/components/ui/` and are imported from `src/components/ui` (for example `import { Button, Section } from '../components/ui'`). Every page and the admin workspace use them, so a change here changes the whole site. Props are documented with JSDoc in each file.

To see them all on one page, build or run with `VITE_ENABLE_STYLEGUIDE=true` and open `/styleguide`. The route does not exist in a normal build and must not be used as public documentation.

## Page structure

| Component | Use it for |
| --- | --- |
| `PageHeader` | The top of every inner page: `breadcrumbs`, `title`, `intro`. |
| `Section` | One band of a page. `tone`: `plain`, `tint`, `sand` or `dark` (dark adds `on-dark`). |
| `Container` | The standard page width, when you need it without a `Section`. |
| `SectionHeading` | A section title with an optional line of `copy`. Pass an `id` and point the section's `aria-labelledby` at it. |
| `CallToAction` | The closing band of a page: a title, a line, and one or two actions. |
| `Breadcrumbs` | Used by `PageHeader`; you rarely need it directly. |

## Actions and links

| Component | Use it for |
| --- | --- |
| `Button` | Actions. `variant`: `primary`, `secondary`, `onDark`, `onDarkOutline`. `size`: `md` or `sm`. `fullWidth`. |
| `ButtonLink` | A link that looks like a button. Same variants as `Button`; both use `src/lib/button.js`. Takes `to` (inside the site) or `href` (another website, through `NewTabLink`). |
| `TextLink` | A stand-alone link with an arrow ("See all photos"). Add `back` for "Back to…" links: the arrow goes first and points left. `href` sends it through `NewTabLink`. |
| `NewTabLink` | Every link to another website, so they all behave the same: it opens in a new tab, says so to screen readers, ends with the ↗ arrow, and starts with the brand's mark when it goes to Facebook, Instagram, WhatsApp or X. `inline` for a link inside a sentence (no icons); `arrow={false}` for share buttons. `ButtonLink`, `TextLink`, the footer and the share bar all use it. |
| `IconButton` | A button with only an icon. `label` is required and becomes its name. |
| `ShareBar` | Sharing a page: WhatsApp first, then Facebook, X and "Copy link", each with its mark. Copying says "Link copied", or, if the browser blocks it, tells people to copy the address from the address bar. |

Inside a sentence, use a plain `<Link className="inline-link">`, or `<NewTabLink inline className="inline-link">` for another website.

## Icons

Icons come from React Icons. `src/components/ui/icons.js` lists every one the site uses, named for what it means (`GoIcon`, `BackIcon`, `NewTabIcon`, `CloseIcon`, `SuccessIcon`…), so the same idea always gets the same picture. They are Lucide shapes, except the brand marks (`FacebookIcon`, `InstagramIcon`, `WhatsAppIcon`, `XIcon`), which are the brands' own. Need a new one? Add it to that file with a name that says what it means.

Show an icon with `<Icon icon={GoIcon} />`. It is hidden from screen readers and comes in three sizes that follow the text: `sm` (16 px) beside small text such as breadcrumbs, `md` (18 px, the default) beside body text and in buttons, and `lg` (20 px) beside large text, in notices and in icon-only buttons.

## Showing information

| Component | Use it for |
| --- | --- |
| `LinkList` | A list of places to go: title, one line, arrow. Each row is one link. |
| `Points` | Two to four short ideas side by side, each with an optional link. `as` sets the heading level. |
| `DetailList` | Things with a short explanation and an optional note, such as "Before this can go live". Give an item an `id` to link straight to it (the voting rules do). |
| `FactList` | Label and value pairs, such as dates or "Where things stand". |
| `Steps` | Numbered steps in order. |
| `Timeline` | Dated milestones. Give `iso` for a machine-readable date. |
| `Accordion` | Questions and answers that open and close (native `details`). |
| `Card` | A bordered surface for one task or record: the vote checker's form, a receipt, the practice vote. Every card has the same padding. `as` sets the element. |
| `Badge` | A short label for a state. `tone`: `neutral`, `preview`, `success`, `warning`, `danger`, `info`. |
| `StatusBanner` | A notice that stays on the page. `tone`: `preview` (default, titled "Preview only"), `info`, `success`, `warning`. `title` replaces the default. `onDismiss` adds a close button, for passing messages such as "Draft saved". |
| `EmptyState` | Nothing to show: an empty list or a search with no results, with a next step if there is one. |

## Waiting

| Component | Use it for |
| --- | --- |
| `Loading` | Anything being fetched: the spinner with a few words, read out to screen readers. It stays hidden for the first 0.4 seconds, so quick answers don't flash it. `fill` for a whole page. |
| `Button busy` | A button whose work is being done. It shows the spinner and can't be pressed twice; change its words too ("Saving…"). |
| `Image spinner` | A photo someone opened, until it arrives. |
| `Spinner` | The ring alone. Always with words beside it or a label. |

## Photos

| Component | Use it for |
| --- | --- |
| `Photo` | A photo from the data files: `photo` holds `src`, `alt`, `position`, `credit`, `width` and `height`, and the credit is shown under it. Add `srcSet` to the photo and `sizes` to the component so phones get a smaller copy (shared `sizes` values are in `src/lib/photoSizes.js`). `priority` is for the one photo on the first screen: it loads first instead of lazily. |
| `Image` | Any other image. Lazy by default (`loading="eager"` for the first screen). `sources` gives some screens a different crop. In low-data mode it shows "Photo hidden to save data" instead of downloading. |

Cards use landscape frames, so a tall photo gets a 4:3 crop for them (with the same view the frame showed) and keeps the full photo in `tall` for the campaign card's upright frame on wide screens. Gallery items can have a smaller 4:3 `thumb` for the grid. Every new file goes in `IMAGE_SOURCE_MANIFEST.json`, and `src/test/budget.test.js` keeps page photos to 90 KB and photos in the viewer to 200 KB.

## Forms

`Field` wraps one question. Inside it: `Label` (with `htmlFor`), an optional `HelperText` (with an `id`), the control, then `InlineError` (with an `id`; it renders nothing when empty, and fades in and reads itself out when it appears).

On a long form, put `ErrorSummary` at the top of the form and move focus to it when someone presses the button with answers missing. It rises into place, says how many things need fixing and links to each question; fixing an answer takes it off the list. Give its form's `InlineError`s `announce={false}`, so the problems are read out once, from the summary. When something fails that isn't about one answer (a wrong password, no connection), give it a `title` such as "We couldn't sign you in" and a problem with no `id`: it shows as plain words.

- `Input`, `Textarea` and `Select` take `invalid`, which sets `aria-invalid` and the error border. Point `aria-describedby` at the hint and the error.
- `PasswordInput` is a password box with a **Show** button (`aria-pressed`) so people can check what they typed. Give it `autoComplete="current-password"` or `"new-password"`.
- `Checkbox` and `Radio` take a `label` and render as large rows with the label inside the click area.
- `FilterBar` is a search box with an optional "Show" list. `FilterChips` is a row of options where one is chosen.
- `Dialog` uses the browser's own `<dialog>`, so Escape and keyboard focus work as expected. Give it `open`, `onClose` and a `title`. It rises into place as it opens and closes at once. `size="wide"` gives photos more room, and `onKeyDown` lets a page add keys (the photos page uses the left and right arrows).

The account pages share `src/components/AccountParts.jsx`: `AccountPage` (header and a narrow column), `TextField` and `PasswordField` (label, hint, box and error in one), `useFormProblems` (the summary, the messages under fields, and turning an API error into words), `useTokenFromLink` (reads the token from an emailed link, then takes it out of the address bar) and `safeReturn` (where a sign-in may go back to: our own pages only, the admin only for staff). The signed-in account (`src/pages/Account.jsx`) is an overview and three parts in `src/pages/account/` (`Overview`, `Nominations`, `Details`, `Security`), each at its own address under `/account/`, with the account menu beside them; `useMyNominations` loads the nominations for the overview and the nominations page.

See `src/pages/Nominate.jsx` for a complete form: checks on submit, the summary of problems, messages under each field, counters for long answers, and a step to check the answers.

## Site parts (in `src/components/`)

- `PublicLayout`: the frame of every public page (skip link, `Navbar`, the page, `Footer`). The page is always at least a screen tall, so the footer can't jump into view when a short page finishes loading; any room under a short page has the plain section colour. The header and footer links come from `src/data/navigation.js`.
- `Logo`: the mark (`Emblem`) beside the name (`Wordmark`), both drawn as inline SVG, so there is nothing to download. The name is there as text for screen readers too. `onDark` for dark green, and `subtitle` (default "Foundation"; the admin uses "Foundation admin"). Inside a home link, add `<span className="sr-only">, home</span>` after it.
- `HeroSlideshow`: photos from the awards and the boxing tournament (`heroPhotos` in `src/data/content.js`) in a 4:3 frame, with the event's name and previous, pause and next buttons. Each photo downloads only when its turn comes.
- `HikingClub`: what the club is, its last or next hike, what to bring and a WhatsApp button, on `/activities`. The facts are `hikingClub` in `src/data/content.js`.
- `DeveloperCredit`: "Designed and developed by" and the TABEXA Technologies logo, at the foot of every public page. The name and logo file are `developer` in `src/data/site.js`.
- `CampaignCard`, `ActivityCard`, `PastWinners`, `CircularGallery` (homepage photos, one from each album in turn, shown only when there are photos the site may show), `AuthShell` (sign-in and sign-up while accounts are closed: the guest visit), `ErrorBoundary` (the last resort if the whole app fails) and `PageErrorBoundary` (one page fails, while the header and footer keep working; it clears when someone moves to another page). Both show the same message: it says when the page didn't finish downloading, and offers "Try again" and a link to the homepage.
- `VoteTotals`: the count for each nominee, most first, with the numbers written out and a flat bar for each (the bars are hidden from screen readers). `VoteRecord`: one payment as the voter sees it, with its reference code, a status badge, the reason when it didn't count, and the details. Both are used by the voting pages and the admin.
- The admin workspace (`src/admin/`) has no components of its own; it is built from the ones above. Its lists are described in `src/admin/adminData.js`, one entry per section (the form's fields, their checks, what each row shows), so a new entry there gets its own section, form, search and activity log lines. `src/lib/activityLog.js` keeps the activity log, and `src/lib/adminPreview.js` says whether the build includes the preview (`src/App.jsx` repeats that check where it loads the workspace, so a build without it leaves the code out). Each staff role sees only the sections `src/lib/roles.js` gives it.
- Signing in: `src/context/Auth.jsx` says who is signed in, in either mode (accounts closed: guest visit and admin preview; accounts open: the API's session). `src/lib/accountsOpen.js` is the switch, `src/lib/api.js` sends requests (cookie, CSRF token, timeouts, error codes), `src/lib/accounts.js` has one call per endpoint and the words for each error, and `shared/accountRules.js` the rules for names, emails, passwords and codes, shared with the API in `backend/` (as `shared/nominationRules.js` is for nominations). In `src/App.jsx`, `RequireSignIn` keeps a page for people who are signed in (and sends them back after signing in), and a signed-in visitor without the right role sees "This page is for our staff".

See `src/pages/VotingPreview.jsx` for a flow in steps: "Step 2 of 4" with a flat progress bar, focus on each step's heading, and errors that put focus on the problem.

## Accessibility rules the components rely on

- Icons go through `Icon`, which hides them from screen readers; icon-only buttons need a `label`.
- Notices use `role="note"`; messages after an action go in a `role="status"` region.
- Use the real elements: `button` for actions, links for going somewhere, `label`, `details`, `dialog`.
- Everything you can tap is at least 44 px tall.
- Movement comes only from the motion classes in `src/index.css` (`docs/design-system.md`, section 11), so it stops when the device asks for reduced motion.

## Tests

`src/test/` covers the shared parts that are easiest to break: the header menu (open, Escape, focus), the nomination form's questions and errors, the homepage photo section and its credit, which photos may go up and the photos page (albums, the viewer, every photo listed in `IMAGE_SOURCE_MANIFEST.json`), the admin editor (errors, unsafe photo addresses, saving), opening the admin preview and the builds that leave it out, accounts (joining, confirming an email, signing in with and without the staff code, setting up an app, recovery codes, forgotten passwords, the account overview, its menu and parts, a session that ends, members kept out of the admin, a content editor seeing only the website's sections, sending and withdrawing a nomination), all against the real API (`src/test/apiServer.js` starts it), the admin sections (events coming up, the activity log, checks on dates, email addresses, phone numbers and links, drafts saved before a section existed), page changes and photos that slide, movement stopping for reduced motion, the voting pages and their logic (reference codes, counting, the public list and its fingerprint), the admin voting rules (locking, and unlocking only with a reason), loading (each page's code downloads once, the first photo downloaded early is the one the page shows, the bar for a slow click), the page error messages, links to other websites (new tab, brand marks), the share bar, photo sizes, colour tokens, and accessibility checks with axe. Run them with `npm test`. `npm run check:budget` checks code sizes after a build.
