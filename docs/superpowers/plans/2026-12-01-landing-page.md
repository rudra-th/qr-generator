# Landing page — implementation plan

1. `git mv index.html app.html`; leave the app untouched inside.
2. Write `index.html` (landing), `landing.css`, `landing.js`.
3. Move the app: `manifest.webmanifest` `start_url` → `./app.html`.
4. Service worker: `CACHE_VERSION` → `v17`, add landing files between `landing:start` /
   `landing:end` markers, `cachedShell(request)` prefers the requested page.
5. `app/scripts/copy-web.js`: `app.html` → `www/index.html`, rewrite the copied manifest,
   strip the landing block from the copied `sw.js`.
6. Generate the default hero code as inline SVG (done) and inject it.
7. Gate: `lint.mjs`, `inspect.mjs` at 1440/768/390, `scenes.mjs`; read every sheet; fix the
   top three findings, at most three rounds.
8. Verify: decode the hero code from a screenshot, reduced-motion path, no-script path,
   offline load, file:// load.
9. Deploy with `surge . qrcodeit.surge.sh`; commit and push.

## Acceptance

- 0 FAIL from `inspect.mjs` at all three widths.
- 0 FAIL from `lint.mjs`.
- Both scenes run live at 1440 and photograph cleanly.
- The hero code decodes from a screenshot with jsQR.
- `app.html` still boots, scans and creates; the APK build copies cleanly.
- No request leaves the origin after the first load.
