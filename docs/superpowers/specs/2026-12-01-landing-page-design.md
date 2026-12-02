# QR / Offline — site root landing page

Date: 2026-12-01
Status: approved for build
Direction sheet: `.taste-skill/direction.json` (seed 1499533367, `one-motif`, hero `giant-cropped-shape`)

## What this is

The public root of `qrcodeit.surge.sh` becomes a product page that keeps the app one tap
away. The app itself moves to `app.html` and keeps every relative path it already uses, so
nothing inside it changes. The landing page is hand-written HTML, CSS and JS with no build
step, no CDN and no network request after the first load.

## The idea

A QR code is a grid of modules framed by three finder patterns, each with a four-module
quiet zone. That geometry is the page.

- The **finder pattern** (7x7 ring, 5x5 gap, 3x3 core) is the only shape on the page. It
  appears once at 120svh in the hero, cropped by the viewport; again as the bullet beside
  facts; again as the footer mark. Nothing else has a radius.
- The **quiet zone** is the framing rule: every picture sits inside a margin of at least one
  module at its own scale, and every section keeps the same outer margin.
- **Scroll is the beam.** A scanner sweeps a code; the page sweeps its own sections. The two
  held scenes are the ritual of scanning and the act of making, run at full screen.

One sentence: *a real scannable code and the ritual of scanning become the page's structure.*

## Palette and type

Kept from the app, unchanged.

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#f6f3ec` | page ground |
| `--ink` | `#17150f` | type, dark fields |
| `--ink-2` | `#57534a` | body |
| `--ink-3` | `#6f6a5e` | secondary |
| `--line` | `#e6e1d5` | filled separators only |
| `--surface` | `#ffffff` | plates, tiles |
| `--accent` | `#ff5a1f` | fills and marks only, never small text |
| `--accent-ink` | `#17150f` | type on accent |

One typeface: the system stack already in `style.css`. No web font, no monospace outside
literal code. Square corners on every page surface and button. The app fragments keep their
own radii because they are the real interface, marked `data-ui`.

## Section order

1. **Hero** — `Scan and make / QR codes offline`, the live field, the giant cropped finder
   pattern, and a white plate holding a real, scannable code that redraws as you type.
2. **Intro** — `The whole app, / on one device`, one statement with three inline interface
   fragments between the words.
3. **Scene: Scan a code** — held stage, 3 screens. Reticle draws in, the beam sweeps, a real
   code resolves, the result panel rises.
4. **Proof** — `Nothing leaves`, a board of filled tiles carrying verifiable facts.
5. **Scene: Make a code** — held stage, 2.4 screens. The create card opens like a shutter,
   type chips assemble, the code draws, the download row appears. The chips work.
6. **Stats** — `How much damage / can it take?`, a four-stop error-correction control and a
   real percentage with modules knocked out of the code.
7. **CTA** — `Open it / and scan.` on the accent field, the app's scan viewport at true size,
   and one action: open the app.
8. **Footer** — the finder pattern built large, plain links, Rudra attribution.

## Behaviour

- **Hero code** is real. The default text is the page URL when served over http(s), else
  `https://qrcodeit.surge.sh/`. Typing redraws it through `QR.draw`, debounced at 90 ms. The
  inline SVG in the markup is the same code, so the page is scannable with no script.
- **Scenes** run only when the viewport is at least 1100px and motion is allowed. Progress is
  read from `getBoundingClientRect` inside one `requestAnimationFrame` loop, written to a
  single `--p` custom property per scene. Nothing is laid out again while scrolling.
- **Reduced motion** and no script show the finished composition: reticle in place, code
  resolved, result panel open, captions at their last line.
- **Stats control** is a four-stop range input. It sets the error-correction level and the
  figure, and knocks out that share of the data modules on a canvas.
- **All exits are real links.** `app.html`, the APK in `downloads/`, the GitHub source and
  the licence. No `window.open`, no click handlers that navigate.

## Offline and the APK

- `sw.js` precaches the landing files, bumps `CACHE_VERSION`, and `cachedShell(request)`
  prefers the page that was asked for before falling back to `index.html`.
- `REQUIRED` stays `['./index.html', './js/app.js']` so an install can never fail on a
  missing `app.html`.
- `app/scripts/copy-web.js` copies `app.html` to `www/index.html`, rewrites the manifest
  `start_url` to `./index.html`, and strips the landing block from the copied `sw.js`. The
  APK therefore ships exactly the app, at the same paths as before, and never the landing
  page or its assets.

## What is deliberately absent

No stock photography, no device frames, no fake dashboards, no icon grid, no gradients, no
resting shadows, no eyebrow labels, no decorative numbering, no monospace outside code, no
carousel, no modal, no cookie banner. The interface shown is the app's own markup, marked
`data-ui`, at true size.
