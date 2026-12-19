# QR / Offline

**A QR scanner, a QR generator, and nothing in between.**
Everything runs in the tab. No account, no upload, no API, no analytics. Turn the Wi-Fi off and it still works.

[![Live site](https://img.shields.io/badge/live-rudra--th.github.io%2Fqr--generator-ff5a1f?style=flat-square)](https://rudra-th.github.io/qr-generator/)
[![Release](https://img.shields.io/github/v/release/rudra-th/qr-generator?style=flat-square&color=17150f)](https://github.com/rudra-th/qr-generator/releases/latest)
[![Tests](https://img.shields.io/badge/tests-20%20passing-17150f?style=flat-square)](tests/qr.test.js)
[![License](https://img.shields.io/github/license/rudra-th/qr-generator?style=flat-square&color=ff5a1f)](LICENSE)

<p>
  <a href="https://rookieenough.github.io/Orion-Data/app/?id=qr-offline"><img src="icons/orion-badge.png" height="52" alt="Get it on Orion Store"></a>
  <a href="https://rudra-th.github.io/qr-generator/downloads/qr-offline-1.2.apk"><img src="icons/apk-badge.png" height="52" alt="Download the Android APK"></a>
</p>

**[Open the app](https://rudra-th.github.io/qr-generator/app.html)** · **[Chrome extension](extension/)** · **[Privacy](https://rudra-th.github.io/qr-generator/privacy.html)** · **[Releases](https://github.com/rudra-th/qr-generator/releases)**

![The landing page](docs/screenshots/landing.png)

![The app, making a code](docs/screenshots/app.png)

---

## Why this exists

Every QR generator I tried wanted an account, sent the content to a server, or buried the code under ads. For a Wi-Fi code that is your actual network password, that felt wrong. Almost none of them could read a code back, either.

So this one does both, and it never phones home. The encoder, the decoders, the camera loop and the history all live in the page.

---

## What it does

### Scan

Point the camera at a code, or feed it a screenshot. The frame is decoded by JavaScript in the tab and discarded.

- QR codes, plus EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, ITF and Codabar
- Native `BarcodeDetector` where it exists, then jsQR, then ZXing. ZXing is bundled and ready **before** the first frame, so a cold scan never waits on a download
- Upload from the camera roll, paste from the clipboard, or drag an image in. In the APK, Paste reads the system clipboard natively, because a WebView has no prompt to grant the web Clipboard API
- A stiff frame gets a second, slower pass instead of a "no code found"
- The result is parsed, not just printed. A Wi-Fi code can **Connect** through Android's own add-network screen (the network is saved, not just used once) with **Copy password** and **Open Wi-Fi settings** as the fallback. A contact opens Android's contact import directly. A link offers **Open link**, and a custom scheme offers **Open in app**

### Create

Type once and the code draws as you go. No generate button, no spinner.

| Type | What it encodes |
|---|---|
| Text / Link | Anything, with automatic link detection |
| Wi-Fi | WPA/WPA2, WEP or open, hidden networks included |
| Contact | A vCard 3.0 a phone can save |
| Email | To, subject and body pre-filled |
| Phone | Opens the dialer |
| Message | Opens an SMS draft |
| Location | A geo pin that opens in maps |

- Four damage levels: **Screen (L)**, **Standard (M)**, **Sticker (Q)**, **Rough use (H)**. H recovers from about 30% damage
- 256, 512 or 1024 px output, PNG or SVG
- Any foreground and background colour, with a contrast warning and an inverted-code warning
- A centre logo that switches error correction to H and keeps the code readable
- **Verify code** decodes the preview with the same pipeline as the scanner and tells you whether it reads back exactly what you typed
- **Edit in Create** turns anything you scanned back into a filled-in form

### Everywhere

- **Web tab.** A service worker caches the whole app, so it opens offline, after a reload, after a restart.
- **Home screen.** Install it as a PWA. `display: minimal-ui` keeps every link a real link instead of trapping it in a fullscreen shell.
- **Android APK.** The same app in a Capacitor shell, signed and published next to the site.
- **Chrome extension.** A code for the page you are on, and every code already on it. Also unpacked and on-device.

### Private by construction

- No background requests after load
- The camera stream is decoded in this tab, never recorded or uploaded
- Photos are decoded in the page and discarded
- History is `localStorage` only; Wi-Fi passwords are never written to it
- No cookies, no analytics, no third-party scripts
- `javascript:`, `data:`, `intent://`, `android-app:` and `file:` are never turned into links

---

## Use it

### The web app

<https://rudra-th.github.io/qr-generator/app.html>

Nothing to install. On iPhone and Android, "Add to Home Screen" gives you an offline copy.

The landing page is at <https://rudra-th.github.io/qr-generator/>. Its hero draws a real, scannable code as you type, including with JavaScript off, and the **Make a code** card asks for a network name and password, or a name and phone number, rather than raw payload text.

### The Android app

[**qr-offline-1.2.apk**](https://rudra-th.github.io/qr-generator/downloads/qr-offline-1.2.apk) · about 3.5 MB · `minSdk 24`

Signed, self-contained, and identical to the web app apart from the native bridges for saving, sharing, opening links, pasting from the clipboard, adding a Wi-Fi network and importing a contact. No network permission is needed to scan or generate, and adding a Wi-Fi network uses Android's own screen, so the app asks for no location or nearby-devices permission.

### The Chrome extension

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. **Load unpacked** and choose the `extension` folder
4. Pin it, or press `Ctrl+Shift+Q` (`⌘⇧Q` on macOS)

Prefer a file? [**qr-offline-extension-1.1.zip**](https://rudra-th.github.io/qr-generator/downloads/qr-offline-extension-1.1.zip) — unzip it anywhere, then load that folder.

The popup is two tabs. **Create** opens on *This page* with a code for the tab you are on, and its other chips ask for real fields — a network name and password for Wi-Fi, a name and number for a contact — rather than raw payload text. **Scan** finds every code already on the page, puts a clickable box on each one, and lists what it read. Everything ships inside the extension; nothing is fetched at runtime. See [`extension/README.md`](extension/README.md).

![The extension's Create tab](docs/screenshots/extension.png)

---

## How it works

```
camera frame ──► BarcodeDetector ──► jsQR ──► ZXing
                     (native)        (QR)     (1D + hard frames)

text ──► qr.js encoder ──► canvas / SVG
                │
                └── localStorage (history, settings)
```

- **Encoder:** [qrcode.js](https://github.com/davidshimjs/qrcodejs) by Kazuhiko Arase (MIT), vendored and extended with payload builders, parsers and SVG export
- **Decoding:** native `BarcodeDetector` → [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0) → [ZXing](https://github.com/zxing-js/library) (Apache-2.0), all vendored
- **No build step for the web app.** Plain HTML, CSS and ES5-flavoured JavaScript that runs as written
- **APK:** Capacitor copies the same files into a native shell; the web app stays the source of truth

The live loop measures its own decode time and backs off the resolution on slow hardware rather than dropping every frame.

---

## Project layout

```
index.html              landing page (hero, scan scene, make scene, proof)
privacy.html            privacy policy: what is stored, and where
landing.css             landing styles and scroll-scene mappings
landing.js              live hero code, scenes, downloads
app.html                the app shell: three views, result panel, settings
style.css               the app design system (light + dark)
sw.js                   service worker: versioned offline shell
manifest.webmanifest    install metadata
js/qr.js                encoder + payload build/parse + SVG export
js/scanner.js           camera lifecycle and decode pipeline
js/store.js             settings and history in localStorage
js/native.js            Capacitor bridge; no-op on the web
js/app.js               views, create flow, scan flow, history
jsqr.js                 vendored jsQR (Apache-2.0)
zxing.min.js            vendored ZXing UMD (Apache-2.0), loaded with the page
tests/qr.test.js        20 Node tests for payloads, parsing and colour maths
extension/              the Chrome extension (own README)
app/                    Capacitor shell used to build the signed APK
downloads/              the signed APK and the extension zip
docs/                   design notes, screenshots, store listing and publishing guide
fastlane/               Android store metadata (icon, screenshots, descriptions)
```

---

## Run it locally

```bash
git clone https://github.com/rudra-th/qr-generator.git
cd qr-generator
python -m http.server 8000
# open http://localhost:8000
```

The generator, image scanning and history also work from `file://`. Camera access does not, because browsers block it on `file://`; serve over `localhost` for the live scanner.

### Tests

```bash
node --test
```

Twenty tests, no dependencies, no install step. They cover every payload type building and parsing back, the schemes that are refused, escaping that keeps a `;` inside a Wi-Fi password or a `,` inside a contact name intact, host-shaped text, and the colour maths behind the contrast warning.

### Build the APK

```bash
cd app
npm install
npm run sync            # copy the web app, then cap sync android
npm run build:release   # signed APK
```

`app/android/keystore.properties` (gitignored) points at the release keystore. Without it the build still assembles, signed with the debug key. `npm run assets` regenerates the launcher icon and splash screens from `icons/icon-512.png`.

The build copies `app.html` to `www/index.html`, strips the landing markers out of `sw.js`, and points the manifest at `index.html`, so the APK never ships the landing page.

### Updating a deploy

`sw.js` caches the shell under `qr-offline-<version>`. **Bump `CACHE_VERSION` in `sw.js` whenever a precached file changes**, or returning visitors keep the old copy. A new worker installs quietly, the page offers *Reload*, and the old cache is dropped on activate.

Markup and scripts revalidate online (`cache: 'no-cache'`) and fall back to cache offline. Icons stay cache-first.

Deploy the site with any static host. This one is published from the `gh-pages` branch to GitHub Pages:

<https://rudra-th.github.io/qr-generator/>

The site is fully relative-path, so the same files also run from a domain root.

---

## Releases

Every shipped version is tagged and published with a changelog and the signed APK:

**[github.com/rudra-th/qr-generator/releases](https://github.com/rudra-th/qr-generator/releases)**

`1.2.0` fixes the bottom dock on Android: its background now runs to the screen edge under the gesture bar, with the tabs just above it. The store screenshots are now the dark theme, and the Orion listing picks them up from the fastlane folder.

`1.1.0` rebuilds the extension around two tabs (Create and Scan) with real fields, persistent clickable highlights and a one-time all-sites grant, and makes the app act on what it reads: Android's own add-network screen for a Wi-Fi code, the contact importer for a vCard, and a real system clipboard read for **Paste**. The landing page asks for the same fields instead of payload text.

`1.0.0` is the first public release: the offline web app, the landing page, the signed Android build and the Chrome extension.

### Store listings

The Android build is listed on **[Orion Store](https://rookieenough.github.io/Orion-Data/app/?id=qr-offline)**,
a free and open-source FOSS store that installs apps straight from their GitHub
releases. Updates follow the tags here, so a new release reaches the listing
without another submission.

IzzyOnDroid, the browser stores and Google Play are still to come. The checklist
and the listing copy are in [`docs/publishing.md`](docs/publishing.md) and
[`docs/store-listing.md`](docs/store-listing.md).

---

## Privacy

**Nothing leaves your device unless you ask it to.**

The only outbound actions are the ones you press: *Open link*, *Open in app*, *Search the web*, *Share*, a cross-origin image you explicitly allow the extension to fetch, and the one-time download of the page itself. There is no telemetry to switch off, because there is none.

---

## Credits

- QR encoding: [qrcode.js](https://github.com/davidshimjs/qrcodejs) by Kazuhiko Arase, MIT
- QR decoding: [jsQR](https://github.com/cozmo/jsQR), Apache-2.0
- 1D and hard-frame decoding: [ZXing](https://github.com/zxing-js/library), Apache-2.0
- Built by [Rudra](https://github.com/rudra-th)

## License

MIT. Do what you like with it. The vendored libraries keep their own licences and headers.
