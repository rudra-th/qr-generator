# Extension Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the extension redesign: two tabs (Create, Scan), This page inside Create, gear in the header, one all-sites permission, and clickable per-code highlights that scroll with the page and persist until clicked or until the popup closes.

**Architecture:** The popup owns the view model and permissions; `lib/decode.js` returns geometry with every hit; `content/scan.js` draws one document-anchored shadow-DOM box per hit and handles click-to-open/copy; `background.js` clears highlights when the popup port disconnects.

**Tech Stack:** Manifest V3, plain ES5-flavoured JS, jsQR + ZXing, CSS custom properties, Playwright Chromium 151 for verification.

**Spec:** `docs/superpowers/specs/2026-12-02-extension-redesign.md`

## Global Constraints

- No build step, no new dependencies.
- Everything stays on-device; no network call beyond a cross-origin image the user explicitly allowed.
- Brand palette: `#f6f3ec`, `#17150f`, accent `#ff5a1f`.
- Popup stays 380px wide; the primary Scan action and the page code stay above the fold.
- Existing settings keys keep working (`theme`, `ecc`, `size`, `fg`, `bg`, `autoCopy`, `autoScan`, `screenshot`, `deepScan`, `highlight`).
- `highlight`: `-1` sticky (default), `0` off, `3`/`6`/`12` seconds.
- Outbound opens only for `http(s)`, `mailto:`, `tel:`, `sms:`, `geo:`.

## Review Focus

- A page with six codes in one image: every code gets its own box, not one box around the image.
- Scrolling a tall page: boxes move with their code, no drift, no reflow of the page.
- Clicking a link box opens one tab; clicking a Wi-Fi/text box copies and removes only that box.
- Closing the popup: every highlight disappears.
- A cross-origin image: exactly one Chrome prompt for all sites, then the image reads without a second prompt.

---

### Task 1: Geometry in the decoder

**Files:** Modify `extension/lib/decode.js`

**Interfaces:**
- Produces: `Decode.canvasAll(canvas, {multi, cheap, deadline}) -> Promise<[{text, format, box:{x,y,w,h}}]>`; `Decode.imageAllSized(source, opts) -> Promise<{hits, width, height}>`.

- [ ] Add `boxFromPoints`, `nativeAll`, `jsqrAll`, `zxingAll`, `decodeCanvasAll`, `withUpscaleAll`, `sweepAll`, `decodeImageAllSized`.
- [ ] Keep `Decode.canvas` and `Decode.imageAll` as before (callers outside this change).
- [ ] Dedupe sweep hits by text plus centre distance, not text alone, so two copies of one code both survive.
- [ ] Export `canvasAll`, `imageAllSized`.

### Task 2: Document-anchored clickable highlights

**Files:** Modify `extension/content/scan.js`

**Interfaces:**
- Consumes: `Decode.canvasAll`.
- Produces: `run(budget, {multi}) -> Promise<{hits:[{text, format, where, rect}], blocked, stats}>` with `rect` in document coordinates; `show(hits, {sticky, ms})`; `clear()`.

- [ ] Track an `origin` through `collect` so same-origin iframes map to top-document coordinates.
- [ ] `run` returns rects, does not draw.
- [ ] `show` builds a shadow-DOM layer at `position:absolute; top:0; left:0` on `documentElement`; one `<a href>` per safe link and one `<button>` per copyable payload.
- [ ] Box click: link opens natively; button copies then removes that box. Esc clears.
- [ ] Register `chrome.runtime.onMessage` once for `qr:clear`.

### Task 3: Clear on popup close

**Files:** Modify `extension/background.js`

- [ ] Add a `qr-popup` port; remember the scanned tab id; on disconnect send `{type:'qr:clear'}` to that tab.

### Task 4: Two tabs, This page, split settings

**Files:** Rewrite `extension/popup.html`, `extension/popup.js`, modify `extension/popup.css`

- [ ] Header: mark, wordmark, spacer, gear. No badge.
- [ ] Tabs: Create, Scan.
- [ ] Create: plate, identity, chips (`This page` first), form, actions, `Code settings` details (ECC, size, colours, logo).
- [ ] Scan: primary action, image/paste, status, permission callout, results, `Scan settings` details (screenshot, multi, 1D, highlight duration, site access, clear highlights).
- [ ] Settings panel behind the gear: appearance, on-open behaviour, reset, privacy note, back.
- [ ] `This page` selected on open when the tab is http(s); Edit switches to Text/Link with the URL filled.
- [ ] Popup 380px: both tabs, the code, and the Scan button above the fold.

### Task 5: One permission for all sites

**Files:** Modify `extension/popup.js`

- [ ] `ALL_ORIGINS = ['*://*/*']`; `requestAllSites()` checks `permissions.contains` then requests once.
- [ ] Permission callout text names no host; button says `Allow all sites`.
- [ ] Scan settings shows granted/not granted, allows revoke.
- [ ] Blocked cross-origin images retry immediately after a grant.

### Task 6: Highlight orchestration in the popup

**Files:** Modify `extension/popup.js`

- [ ] After a DOM scan, call `window.__qrPageScan.show(hits, opts)` with doc-coordinate rects.
- [ ] Screenshot hits: fetch viewport metrics, scale boxes by `innerWidth / imageWidth`, add `scrollX/scrollY`.
- [ ] Call `show` only when `highlight !== 0` and at least one rect exists.
- [ ] Tell the background port the scanned tab id; clear on `pagehide`.

### Task 7: Docs and verification

**Files:** Modify `extension/README.md`, `extension/manifest.json`

- [ ] Version `1.1.0`; README documents the two modes, the all-sites grant, sticky highlights, click behaviour.
- [ ] Playwright fixture: one code, three images, six codes in one image, cross-origin image, tall page. Verify boxes land, scroll, click/copy, clear on close, one prompt.
- [ ] Run existing `node --test` (app unchanged) and the extension checks.
