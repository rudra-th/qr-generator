# Scan actions, clipboard paste, landing fields — implementation plan

> Execute in order. Each task ends with a check that proves it.

**Spec:** `docs/superpowers/specs/2026-12-02-scan-actions-and-forms-design.md`

## Global constraints

- No new dependency. Verification uses the repo's CDP helper, not Playwright.
- `QR.build` is the only place payloads are built.
- Outbound links stay anchors; only system settings screens are buttons.
- The APK gains no new manifest permission.

---

### Task 1 — Landing: real fields per type

**Files:** `index.html`, `landing.css`, `landing.js`

- [ ] Replace `#makeText` with `<div id="makeFields">`, keep `#makeHint`.
- [ ] Add a `FIELDS` table in `landing.js` mirroring `js/app.js` (`text`, `wifi`,
      `contact`, `email`, `phone`, `sms`, `geo`), each with label, name, type,
      placeholder and a sample value.
- [ ] `renderFields(type)` builds inputs, keeps the previous draft per type, focuses
      nothing on a chip click.
- [ ] `payload()` reads the fields and calls `QR.build(type, fields)`; Text and
      Link fall back to `QR.build('text', {text})`.
- [ ] Draw, PNG, SVG and Copy all use `payload()`.
- [ ] Empty payload → clear the plate, hint names the missing field.
- [ ] Text starts filled with the site address; every chip fills its sample.
- [ ] Style the fields in `landing.css` with the existing tokens and the card's
      square surfaces; one column under 720px.

**Check:** CDP — click Wi-Fi, fill, decode the canvas, assert the exact payload.

### Task 2 — Paste that works in the APK

**Files:** `app/android/.../QrNativePlugin.java`, `js/native.js`, `js/app.js`

- [ ] `readClipboard()` returns `{kind:'image'|'text'|'empty', base64?, mime?, text?}`.
- [ ] `Native.readClipboard` exposed by `js/native.js`.
- [ ] Paste button: native first, then `navigator.clipboard.read()`, then a hint
      that names Ctrl+V / long-press instead of "blocked".
- [ ] Pasted text becomes a result only for `http(s)`, `WIFI:`, `BEGIN:VCARD`,
      `mailto:`, `tel:`, `SMSTO:`, `sms:`, `geo:` — with `showResult(text, false)`.
- [ ] Button visible whenever either path exists.

**Check:** `node --check`, plus a CDP run with a synthetic clipboard image.

### Task 3 — Wi-Fi: add the network

**Files:** `QrNativePlugin.java`, `js/native.js`, `js/app.js`, `style.css`

- [ ] `joinWifi(ssid, pass, sec, hidden)`: validate, build a `WifiNetworkSuggestion`,
      start `Settings.ACTION_WIFI_ADD_NETWORKS` (API 29+); reject `unsupported`
      otherwise, or for WEP / a passphrase outside 8–63.
- [ ] `openWifiSettings()` → `Settings.ACTION_WIFI_SETTINGS`.
- [ ] Result sheet shows network name, password and a security chip.
- [ ] Actions: Connect (APK, primary), Copy password (primary on web), Open Wi-Fi
      settings (APK), plus the existing Edit/Share.
- [ ] Connect rejection → copy the password, open settings, explain it.

**Check:** `assembleRelease` compiles; CDP asserts the sheet's controls.

### Task 4 — Contact: open the import screen

**Files:** `QrNativePlugin.java`, `js/native.js`, `js/app.js`

- [ ] `viewFile({base64,name,mime})` writes to the cache via FileProvider and fires
      `ACTION_VIEW`; on `ActivityNotFoundException`, fall back to the share chooser.
- [ ] `saveContact` uses it when present, download only on the web, and reports
      "Opening the contact import…".

**Check:** `assembleRelease`; CDP asserts Save contact is primary for a vCard.

### Task 5 — Ship

- [ ] `node --test` still 20/20.
- [ ] Bump `CACHE_VERSION` for `app.js`/`style.css` changes.
- [ ] Rebuild the APK, copy to `downloads/`, update the extension zip if touched.
- [ ] README: paste, Wi-Fi, contact.
- [ ] Commit, push, deploy.
