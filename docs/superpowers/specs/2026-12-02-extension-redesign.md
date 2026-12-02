# Extension redesign: two modes, one permission, real highlights

Date: 2026-12-02
Status: proposed

## Intent

The extension should feel like the same product as the app: two things you do,
**Create** and **Scan**, with the settings that belong to each sitting under it.
Scanning should stop nagging site by site, and a found code should be visible,
clickable, and stay put while the page scrolls.

The user's words: two options on top (Create, Scan); Create has an option for
this site; settings icon in the header; ask for all websites once; highlight
every code; keep highlights until click or popup close; clicking a highlight
opens it; highlights scroll with the page; more and better scan settings.

## Goals

- One top-level choice: Create or Scan.
- A "This page" option inside Create, selected when the popup opens on a page.
- A gear in the header, not a fourth tab. Create settings live in Create; scan
  settings live in Scan; the gear holds only app-wide choices.
- One Chrome permission prompt for every site, requested from an explicit
  control and from the first blocked image, never once per host.
- Every distinct code gets its own highlight, including several codes inside
  one image, and the highlight tracks the code while scrolling.
- A highlight is a button: click it to open a link, or copy a non-link payload.
- Highlights persist until the user clicks one, presses Clear, or closes the
  popup.

## Non-goals

- A content script that runs on every page. Injection stays on demand.
- Network access for decoding. The APK/web app are untouched by this work.
- A redesign of the app itself. Only the extension changes.
- Scanning codes that are offscreen. The page pass still walks the DOM; the
  screenshot pass still covers what is painted in the viewport.

## Constraints

- Manifest V3, Chrome 102+.
- `optional_host_permissions` is already `*://*/*`; keep `activeTab` for the
  initial page read.
- The popup is small: new controls must be collapsible and must not push the
  code or the Scan button below the fold.
- No new dependencies; jsQR and ZXing are already bundled.
- Existing settings keys stay valid, so returning users keep their choices.

## Approaches

### Navigation and settings

1. **Two tabs, contextual settings, gear for global** (chosen). Create and Scan
   become the tab bar. "This page" is the first chip in Create and is selected
   on open when the tab is http(s). ECC, size, colours and logo move into a
   collapsed "Code settings" inside Create. Screen pass, multi-code, highlight,
   1D and site access move into a collapsed "Scan settings" inside Scan. The
   gear opens a small panel for appearance, on-open behaviour, reset and about.
2. Keep a hidden Settings view reached by the gear, with deep links from each
   tab. Fewer files touched, but the controls stay far from the thing they
   change, which is the complaint.
3. Put every control inline, always visible. Honest but makes the popup long.

### Permission

1. **One all-sites grant** (chosen). `chrome.permissions.request({origins:
   ['*://*/*']})` shows a single Chrome dialog. Expose it as a row in Scan
   settings ("Read images from any site", with grant/revoke and current state)
   and as the inline callout when a scan meets cross-origin images. After a
   grant, retry those images immediately.
2. Ask automatically on the first scan. Fewer taps, but a broad permission
   appearing without context is the wrong trade for a privacy-first product.
3. Keep per-host requests. Directly contradicts the request.

### Highlight geometry

1. **Per-code boxes, document-anchored** (chosen). Decoders return geometry:
   native `BarcodeDetector` gives `boundingBox`, jsQR gives `location` corners,
   ZXing gives `resultPoints`. For several codes in one image, reuse the
   existing two-scale tile sweep and map each tile hit back to the source
   element. Draw one absolutely-positioned box per code against the document,
   so scrolling moves it without JavaScript; re-place on resize. The screenshot
   pass maps viewport pixels to CSS pixels and sends its rects to the same
   layer.
2. One box around each whole element. Cheap, but an image with six codes gets
   one box and the request is unmet.
3. Outline the element with CSS only. Same failure as 2, plus it cannot show
   which code was read.

### Click behaviour

1. **Open links, copy everything else** (chosen). http(s), mailto, tel, sms and
   geo open in a new tab through the same allow-list the result cards use. A
   Wi-Fi, contact, app-scheme or plain-text payload is copied and the box shows
   "Copied" before clearing. `javascript:`, `data:`, `file:` and friends are
   never opened.
2. Click opens the popup result card. The popup may be closed, and reopening it
   on click is not a gesture the extension can perform reliably.
3. Click only copies. Loses the obvious action for a link.

## Design

### Header and tabs

```
[mark] QR/Offline                    [gear]
[      Create      |      Scan      ]
```

The "on-device" badge leaves the header; the footer already says it. The gear
is a 32px icon button with an accessible label and opens the settings panel
with a back control.

### Create

- Chips: **This page**, Text/Link, Wi-Fi, Contact, Email, Phone, Message,
  Location.
- This page draws the active tab URL, shows the page title and host, and offers
  PNG / SVG / Copy / Edit (Edit fills the text field so the URL can be changed).
- The preview plate stays at the top, so the first thing on open is still a
  code for the page.
- Under the form, `<details>` **Code settings**: error correction, size,
  colours and contrast warning. The logo button stays beside the size control.
- If the popup is opened on a restricted page (chrome://, the Web Store), This
  page says so and selects Text instead.

### Scan

- Primary action stays **Find codes on this page**.
- Secondary: choose an image, paste.
- Results list as today, with Open / Copy / New code.
- Under the results, `<details>` **Scan settings**:
  - Read the visible screen (screenshot pass)
  - Look for several codes at once
  - Read 1D barcodes too
  - Highlight: Until I click or close (default), 12 s, 6 s, 3 s, Off
  - Site access: state + **Allow all sites** / **Revoke**
  - A **Clear highlights** button appears while highlights are up.
- The permission callout keeps one sentence and one button: **Allow all
  sites**. It no longer names a host.

### Highlight layer

- A single layer element, `position:absolute; top:0; left:0`, appended to the
  document element, `pointer-events:none`.
- One box per hit, `position:absolute` at document coordinates, 2px accent
  border, 8px radius, soft halo, `pointer-events:auto`, `cursor:pointer`,
  `role=button`, `tabindex=0`, `aria-label` with the payload summary.
- A label chip sits at the top-left of the box and names the link host or the
  payload kind. Hover and focus raise the halo. Esc clears the layer.
- Click or Enter/Space: open or copy. After the action, remove that box; the
  rest stay until clicked or cleared.
- No timer by default. Timed modes remain available.
- The popup sends `qr:clear` on `pagehide`; the content script also clears on
  a new scan, on page unload, and when the user presses Clear.
- Reposition on resize and on scroll for boxes whose element is fixed or
  sticky; ordinary boxes need nothing because they are document-anchored.

### Multi-code decoding

- Add `Decode.canvasAll(canvas, opts)` returning `[{text, format, box}]` with
  `box` in the canvas's pixel space.
- Native first (all detections), then jsQR (one, with corners), then the tile
  sweep when `opts.multi` and more than one code may be present. Each tile hit
  is offset by the tile origin and deduped by text plus centre distance.
- The content script calls `canvasAll` per candidate and converts each box to
  document coordinates through the element's rect and the raster scale.
- The screenshot pass returns boxes in image pixels; the popup scales them by
  `innerWidth / imageWidth` and adds `scrollX/scrollY` before sending them to
  the layer.
- The result list dedupes by text, as today. The layer does not: two copies of
  the same code are both highlighted.

### Permissions

- `requestAllSites()` checks `chrome.permissions.contains` first, then requests
  `*://*/*` once.
- The Scan settings row shows granted/not granted and can revoke with
  `chrome.permissions.remove`.
- Blocked cross-origin images call the same function. No per-origin array is
  built any more.
- `captureVisibleTab` keeps working from a toolbar click through `activeTab`,
  and now also works when the popup is opened programmatically after the
  all-sites grant.

## Files

- `extension/popup.html` — header, two tabs, create/scan/settings panels,
  inline settings blocks.
- `extension/popup.css` — tab bar of two, header gear, collapsed settings,
  access row, highlight-related popup buttons.
- `extension/popup.js` — view model, This page, settings split, permission
  flow, highlight orchestration, popup-close clear.
- `extension/content/scan.js` — document-anchored layer, per-code boxes,
  click/copy/open, clear API, no auto-highlight.
- `extension/lib/decode.js` — geometry in hits, `canvasAll`, sweep offsets.
- `extension/manifest.json` — version bump only (permissions unchanged).
- `extension/README.md` — new navigation, permission model, highlight
  behaviour.

## Verification

- A fixture page with one code, three separate images, six codes inside one
  image, a cross-origin image and a tall page.
- Highlight boxes land on each code, survive scrolling, and clear on click or
  popup close.
- A click on a link opens one tab; a click on a Wi-Fi code copies the payload.
- A scan that meets a cross-origin image asks once for all sites; after the
  grant the image is read without a second prompt.
- Popup at 380px wide: both tabs, the page code, and the primary Scan action
  stay above the fold; settings are collapsed.
- Keyboard: tabs, gear, chips, and highlight boxes are all reachable; Esc
  clears highlights.
- Re-run the existing extension checks in Playwright Chromium 151.

## Decisions left to the builder

- Exact chip order and labels.
- Whether "Read 1D barcodes too" defaults on (yes, matching today) and whether
  it is exposed at all.
- The label copy for the access row.
- Whether the gear panel is a full view or a sheet; a full view is simpler and
  matches the existing markup.
