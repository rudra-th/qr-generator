# Store listing copy

One source of truth for every store. Copy from here rather than retyping, so the
name, the claims and the privacy line stay identical everywhere. Update the
version block at the bottom when a release ships.

---

## Identity

| Field | Value |
|---|---|
| Name | **QR / Offline** |
| Package (Android) | `com.rudra.qroffline` |
| Version | `1.2` / versionCode `3` |
| Extension ID | assigned by the browser on first upload |
| Category (Android) | Tools / Utility |
| Category (browser) | Productivity |
| License | MIT |
| Source | <https://github.com/rudra-th/qr-generator> |
| Website | <https://qrcodeit.surge.sh> |
| Privacy policy | <https://qrcodeit.surge.sh/privacy.html> |
| Support / contact | <https://github.com/rudra-th/qr-generator/issues> |
| Price | Free, no ads, no in-app purchases |

**A public contact email is still required** by Google Play, the Chrome Web
Store and Edge Add-ons. GitHub Issues is not enough for those three. Decide on
an address before starting those listings.

---

## Short text

**Tagline (≤ 80 characters)**

> Scan and make QR codes without a network.

**Short description (≤ 80 characters, Play + Chrome)**

> Offline QR scanner and generator. No account, no upload, no ads.

**Chrome summary (≤ 132 characters)**

> Scan and make QR codes on your device. A code for this page, every code already on it, and nothing uploaded.

**One-liner for directories**

> A QR scanner and generator that run entirely on your device — no account, no
> upload, no analytics, and it works with Wi-Fi off.

---

## Full description

Use this for Google Play, Amazon, Samsung and Orion. Chrome and Edge get the
short version plus the feature list.

```text
QR / Offline scans QR codes and makes them, and it does it without a network.

Point the camera at a code, choose a screenshot, paste an image, or drag one in.
The frame is decoded on your device, then discarded. Nothing is uploaded, and
there is no account to create.

MAKE
• Text and links, with automatic link detection
• Wi-Fi: WPA/WPA2, WEP, or open, hidden networks included
• Contact: a vCard 3.0 your phone can save
• Email with subject and body, phone, SMS, location
• Four damage levels, 256/512/1024 px output, PNG or SVG
• Any foreground and background colour, with a contrast warning
• A centre logo that keeps the code readable
• Verify code: decodes the preview and compares it with what you typed

SCAN
• QR codes, plus EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93,
  ITF and Codabar
• Native BarcodeDetector where it exists, then jsQR, then ZXing — all bundled,
  so a cold scan never waits on a download
• A second, slower pass for a difficult frame instead of "no code found"
• Results you can act on: open a link, add a Wi-Fi network through Android's
  own screen, save a contact, dial, message, or open a map pin
• History stays on the device, and Wi-Fi passwords are never written to it

PRIVATE BY CONSTRUCTION
• No analytics, no telemetry, no cookies, no third-party scripts
• No background requests after the page loads
• Camera frames and chosen images are decoded in memory, never recorded
• Works with Wi-Fi off

ALSO
• Web app and installable PWA
• Signed Android APK, Android 7.0 (minSdk 24) and newer
• Chrome extension that also finds every code already on a page

Source, issues and releases:
https://github.com/rudra-th/qr-generator

Privacy:
https://qrcodeit.surge.sh/privacy.html
```

**Chrome / Edge description (shorter)**

```text
A QR code for the page you are on, and every QR code already on it.

Create
• A code for this tab, ready to scan or copy
• Wi-Fi, contact, email, phone, SMS and location, with real fields instead of
  raw payload text
• Damage level, size, colours and a centre logo
• Download as PNG or SVG

Scan
• Finds every code on the page and draws a clickable box on each one
• Lists what each code contains: links, Wi-Fi, contacts, text
• Highlights stay put while you scroll, for the time you choose
• Everything is decoded locally

Nothing is fetched at runtime. No analytics, no account, no upload.

Privacy: https://qrcodeit.surge.sh/privacy.html
Source: https://github.com/rudra-th/qr-generator
```

---

## Keywords and tags

Use these where a store asks for tags or keywords. Do not stuff them into prose.

`qr code` · `qr scanner` · `qr generator` · `offline` · `privacy` · `no ads` ·
`wifi qr` · `vcard` · `barcode scanner` · `open source` · `pwa` ·
`chrome extension`

GitHub topics (already applied):

`qr-code` `qr-generator` `qr-scanner` `offline` `privacy` `android` `apk`
`chrome-extension` `pwa` `vanilla-javascript` `no-tracking` `wifi-qr` `vcard`
`barcode-scanner` `capacitor`

---

## Assets

| Asset | Size | Where it is |
|---|---|---|
| App icon | 512 × 512 PNG | `icons/icon-512.png` |
| Adaptive / maskable icon | 512 × 512 PNG | `icons/icon-maskable-512.png` |
| Feature graphic | 1024 × 500 PNG | **to make** |
| Phone screenshots | 4 × 1080 × 1920 PNG, dark | `fastlane/metadata/android/en-US/images/phoneScreenshots/1–4.png` (sources: `docs/screenshots/phone-dark-*.png`) |
| Chrome screenshots | 1280 × 800 or 640 × 400 | **to make from the popup** |
| Chrome small promo tile | 440 × 280 | **to make** |
| Orion icon | any square URL | raw GitHub `icons/icon-512.png` |
| Orion screenshots | phone screenshots | raw GitHub `docs/screenshots/phone-dark-*.png` |

The phone screenshots are the app itself in its dark theme: Create with a live
code, Scan, Recent, and a scanned Wi-Fi code with **Connect** (Settings is the
fifth source, kept in `docs/screenshots/phone-dark-settings.png`). They are
captured from the web build at a 432 × 768 viewport (2.5×) — the same UI the APK
bundles; the Wi-Fi shot is taken with the native bridge present so it matches the
APK, not the browser fallback. The light originals stay in
`docs/screenshots/phone-*.png`. The dock was checked on the emulator after the
1.2 inset fix: its background now reaches the screen edge under the gesture bar,
and the tabs sit just above it.

The feature graphic and the Chrome screenshots are the only listing assets not
already in the repo. Everything else can be uploaded as it is.

---

## Data and permission answers

These are the answers for the forms every store asks. They match `privacy.html`.

**Does the app collect or share user data?** No. No account, no analytics, no
advertising SDK, no crash reporter, no server.

**Data types collected:** none.

**Data types shared:** none.

**Is data encrypted in transit?** Not applicable — no data is transmitted.

**Can users request deletion?** There is nothing on a server to delete. History
and settings live in `localStorage` on the device and are removed by clearing
site/app storage or uninstalling.

**Ads:** none.

**In-app purchases:** none.

**Target audience:** 13+ / general. Not directed at children.

**Camera:** used only while the scanner is open, to decode frames on-device.
Optional — images work instead.

**Clipboard:** read only when the user presses **Paste**; written only when the
user presses **Copy**.

**Location:** no location permission. A `geo:` code can be opened in a maps app
at the user's request.

**Android permissions declared:**

| Permission | Why |
|---|---|
| `CAMERA` | scan a code; optional |
| `INTERNET` | Capacitor serves the bundled files to its own WebView from `localhost`; no remote requests are made |
| `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion 28`) | save PNG/SVG to Downloads on Android 9 and older |

**Extension permissions:** `activeTab`, `scripting`, `storage`, `contextMenus`,
`clipboardRead`, `clipboardWrite`, and optional `*://*/*` host access.

**Remote code:** none. All JavaScript is packaged in the extension and the APK.

---

## Release notes — 1.2.0

```text
The bottom bar now sits where it belongs on Android.

• The dock's background runs all the way to the screen edge, under the gesture
  bar, and its three tabs sit just above it instead of floating with a strip of
  paper underneath.
• Store screenshots are now the dark theme: Create, Scan, Recent and a scanned
  Wi-Fi code with Connect.

No new permissions, no new features, no data collection.
```

## Release notes — 1.1.0

```text
The app now acts on what it reads.

• A Wi-Fi code can add the network through Android's own add-network screen.
  Copy password and Open Wi-Fi settings are there when that is not possible.
• A contact code opens Android's contact importer directly.
• Paste reads the system clipboard in the APK, where a WebView has no
  clipboard prompt.
• The Chrome extension is rebuilt around two tabs. Create opens on This page;
  Scan finds every code on the page and keeps clickable boxes on them.
• The landing page asks for a network name and password, or a name and number,
  instead of raw payload text.
```

---

## Claims to avoid

These are true statements that are easy to overstate. Keep them exact:

- Say **"no background requests"**, not "no network permission" — the APK
  declares `INTERNET` for the local WebView.
- Say **"decoded on your device"**, not "never touches a server" — a code the
  user chooses to open does go to that destination.
- Say **"Wi-Fi passwords are never written to history"**, not "passwords are
  never stored" — Android stores the network once the user adds it.
- Do not claim on-device verification of the APK's Wi-Fi, contact and paste
  flows until it has actually been run on a phone.
