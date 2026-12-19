# Publishing QR / Offline

Everything needed to put the app in front of people, store by store. The order
below is deliberate: the free, fast, developer-signed routes first, the paid
ones once the listing copy has been tested somewhere real.

Current release: `v1.2.0`, versionCode `3`, versionName `1.2`.
APK: <https://qrcodeit.surge.sh/downloads/qr-offline-1.2.apk>
Extension zip: <https://qrcodeit.surge.sh/downloads/qr-offline-extension-1.1.zip>
Privacy policy: <https://qrcodeit.surge.sh/privacy.html>

Listing copy lives in [`store-listing.md`](store-listing.md). Fastlane metadata
for the FOSS Android stores is in [`../fastlane/metadata/android/en-US/`](../fastlane/metadata/android/en-US/).

## Where this stands

- **Orion Store is done.** `qr-offline` entered the catalogue on 2026-12-04.
  The listing resolves the APK from this repo's releases, so the badge in
  `README.md` and on the landing page needs no maintenance between releases:
  <https://rookieenough.github.io/Orion-Data/app/?id=qr-offline>
- No other store accounts exist yet. The account table below is the first task.
- [`store/orion-issue.md`](store/orion-issue.md) is the submission that was
  posted, kept as the record of what was approved.
- The APK's Wi-Fi, contact and paste flows are implemented and compiled, but
  have **not** been verified on a physical phone. No listing here claims they
  have.

---

## Before any store

### Decisions you need to make

| Thing | Why | Status |
|---|---|---|
| A public contact email | Google Play, Chrome Web Store and Edge all require one that is not an issue tracker | **needed** |
| Which stores you actually have accounts for | Avoids producing assets for a store you cannot publish to | **needed** |
| Whether to use a personal or organisation Play account | Personal accounts need 12 testers for 14 days; organisation accounts need identity documents | **needed** |
| A feature graphic (1024 × 500) | Play, Samsung, Amazon | to make |
| Chrome screenshots (1280 × 800) and a 440 × 280 tile | Chrome Web Store | to make |

### Accounts to create

Nothing here exists yet. Create them in this order; the first three cost nothing
and unblock the first four listings.

| Account | Needed for | Cost | What you need |
|---|---|---|---|
| [Codeberg](https://codeberg.org/user/sign_up) | IzzyOnDroid issue | free | email, username |
| [Microsoft Partner Center](https://partner.microsoft.com/dashboard/microsoftedge) | Edge Add-ons | free | Microsoft account, developer profile |
| [Google account + Chrome Web Store](https://chrome.google.com/webstore/devconsole) | Chrome extension | one-time fee, ~US$5 | Google account with 2-step verification, developer email |
| [Google Play Console](https://play.google.com/console) | Google Play | US$25 one-time | Google account, 18+, ID verification |
| [Samsung Seller](https://seller.samsungapps.com) | Galaxy Store | free | Samsung account, seller profile |
| [Amazon Developer](https://developer.amazon.com/apps-and-games) | Amazon Appstore | free | Amazon account |
| [GitLab](https://gitlab.com/users/sign_up) | F-Droid merge request | free | email |
| [Mozilla Add-ons](https://addons.mozilla.org/developers/) | Firefox AMO | free | Mozilla account |

Orion needs no account: an issue on GitHub is enough.

### Listing assets still missing

The stores that need them will not accept a listing without these. They can be
made once, from the current UI, and reused everywhere:

1. **Feature graphic, 1024 × 500** — paper ground, the wordmark, the line
   "Scan and make QR codes offline", one real code. No device mockups.
2. **Chrome screenshots, 1280 × 800** — the popup on Create (This page) and on
   Scan with highlights, on a neutral page.
3. **Chrome small promo tile, 440 × 280** — the wordmark and the tagline.

Keep the palette (`#f6f3ec`, `#17150f`, `#ff5a1f`) and the square corners; the
store graphics are the only place the product is seen before install.

### Release hygiene, every time

1. Bump `versionCode` in `app/android/app/build.gradle` (currently `3`).
2. Bump `versionName` to match the tag (`1.2`).
3. Bump `CACHE_VERSION` in `sw.js` if any precached file changed (currently `v22`).
4. Build, sign, and keep the same keystore forever. Losing it means the app can
   never be updated on any store.
5. Tag `vX.Y.Z`, publish the release with the APK and the extension zip.
6. Copy the changelog into `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt`.
7. Update the download links in `README.md`, `index.html`, `app.html` and this
   document.
8. Deploy, then re-check the live APK and zip return `200`.

Back up `app/android/keystore.properties` and the `.jks` file somewhere that is
not this repo. They are gitignored on purpose.

### What to check on every listing after it goes live

- The APK installs on a clean device and reports version `1.2` (code `3`).
- Make a Wi-Fi code, scan it, and add the network.
- Make a vCard, scan it, and reach the contact importer.
- The privacy policy URL loads without a login.
- The screenshots show the current UI (the extension was redesigned in 1.1).
- No store form claims data collection; the app has none.

---

## 1. IzzyOnDroid — do this first

**Cost:** free. **Account:** Codeberg account. **Effort:** one issue.
**Review:** days, volunteer-run.

IzzyOnDroid is a FOSS Android repo that accepts developer-signed APKs attached
to a tagged release. It is the fastest real store for this app because it does
not build from source.

1. Check the APK is under 30 MB (**3.5 MB** — fine) and attached to the latest
   release.
2. Confirm Fastlane metadata exists (it does now):
   `title.txt`, `short_description.txt` (≤ 80 chars), `full_description.txt`,
   `images/icon.png`, `images/phoneScreenshots/1..4.png`, and
   `changelogs/3.txt`.
3. Open a new issue at <https://codeberg.org/IzzyOnDroid/repodata/issues>
   titled `New app: QR / Offline (com.rudra.qroffline)` and include:
   - repo URL, licence (MIT), package name;
   - the release URL;
   - a line saying the APK is signed by the developer;
   - the privacy policy URL;
   - why it belongs in a FOSS repo (offline, no trackers, no ads).
4. Answer their scanner findings. Their tooling will flag permissions; the
   `INTERNET` permission needs the one-line explanation from
   `store-listing.md` (Capacitor serves the bundle to its own WebView).
5. When accepted, add their badge to `README.md` and a "Get it" link on the
   landing page.

Their inclusion policy: <https://izzyondroid.org/docs/General/App_Inclusion_Policy/>

---

## 2. Orion Store — listed

**Cost:** free. **Account:** none for you; Orion reviews the submission.
**Effort:** one issue or one pull request. **Review:** manual, by one person.
**Status:** approved 2026-12-04, in the catalogue as `qr-offline`.

The badge in `README.md` and the two buttons on the landing page use the store's
own hand-off page, which tries `orionstore://app/qr-offline` and falls back to a
download link when the store is not installed:

<https://rookieenough.github.io/Orion-Data/app/?id=qr-offline>

Both badges are drawn in the app's palette: [`icons/orion-badge.png`](../icons/orion-badge.png)
and [`icons/apk-badge.png`](../icons/apk-badge.png), 3.5:1, cream on ink. Do not
hot-link Orion's own purple artwork; it clashes with the orange call to action.

Orion is a FOSS Android/TV/Windows store whose catalogue is
[`RookieEnough/Orion-Data`](https://github.com/RookieEnough/Orion-Data). Apps
are added through `apps.json`, not an upload portal. The entry is ready at
[`store/orion-entry.json`](store/orion-entry.json).

### The easy route

Install Orion Store, open it, use **Submit app**, and paste
`https://github.com/rudra-th/qr-generator`. That is the route the FAQ
recommends.

### The reliable route (no phone needed)

The title and body are ready to paste in
[`store/orion-issue.md`](store/orion-issue.md): open
<https://github.com/RookieEnough/Orion-Data/issues/new>, paste, send.

If Orion asks for a pull request instead: fork Orion-Data, add the object from
[`store/orion-entry.json`](store/orion-entry.json) to the end of the `apps`
array in `apps.json`, and open a PR that says it is a new app entry and links the
release. The maintainer asks for an issue first on significant changes; an app
entry is small, but an issue is still the safer start.

### Why this entry works

- `"downloadUrl": "#"` tells Orion to use the release tier.
- `githubRepo` plus `releaseKeyword: "qr-offline"` makes Orion pick
  `qr-offline-1.2.apk` from the latest GitHub release, so future tags update
  automatically.
- The sheet's screenshots are the four `fastlane/metadata/android/en-US/images/phoneScreenshots/1–4.png`
  files on `main` (currently the dark set). Replacing those files updates the
  listing without a new issue.
- No screenshots are required for the grid, but the sheet looks empty without
  them.

Orion's FAQ says updates flow from the linked repo, so a new GitHub release is
the update mechanism. No separate upload.

---

## 3. Edge Add-ons — the cheapest browser listing

**Cost:** free. **Account:** Microsoft account + Partner Center.
**Effort:** upload the existing zip. **Review:** 1–7 days.

1. Go to <https://partner.microsoft.com/dashboard/microsoftedge>.
2. Register as a developer (free), complete the profile.
3. **New extension** → upload `qr-offline-extension-1.1.zip` unchanged.
4. Listing: name, short description, full description from
   `store-listing.md`; category **Productivity**; language English; privacy URL.
5. Upload screenshots (1280 × 800 or 640 × 400) and the small promo tile.
6. Properties: no remote code, no data collection, no ads.
7. Submit. When live, the listing URL can go in `README.md`.

The zip is Chromium MV3, which Edge accepts as-is. Edge review is usually
lighter than Chrome's, which makes it a good dry run for the listing text.

---

## 4. Chrome Web Store

**Cost:** one-time registration fee (US$5 at the time of writing; confirm at
signup). **Account:** Google account with 2-step verification.
**Effort:** upload the zip, fill the privacy tab carefully.
**Review:** 1–3 business days; longer if host permissions need a second look.

1. Register at <https://chrome.google.com/webstore/devconsole> and pay the fee.
2. **New item** → upload `qr-offline-extension-1.1.zip`.
3. Store listing:
   - Name: `QR / Offline` (or `QR / Offline — scan and make codes`, ≤ 45 chars)
   - Summary (≤ 132 chars) from `store-listing.md`
   - Description from `store-listing.md`
   - Category: **Productivity**
   - Language: English
   - Screenshots: 1280 × 800 or 640 × 400 (at least one; three is better)
   - Small promo tile: 440 × 280
   - Privacy policy: `https://qrcodeit.surge.sh/privacy.html`
4. **Privacy practices** — this is where extensions get rejected. Answer:
   - **Single purpose:** "Create a QR code for the current page, and find and
     decode the QR codes already on it."
   - **`activeTab`:** read the current tab only after the user opens the popup.
   - **`scripting`:** draw the highlight layer and collect images/links in that
     tab.
   - **`storage`:** save settings and highlight duration.
   - **`contextMenus`:** add the right-click entry.
   - **`clipboardRead` / `clipboardWrite`:** only for the Paste and Copy buttons.
   - **Optional host permission `*://*/*`:** keep highlights visible after the
     popup closes and while scrolling; requested once, optional, revocable.
   - **Remote code:** No. All code is packaged.
   - **Data usage:** collects nothing; does not sell; does not use for
     creditworthiness; does not use for unrelated purposes.
5. Submit. Broad optional host permissions are the most likely reason for a
   delay; the justification above is the honest one — do not narrow it to
   `activeTab` only, because the persistent highlights genuinely need it.

After approval, the item ID goes in `README.md` and the landing page's
"extension" link can point at the store listing instead of the zip.

---

## 5. Google Play

**Cost:** US$25 one-time. **Account:** Google account, 18+, identity
verification. **Effort:** highest of any store. **Review:** days, plus a
mandatory 14-day closed test for new personal accounts.

### Build the bundle

Play wants an `.aab`, not an `.apk`:

```bash
cd app
npm install
npm run sync
cd android
gradlew.bat bundleRelease
# app/android/app/build/outputs/bundle/release/app-release.aab
```

`targetSdk` is already `36`, which satisfies the current target-API
requirement. Keep the upload keystore; Play App Signing re-signs the app, but
you still need the upload key for every future release.

### Create the listing

1. <https://play.google.com/console> → **Create app**.
2. Name `QR / Offline`, language English, app, free.
3. **Store listing:** short description, full description, app icon 512 × 512,
   feature graphic 1024 × 500, at least 2 phone screenshots.
4. **App content** — answer every section:
   - Privacy policy: `https://qrcodeit.surge.sh/privacy.html`
   - Ads: **No**
   - App access: all functionality is available without login
   - Content rating: complete the questionnaire (utility; no user content)
   - Target audience: 13+; not designed for children
   - News app: no
   - Data safety: **no data collected, no data shared**; camera is used
     on-device and frames are not retained
   - Government app: no
   - Financial features: no
   - Health: no
5. **Countries/regions:** all, or start with a few.
6. **Testing:** internal testing first, then a closed test with **12 testers
   opted in continuously for 14 days**, then apply for production. This applies
   to personal accounts created after 13 November 2023 and cannot be skipped.
7. Roll out to production. Start with a staged rollout if you want a smaller
   blast radius; a utility with no backend has little to go wrong.

### Play-specific risks

- **The 14-day test is the real gate**, not the fee. Recruit the 12 testers
  before starting the clock.
- **Developer verification for sideloaded apps** is being phased in for
  certified Android devices from late 2026. If the package name and signing key
  are not registered, sideloading the website APK may gain friction in some
  regions. Publishing on Play registers the app; check the current regional
  status before relying on the website APK alone.
- Play rejects "webview wrappers" that add no value. This app is a wrapper only
  in the technical sense: it has native Wi-Fi add-network, contact import,
  clipboard and file/sharing bridges, and works offline. Say that in the review
  notes if asked.

---

## 6. Samsung Galaxy Store

**Cost:** free. **Account:** Samsung account + seller profile.
**Effort:** APK upload plus listing. **Review:** 1–3 days.

1. <https://seller.samsungapps.com> → register as a seller.
2. **Add app** → Android → upload `qr-offline-1.2.apk`.
3. Fill the listing: name, description, category (Tools), screenshots, icon.
4. Set price free, countries, and submit.
5. Samsung may ask for a binary verification or a content rating; the app has
   no ads, no purchases and no user-generated content, so the answers are short.

No repackaging is needed; Samsung accepts a signed universal APK.

---

## 7. Amazon Appstore

**Cost:** free developer account. **Account:** Amazon developer account.
**Effort:** APK upload plus a Fire TV/tablet questionnaire.

1. <https://developer.amazon.com/apps-and-games> → create account.
2. **Add new app** → Android → upload the APK.
3. Listing: title, description, icon, screenshots, category (Utility).
4. Content rating questionnaire; declare no ads and no purchases.
5. Devices: phones and Fire tablets. Skip Fire TV unless you test the remote
   and landscape layout.
6. Submit.

Amazon's audience is small for a utility, so treat this as optional reach, not a
priority.

---

## 8. F-Droid — after the FOSS listings are live

**Cost:** free. **Account:** GitLab. **Effort:** real work: a build recipe.
**Review:** weeks to months; build and reproducibility checks.

F-Droid builds from source on its own infrastructure, so a prebuilt APK is not
enough. The app is a good fit (MIT, no tracking, no ads, no proprietary
dependencies), but the build has two wrinkles:

1. The web assets must be copied into `app/www` before Gradle runs
   (`node app/scripts/copy-web.js`). F-Droid's buildserver has Node, but the
   recipe has to call it explicitly.
2. `app/www` is gitignored, so the build must generate it from tracked files.

The metadata file goes in `fdroiddata`, roughly:

```yaml
Categories:
  - Security
License: MIT
AuthorName: Rudra
SourceCode: https://github.com/rudra-th/qr-generator
IssueTracker: https://github.com/rudra-th/qr-generator/issues
RepoType: git
Repo: https://github.com/rudra-th/qr-generator

Builds:
  - versionName: "1.2"
    versionCode: 3
    commit: v1.2.0
    subdir: app/android
    gradle:
      - assembleRelease
    prebuild:
      - cd ../..
      - npm --prefix app ci
      - node app/scripts/copy-web.js
      - cd app/android

AutoUpdateMode: Version
UpdateCheckMode: Tags
CurrentVersion: 1.2
CurrentVersionCode: 3
```

Verify the recipe on a clean checkout before opening the MR. Open it at
<https://gitlab.com/fdroid/fdroiddata/-/merge_requests> and expect questions
about the vendored `jsqr.js` and `zxing.min.js` (name the upstream projects and
their Apache-2.0 licences in the MR description).

Until that lands, IzzyOnDroid covers the same audience with far less work.

---

## 9. Firefox Add-ons (AMO) — needs a port

**Cost:** free. **Account:** Mozilla account. **Effort:** a real port, not a
re-upload.

The current build is Chrome MV3 with `background.service_worker`. Firefox's MV3
support uses an event page (`background.scripts`), and a few APIs differ. To
ship on AMO:

1. Add `browser_specific_settings.gecko.id` (for example
   `qr-offline@rudra-th.github.io`) and `strict_min_version`.
2. Replace the service worker entry with `background.scripts` and test that
   `action.openPopup`, `scripting`, and `optional_host_permissions` behave.
3. Keep `chrome.*` if it works (Firefox aliases it), but switch to `browser.*`
   promises where it does not.
4. Zip and submit at <https://addons.mozilla.org/developers/>. AMO requires
   source code for minified or generated code; this extension is not minified,
   so the plain zip is enough.

Do this only if Firefox users ask for it. Edge and Chrome cover most of the
extension audience.

---

## 10. Opera Add-ons — optional

**Cost:** free. **Account:** Opera account. **Effort:** re-upload the Chromium
zip. **Review:** days.

<https://addons.opera.com/developer/> accepts Chrome MV3 extensions. Low
volume, no extra assets beyond the listing text, so it is a cheap extra once the
Chrome listing is approved.

---

## Order of attack

| # | Store | Cost | Work | Why now |
|---|---|---|---|---|
| 1 | IzzyOnDroid | free | one issue | Fastest real Android listing; tests the APK and metadata |
| 2 | ~~Orion Store~~ | free | one issue | **listed 2026-12-04** |
| 3 | Edge Add-ons | free | upload zip | Free dry run for the Chrome listing |
| 4 | Chrome Web Store | ~$5 | upload + privacy form | The main extension audience |
| 5 | Google Play | $25 | AAB + 12 testers × 14 days | Largest Android audience, slowest gate |
| 6 | Samsung | free | APK + listing | Cheap reach after Play copy exists |
| 7 | Amazon | free | APK + listing | Optional |
| 8 | F-Droid | free | build recipe | After the FOSS listings prove demand |
| 9 | Firefox AMO | free | code port | Only if users ask |
| 10 | Opera | free | upload | Optional |

Do 1–4 before touching Play: they need no fee, no testers and no AAB, and they
will surface any problem with the listing copy, the icon and the privacy page
while the cost of fixing it is zero.

---

## Things that will bite

- **One keystore, forever.** Every Android store must see the same signing key
  for updates. Back it up now.
- **`versionCode` only goes up.** All stores reject a re-used code, even for a
  metadata-only fix.
- **The 12-tester Play rule is time-based**, not action-based. Start it as soon
  as the AAB is ready.
- **Chrome's broad host permission** is the one place where the extension's
  design (persistent highlights) makes review harder. The justification is
  honest; do not overstate what the permission is for.
- **F-Droid will question vendored code.** Have the upstream names, versions and
  licences ready.
- **"QR Code" is a DENSO WAVE trademark.** Using "QR" descriptively is normal;
  do not suggest affiliation or use their logo.
- **Do not claim on-device verification** of the APK's Wi-Fi, contact or paste
  flows in any listing until it has been run on a phone. The code is written and
  compiled, but the device check is still outstanding.
