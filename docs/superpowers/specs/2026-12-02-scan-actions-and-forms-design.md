# Scan actions, clipboard paste, and real fields on the landing page

**Date:** 2026-12-02
**Status:** draft for approval

## Intent

Three complaints, one theme: the things around the code should work as well as the
code itself.

1. On the landing page, choosing Wi-Fi or Contact drops a raw `WIFI:T:WPA;S:…;;`
   string into a text box. It should ask for a network name and password, a name
   and a phone number — like the app already does.
2. Inside the APK, Paste says "blocked". A WebView has no permission prompt for
   the clipboard, so the read can never be granted.
3. After a scan, a Wi-Fi code offers only "Copy password" and a contact code writes
   a `.vcf` into Downloads where Android never offers to open it. Neither feels
   like anything happened.

## Goals

- The landing "Make a code" card has real fields per type, and the fields build the
  same payloads the app builds.
- Paste works in the APK: native clipboard read, image or text.
- A scanned Wi-Fi code can join the network: Android's own join sheet when the
  permission is granted, and copy-password-plus-open-settings when it is not.
- A scanned contact opens Android's contact import screen instead of leaving a file
  in Downloads.
- Every existing action keeps working: email, phone, SMS, map, share, edit.

## Non-goals

- No new dependency, no build step for the web app, no network calls.
- No change to the extension's popup in this pass (its own redesign lands separately).
- No auto-join without a tap, and no reading the clipboard in the background.

## Approaches considered

**Wi-Fi after scan**

- *Copy password only* (today). Zero risk, but the user asked for a connection.
- *`WifiNetworkSpecifier` join sheet.* Looks right and is wrong: the connection is
  scoped to the app, so it is torn down when the request is released — and it would
  be released while the approval dialog itself is in front. Open the browser you
  wanted the Wi-Fi for and you are back on the old network. It also cannot express
  WEP at all.
- *`WifiNetworkSuggestion` + `Settings.ACTION_WIFI_ADD_NETWORKS`.* Chosen. Android
  shows its own "add this network" screen, the user approves, and the network is
  **saved** — it survives the app and auto-connects next time. No runtime permission:
  the Settings activity holds the privilege, not us.

**Clipboard in the APK**

- *Fix the web API call.* Impossible: the WebView has no prompt to grant it.
- *Native read through the existing bridge.* Chosen. It is the only path that can
  work, and `js/native.js` already exists for exactly this kind of gap.

**Landing fields**

- *Keep one box and pre-fill a template.* Cheap, and precisely what the user is
  complaining about.
- *Per-type fields that build the payload with `QR.build`.* Chosen — same source of
  truth as the app, so the two cannot drift.

## Design

### 1. Landing page: real fields

`index.html` replaces the single `#makeText` input with an empty
`<div id="makeFields">`. `landing.js` renders the fields for the selected chip from
a table that mirrors `js/app.js`:

| Type | Fields |
|------|--------|
| Text | textarea, "Text or link" |
| Wi-Fi | Network name · Password · Security (WPA/WPA2, WEP, None) · Hidden network |
| Contact | Full name · Phone · Email · Organisation |
| Email | To · Subject · Message |
| Phone | Phone number |
| Message | Phone number · Message |
| Location | Latitude · Longitude · Place name |

The payload comes from `QR.build(type, fields)` — the function the app already uses
and the tests already cover — so escaping (semicolons in a network name, colons in a
password) is handled once. The canvas, the PNG, the SVG and Copy all read that
payload, never the DOM.

The card keeps its current frame: square plate, one column on phones, two on wide
screens. Labels are 12px, uppercase-free, and each field is a plain bordered box on
`--surface-2`, the same as the app's `.field`.

An empty payload clears the plate and says what is missing, e.g. "A network name is
needed." for Wi-Fi. No code is drawn from a half-filled form.

The card still opens with a code, as it does now: Text starts filled with the site
address, and every chip fills realistic sample values (network `Studio`, password
`correct-horse`, security WPA) so the plate is alive the moment it is seen. Empty is
a state the user can reach, not the state it starts in.

### 2. APK: paste from the clipboard

`QrNativePlugin.readClipboard()`:

- Reads `ClipboardManager.getPrimaryClip()`, first item.
- If it carries a `content://` URI whose MIME is `image/*`, reads the bytes and
  returns `{ kind: 'image', base64, mime }`.
- Else if it carries text, returns `{ kind: 'text', text }`.
- Else `{ kind: 'empty' }`.
- Runs on the UI thread; Android 10+ only allows the focused app to read the clip,
  and the app is focused when the button is tapped.

`js/app.js` paste button:

1. If `Native.readClipboard` exists, use it. Image → decode as today. Text → only
   when it is a payload the app already understands (`http(s)://`, `WIFI:`,
   `BEGIN:VCARD`, `mailto:`, `tel:`, `SMSTO:`, `sms:`, `geo:`) show it as a result —
   with history and auto-open both off, so a stale link on the clipboard cannot open
   a browser by itself. Anything else is copied nowhere and the button says why.
2. Else try `navigator.clipboard.read()` as today.
3. If that throws, say "This browser blocked the clipboard. Press Ctrl+V, or
   long-press and choose Paste." instead of "blocked" with no way forward. The
   existing document `paste` listener already catches Ctrl+V, and it stays the only
   path that can carry an image on the web.

The Paste button is now shown whenever either path exists, not only when
`navigator.clipboard.read` exists.

### 3. After a scan: Wi-Fi

The result sheet for `kind: 'wifi'` becomes:

- Network name and password shown as two rows, with the password visible — the user
  just scanned it, and reading it is the point.
- **Connect** (primary, APK, API 29+): opens Android's add-network screen.
- **Copy password** (primary on the web, quiet in the APK).
- **Open Wi-Fi settings** (APK only, quiet): the path for API 24–28, for WEP, and
  for anything the add-network screen refuses.
- Security shown as a chip (`WPA/WPA2`, `WEP`, `Open`).

`QrNativePlugin.joinWifi(ssid, pass, sec, hidden)`:

- Builds a `WifiNetworkSuggestion`: `setSsid`, `setIsHiddenSsid`, and either
  `setWpa2Passphrase` (WPA/WPA2/WPA3-transition) or nothing for an open network.
  A passphrase outside 8–63 characters, or a WEP code, rejects with `unsupported`
  before anything is started — `setWpa2Passphrase` would otherwise throw.
- Starts `Settings.ACTION_WIFI_ADD_NETWORKS` with
  `Settings.EXTRA_WIFI_NETWORK_LIST`. Android shows "Network name / Password" and a
  Connect button; the network is then a normal saved network.
- Below API 29 the activity does not exist, so it rejects with `unsupported` and JS
  takes the settings path.

The plugin's `openWifiSettings()` starts `Settings.ACTION_WIFI_SETTINGS`. It is a
button, not an anchor — a system settings screen has no URL.

### 4. After a scan: contact

`QrNativePlugin.viewFile({ base64, name, mime })` writes the bytes to the cache
through the existing FileProvider, then fires `ACTION_VIEW` with
`text/x-vcard` and `FLAG_GRANT_READ_URI_PERMISSION`. Android shows the contact
import screen. If nothing handles it, the same file goes to the share chooser —
never to Downloads, which is the dead end being fixed.

The same method is general, so a calendar file would use it later without new Java.

## Constraints

- Palette and type stay as they are: `#f6f3ec`, `#17150f`, `#ff5a1f`.
- Every outbound action stays a real anchor; the native bridge only intercepts the
  click, it never builds a `window.open`. The one exception is a system settings
  screen, which has no URL and is therefore a button.
- Settings and scans stay on the device. The Wi-Fi password goes to Android's own
  network store, nowhere else, and only after the user approves it there.
- The APK must still build with `gradlew assembleRelease` and keep signing with
  `keystore.properties`.

## What is left to the builder

- Exact wording of the fallback toasts.
- Whether the Wi-Fi rows use a definition list or two labelled rows.
- Where the permission rationale appears if Android refuses a second time.

## Verification

- CDP scripts in the style of `.taste-skill/shots.mjs` (no new dependency), landing:
  pick Wi-Fi, fill name/password/security, then decode the canvas back with jsQR and
  assert the payload is exactly `WIFI:T:WPA;S:…;P:…;;`. Same for Contact, and for a
  semicolon inside the SSID.
- CDP, app: feed a `WIFI:` payload into the result sheet and assert the network name,
  password, Connect/Copy and Open settings controls exist; feed a vCard and assert
  Save contact is the primary action.
- Gradle: `assembleRelease` compiles; the manifest gains no new permission.
- Device: paste, add-network, contact import — only once the phone answers over USB;
  if it does not, say so rather than claiming it works.
