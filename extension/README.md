# QR / Offline — Chrome extension

A QR code for the page you are on, and every QR code already on it. Everything
is decoded and encoded on your own machine; nothing is uploaded, and the only
thing kept is the handful of settings below.

Two tabs, because there are two jobs: **Create** makes a code, **Scan** reads
the ones already on the page.

## Install (unpacked)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. **Load unpacked** and choose this `extension` folder.
4. Pin it, or press `Ctrl+Shift+Q` (`⌘⇧Q` on macOS).

No build step, no npm install — the folder you see is the extension. A zipped
copy is attached to each [release](https://github.com/rudra-th/qr-generator/releases)
and served at
[`downloads/qr-offline-extension-1.1.zip`](https://qrcodeit.surge.sh/downloads/qr-offline-extension-1.1.zip);
unzip it and load that folder the same way.

## Create

Open the popup on a page and **This page** is already selected: the code holds
that address, with the page title and URL underneath, and **PNG**, **SVG**,
**Copy** and **Edit** next to it. **Edit** turns the address into a normal link
field you can change. A link under the code jumps to Scan.

The other chips ask for fields, not payload text:

- **Text** — anything you like
- **Link** — an address, with or without `https://`
- **Wi-Fi** — network name, password, WPA / WEP / open, hidden
- **Contact** — name, phone, email, organisation
- **Email** — to, subject, message
- **Phone** — one number
- **Message** — number and text
- **Location** — latitude, longitude, optional place name

**Code settings** sit directly under the code and change the code you are
looking at: error correction (L/M/Q/H), export size (256/512/1024), module and
background colours with a swap button and a contrast warning under 4.5:1, and a
centre logo.

## Scan

**Find codes on this page** walks the document and reads pixels from `<img>`,
`<canvas>`, inline `<svg>`, CSS `background-image`, shadow roots and
same-origin iframes. A second pass can read the visible screen, which catches
codes painted in ways the DOM cannot describe.

**Choose an image…**, **Paste**, or drop an image on the popup to read a code
that is not on the page.

Every hit gets one box on the page, drawn in a shadow root so no page style can
move it. The box hugs the code, scrolls with it, and stays until you deal with
it:

- a link opens on click
- anything else copies on click and says **Copied**
- a repeat of the same payload on the same page still gets its own box

Highlights go when you click them or close the popup — closing the popup drops
the port the background worker listens on, so the layer cannot be left behind.
**Clear highlights** in Scan settings clears them immediately.

**Scan settings** live under the results: read the visible screen, sweep for
several codes at once, read 1D barcodes too, and keep highlights **until I
click or close** (the default), 3, 6 or 12 seconds, or not at all. The same
panel shows site access and **Clear highlights**.

### Codes on images hosted elsewhere

A cross-origin image taints the page canvas, so the page cannot read its
pixels. Those images are listed separately: press **Allow all sites** once and
the extension fetches just those images with its own access. That grant covers
every page, is asked for once, and is the only time the extension talks to the
network — and only for an image the page already loaded.

## The gear

The gear holds only choices that apply to both tabs:

- **Appearance** — follow the system, or force light or dark
- **On open** — copy the page code to the clipboard, or go straight to Scan
- **Reset to defaults**

Code settings stay in Create and scan settings stay in Scan, next to the thing
they change, rather than in one long settings page.

## Right-click

- A link → code for that link
- Selected text → code for the selection
- The page → code for the address
- An image → read the code inside it

Each opens the same popup in a small window with the payload already chosen.

## Permissions, and why

| Permission | Why |
|---|---|
| `activeTab` | Read the current tab's address, and its page on demand. Only after you click the button. |
| `scripting` | Inject the scanner when you press **Find codes on this page**, and paint the highlight boxes. |
| `contextMenus` | The four right-click entries. |
| `storage` | Remember your settings in this browser. |
| `clipboardRead` / `clipboardWrite` | **Paste** a code image, **Copy** a code image or a scanned payload. |
| `optional_host_permissions` | Asked for once, as **Allow all sites**, and used only to fetch a cross-origin image the page itself cannot read. |

There are no declared content scripts: nothing runs on any page until you ask.
The scanner is injected on demand, and the highlight layer is a shadow root
that only exists while the popup is open.

## Files

```
manifest.json        MV3 manifest
popup.html/.css/.js  the whole UI: Create, Scan, the gear
background.js        right-click entries, and the port that clears highlights
content/scan.js      the page scanner and the highlight layer (injected on demand)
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
