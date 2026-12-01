# QR / Offline — Chrome extension

A QR code for the page you are on, and every QR code already on it. Everything
is decoded and encoded on your own machine; nothing is uploaded, and the only
thing kept on it is the handful of settings below.

## Install (unpacked)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. **Load unpacked** and choose this `extension` folder.
4. Pin it, or press `Ctrl+Shift+Q` (`⌘⇧Q` on macOS).

No build step, no npm install — the folder you see is the extension.

## What it does

### Page
The popup draws a code for the current tab the moment it opens. PNG, SVG, copy
the image, or send it to **Create** to edit. A link under the code jumps to
**Scan**.

### Create
Text, link, Wi-Fi, contact, email, phone, message and location, built by the
same encoder the website uses. Optional logo, PNG or SVG — size, error
correction and colours come from **Settings**.

### Scan
- **Find codes on this page** walks the document and reads pixels from `<img>`,
  `<canvas>`, inline `<svg>`, CSS `background-image`, shadow roots and
  same-origin iframes. It also screenshots the visible tab, which catches codes
  painted in ways the DOM cannot describe.
- **Choose an image…**, **Paste**, or drag an image onto the popup.
- Every hit is highlighted on the page for a few seconds, then listed with
  Open / Copy / New code.

Cross-origin images taint the page canvas, so the page cannot read their
pixels. Those are listed separately; press **Allow** once and the extension
fetches just those images with its own access. That is the only time the
extension talks to the network.

### Right-click
- A link → code for that link
- Selected text → code for the selection
- The page → code for the address
- An image → read the code inside it

Each opens the same popup in a small window with the payload already chosen.

### Settings
- **Appearance** — follow the system, or force light or dark.
- **Error correction** — L / M / Q / H for every code the popup draws.
- **Size** — 256 / 512 / 1024 px for PNG and SVG exports.
- **Colours** — module and background, with a swap button and a contrast
  warning when the pair drops under 4.5:1.
- **On open** — copy the page code to the clipboard, or scan the page straight
  away instead of showing the code first.
- **Scanning** — turn the visible-screen pass on or off, turn the multi-code
  sweep on or off, and choose how long found codes stay highlighted (off, 3, 6
  or 12 seconds).

Settings live in `chrome.storage.local` and never leave the browser.

## Permissions, and why

| Permission | Why |
|---|---|
| `activeTab` | Read the current tab's address and, on demand, its page. Only after you click the button. |
| `scripting` | Inject the scanner when you press **Find codes on this page**. |
| `contextMenus` | The four right-click entries. |
| `storage` | Remember your settings on this machine. |
| `clipboardRead` / `clipboardWrite` | **Paste** a code image, **Copy** a code image. |
| `optional_host_permissions` | Requested per site, only when a code sits on an image hosted elsewhere. |

There are no content scripts: nothing runs on any page until you ask.

## Files

```
manifest.json        MV3 manifest
popup.html/.css/.js  the whole UI
background.js        context menus only
content/scan.js      the page scanner (injected on demand)
lib/qr.js            encoder + payload parsing   (copied from ../js/qr.js)
lib/jsqr.js          QR decoder                  (copied from ../jsqr.js)
lib/zxing.min.js     everything else             (copied from ../zxing.min.js)
lib/decode.js        decode pipeline (native → jsQR → ZXing)
sync.mjs             re-copies the three shared files
icons/               16/32/48/128, resized from ../icons/icon-512.png
```

The three shared files are byte-for-byte copies of the website's, so the
extension can never drift from it. After changing any of them, run:

```
node sync.mjs
```

## Privacy

No account, no analytics, no telemetry, no remote code. Decoding and encoding
use files that ship inside the extension. The only outbound request is a
cross-origin image you explicitly allowed, fetched to read its pixels — and
that image's own host already served it to the page.
