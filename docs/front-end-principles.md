# Front-end principles

The ten principles this website is built to, what each one means here, and what keeps it in place. Numbers are from the production build on 15 December 2026.

## 1. Know your audience

Most visitors are in and around Pongola, on a phone and on prepaid data. Some are families asking for help, some want to volunteer or sponsor, and many come to vote in the community awards, often from a link on WhatsApp.

So the site:

- puts "Ask for help" at the top of every page on wide screens, and in the menu and the footer;
- shares to WhatsApp first;
- has a low-data mode that hides photos, switched on by itself when the browser asks to save data;
- uses plain words and leaves out decoration that does no job.

## 2. Fast load times

Aim: the main content shows within 3 seconds on a slow 4G phone.

- Each page downloads its own code only when someone opens it. The app starts that download, and the page's first photo, as soon as it starts, not after it has drawn the header.
- Pointing at, touching or focusing a link starts its page downloading. A few seconds after the first page has loaded, the header's pages download quietly too (not in low-data mode).
- Photos are WebP, in more than one size where it helps (`srcSet` and `sizes`), and cards get a 4:3 crop instead of a tall photo cropped by the browser.
- Built code has a fingerprint in its file name, so `render.yaml` lets browsers keep it for a year. Photos are kept for a day.
- Fonts are the phone's own, so there is nothing to download.

Measured with Lighthouse 12 (mobile, the default slow 4G and slower processor) on 13 pages:

| | Before | After |
| --- | --- | --- |
| Performance score | 78 to 98 | 95 to 96 |
| Largest content shown | 1.9 to 2.8 s | 1.8 to 2.4 s |
| Layout shift | up to 0.36 | 0 on every page |

With Chrome's own "Slow 4G" setting and nothing cached, the main content of every page showed in 2.6 to 2.9 s (the photos page took 4.9 s before).

What keeps it in place:

- `npm run check:budget` (in `npm run check` and in CI): the main script stays under 112 KB compressed (it is mostly React), each page's script under 15 KB, and the styles under 10 KB.
- `src/test/budget.test.js`: photos on pages stay under 90 KB, the homepage photos only wide screens download under 180 KB, and photos opened in the viewer under 200 KB. A photo cleared for the gallery must be compressed first.
- `src/test/performance.test.jsx`: the photo downloaded early is exactly the one each page shows, so nothing downloads twice.

## 3. Responsive design

One column on phones from 320 px wide, more columns from 640, 768 and 1024 px. Photos fill their frames, and phones get crops made for them.

Checked on all 25 addresses at 320, 360, 390, 412, 768, 820, 1024, 1280, 1440 and 1920 px: no page scrolls sideways, no text is cut off, and nothing covers a button or link.

## 4. Simple navigation

- Six links in the header (Home, About, Our work, Campaigns, Awards, Contact) and a "Get involved" button. The phone menu has the same links in the same order.
- The current page is marked, for screen readers too (`aria-current`).
- Inner pages have breadcrumbs, and the footer lists every page in three groups.
- If a click has to wait for a page to download, a thin bar along the top shows it was heard.

## 5. Clear visual hierarchy

Every page starts with one heading and a short line saying what the page is for, on a dark green band. Below it, each section has one heading and at most one main button. Important notices use `StatusBanner`, and nothing else on the page looks like one.

## 6. Intentional typography

- Headings in Georgia, text in the phone's own sans-serif.
- Text is 16 px with a line height of 1.65. The smallest text on the site is 13 px, kept for photo credits and short labels such as "Final".
- Paragraphs are kept to a comfortable width. The check found no paragraph with more than 85 characters a line, and none with a line height under 1.4, at any screen width.

## 7. Whitespace

Sections use the same spacing everywhere (`.section-space`: 56, 64 or 80 px depending on the screen), and the page edges use `.container-shell` (20, 24 or 32 px). Use these rather than new values.

## 8. Consistency

Buttons, links, forms, photos, dialogs, notices and error messages all come from `src/components/ui/` (see `docs/component-library.md`). Colours come only from the tokens, and `npm run check:tokens` fails on anything else.

## 9. Accessibility

Built to WCAG 2.2 AA.

- axe finds no problems on any page, and Lighthouse gives accessibility 100 on every page measured.
- Everything you can tap is at least 44 px.
- Moving through any page with the Tab key, every stop shows a clear focus ring, and none is hidden under the sticky header.
- Pages still work with wider letter, word and line spacing (WCAG 1.4.12).
- A skip link goes to the main content, and changing page moves focus there.

## 10. Clear feedback and fewer mistakes

- Forms check answers when the button is pressed, never while someone is still typing. Each problem shows under its question and is linked to it.
- On the nomination form, a box at the top says how many things need fixing and links to each one, and long answers have counters. A "Check what you wrote" step comes before anything would be sent.
- "Just a moment…" appears only if a page takes more than a moment to load, so fast loads don't flash it.
- If a page doesn't finish downloading, it says so and offers "Try again", while the header and footer keep working.
- "Copy link" says when it worked, and what to do instead if the browser blocks it.

## Before a release

1. Run `npm run check`.
2. Run Lighthouse (mobile) on the homepage, a form page and the photos page of the built site. Performance should stay at 90 or more, and the other three scores at 100.
3. Try the main tasks on a real phone with low-data mode on: ask for help, find an event, and vote in the practice vote.
