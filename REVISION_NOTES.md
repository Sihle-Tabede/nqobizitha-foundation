# Design refinement handover — 17 October 2026

> Update, 16 December 2026 (movement and the admin): after a click, the new page now rises into place, and menus, pop-ups, messages, the steps of the practice vote and the next photo move in a way that shows what changed. The first page someone opens shows at once. Nothing moves on its own, and nothing moves at all when a device asks for reduced motion (`docs/design-system.md`, section 11). The admin preview opens from the sign-in page while developing (`npm run dev`), and now also covers events, our work, the award categories and the foundation’s contact and registration details, with an activity log of everything done in it. It still keeps everything in the browser, is not protected, and never changes the website; builds leave it out unless `VITE_ENABLE_ADMIN_PREVIEW=true` is set, and its pages now ask search engines not to list them. On the shortest pages (sign-in, join us), the footer no longer jumps into view as the page loads. The unused voter check page (`src/pages/VoterEligibility.jsx`) was removed; `/awards/eligibility` still forwards to the voting rules. See `README.md` ("Admin preview").

> Update, 16 December 2026 (tidy-up and icons): the icons now come from React Icons, one for each idea (`src/components/ui/icons.js`), in three sizes that follow the text. Links to Facebook, Instagram, WhatsApp and X carry the brand's mark, including the share buttons and the footer. On screens 1280 px and wider, the header’s Sign in link has the same person icon as the phone menu (narrower header rows have no room for it). Every link to another website now goes through one component (`NewTabLink`), the two error screens are one, every card has the same padding, and parts nothing used any more were removed (`ErrorState`, `Skeleton`, the header and footer wrappers, an unused list of "community promises", an unused phone-number formatter). `lucide-react` is no longer a dependency. See `docs/component-library.md`.

> Update, 15 December 2026 (speed, layout and feedback): pages load faster on slow connections. In Lighthouse (mobile) the performance score went from 78 to 98 before to 95 or 96 on all 13 pages measured, and nothing on a page jumps while it loads any more. Cards use smaller photo crops. While a page downloads after a click, a thin bar along the top shows the click was heard; a page that fails to download offers **Try again**; the nomination form lists what needs fixing at the top; and "Copy link" says what to do if the browser blocks it. Size limits for code and photos are now checked, in CI too. See `docs/front-end-principles.md`.

> Update, 15 December 2026 (homepage and photos): the homepage now opens on a wide photo of Pongolapoort Dam near Pongola (by Robert Cutts, CC BY-SA 2.0, credited under the photo), with the headline on a solid green panel. The photos page is now a set of albums (walks, boxing, awards) with a viewer, showing the photos where nobody can be recognised; photos of people still wait for consent. See `README.md` ("Maintaining the gallery and awards records") and `IMAGE_SOURCE_MANIFEST.json`.

> Update, 15 December 2026 (voting): the awards now plan for **paid voting that anyone can join**, with a vote counted only once the payment provider confirms the money. New pages: voting rules, a practice vote, a vote checker, and example results with every vote listed. `/awards/eligibility` forwards to the rules. See `docs/voting-system.md`.

> Update, 15 December 2026: much of this handover has since changed. The bottom navigation bar was replaced by a **Menu** button in the header; headings are left-aligned; `PageHero` was replaced by `PageHeader`; the stock photos are gone, and the homepage and gallery show no photos of people until the foundation confirms consent. See `README.md` ("Navigation and page structure") and `docs/design-system.md` for how things are now.

## Implemented

- **Home:** reduced from the long multi-section layout to a clear introduction, an About preview, three engagement pathways and a concise gallery. All four homepage content sections are centre-aligned.
- **Gallery preview:** renders three images at a time with a real CSS Grid gap, avoiding the former overlapping absolute-positioned image cards. It shows no on-card text, categories, or labels, and supports pointer swipe, previous/next arrows, horizontal trackpad and keyboard left/right navigation. Arrows wrap across the six available images.
- **Gallery CTA:** the centered "Click to explore" link opens `/gallery`; filters and story descriptions stay on that dedicated page. The full Gallery page also has less repeated introductory text.
- **About:** added to both desktop and mobile navbar and included as a short homepage section with a link to `/about`.
- **Heading consistency:** shared PageHero and SectionHeading components center titles and descriptions; main section headings use consistent centered styling.
- **Contact:** removed the local-only form that did not transmit enquiries. Visitors use existing linked public channels, avoiding unnecessary personal-data entry.
- **Clean-up:** retained secondary routes in their own pages and footer; removed an unused `Events.jsx` page module while keeping `/events` redirected to `/activities`.

## Accessibility and affordability

The gallery uses React state and CSS Grid, not WebGL or auto-play. It respects reduced-motion settings, the existing low-data switch and native vertical scrolling. Image alt text and an outside-the-gallery illustrative-photo disclosure remain despite removing visual captions. The mobile bottom navigation has short labels, safe-area clearance, visible focus states and touch-sized links.

## Checks performed

- 30 `.js`/`.jsx` source modules parsed successfully (TypeScript JSX parser).
- Local JavaScript/JSX imports resolved.
- 15 declared React Router routes identified; all literal internal Link destinations resolved.
- Gallery 3-image limit, CSS grid gap, About navigation, route targets and image-only preview assertions passed.
- Stylesheet parsed with zero CSS syntax errors.
- A full `npm ci` / Vite production build was **not** completed: the Vite package is not in this environment's offline npm cache. This must be checked on the development machine.

Run `npm ci`, `npm run dev` and `npm run build` locally before deployment. Check the layout on a narrow phone and desktop, the swipe interaction and the mobile navbar. All gallery photos are still illustrative stock imagery; replace only with licensed/consented foundation event photographs.
