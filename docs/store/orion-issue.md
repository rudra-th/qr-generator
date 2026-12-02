# Orion submission — copy and paste

Open <https://github.com/RookieEnough/Orion-Data/issues/new> and paste the two
blocks below. No fork, no clone, no phone needed.

The catalogue entry itself is also a file:
[`orion-entry.json`](orion-entry.json). If Orion asks for a pull request
instead, add that object to the end of the `apps` array in
[`apps.json`](https://github.com/RookieEnough/Orion-Data/blob/main/apps.json).

---

## Title

```text
New app: QR / Offline (com.rudra.qroffline)
```

## Body

```text
App: QR / Offline
Package: com.rudra.qroffline
Repo: https://github.com/rudra-th/qr-generator
Licence: MIT
Category: Utility
Platform: Android
Latest release: https://github.com/rudra-th/qr-generator/releases/tag/v1.1.0
APK asset: qr-offline-1.1.apk
Icon: https://raw.githubusercontent.com/rudra-th/qr-generator/main/icons/icon-512.png
Privacy: https://qrcodeit.surge.sh/privacy.html

Offline QR scanner and generator. No account, no analytics, no ads, no network
requests at runtime. Scans QR plus common 1D barcodes; makes links, Wi-Fi,
vCard, email, phone, SMS and geo codes. Wi-Fi results can be added through
Android's own add-network screen and contacts open the importer.

Catalogue entry:

{
  "id": "qr-offline",
  "name": "QR / Offline",
  "description": "An offline QR scanner and generator. Read QR codes and common 1D barcodes, or make codes for links, Wi-Fi, contacts, email, phone, SMS and locations. Wi-Fi results can be added through Android's own add-network screen; contacts open the contact importer. No account, no analytics, no upload — it works with Wi-Fi off.",
  "icon": "https://raw.githubusercontent.com/rudra-th/qr-generator/main/icons/icon-512.png",
  "version": "Latest",
  "latestVersion": "Latest",
  "downloadUrl": "#",
  "repoUrl": "https://github.com/rudra-th/qr-generator",
  "githubRepo": "rudra-th/qr-generator",
  "releaseKeyword": "qr-offline",
  "packageName": "com.rudra.qroffline",
  "category": "Utility",
  "platform": "Android",
  "size": "Varies",
  "author": "Rudra",
  "screenshots": [
    "https://raw.githubusercontent.com/rudra-th/qr-generator/main/docs/screenshots/app-phone.png",
    "https://raw.githubusercontent.com/rudra-th/qr-generator/main/docs/screenshots/app.png",
    "https://raw.githubusercontent.com/rudra-th/qr-generator/main/docs/screenshots/landing-phone.png"
  ]
}
```

---

## Before you send it

- All four URLs in the body resolve (icon, three screenshots).
- The `v1.1.0` release still has `qr-offline-1.1.apk` attached.
- The privacy page is live at `https://qrcodeit.surge.sh/privacy.html`.
- Nothing in the body claims the APK's Wi-Fi/contact/paste flows were verified
  on a device — they were not.

If Orion asks "why is this app here?", the short answer is: it is MIT, has no
tracker, no ads, no account, and no network requests at runtime. That is the
audience the store exists for.
