/* Copies the static web app into app/www for Capacitor. The web folder stays
   the single source of truth; nothing is edited here.

   The site root is now a landing page. The APK ships the app only, so app.html
   is copied in as index.html and the service worker and manifest are adjusted
   for that one fact. Everything else is byte for byte. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const out = path.resolve(__dirname, '..', 'www');

const FILES = [
  ['app.html', 'index.html'],
  ['style.css', 'style.css'],
  ['sw.js', 'sw.js'],
  ['manifest.webmanifest', 'manifest.webmanifest'],
  ['jsqr.js', 'jsqr.js'],
  ['zxing.min.js', 'zxing.min.js']
];
const DIRS = ['js', 'icons'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const [from, to] of FILES) {
  const src = path.join(root, from);
  if (!fs.existsSync(src)) throw new Error('missing: ' + from);
  fs.copyFileSync(src, path.join(out, to));
}

for (const dir of DIRS) {
  const src = path.join(root, dir);
  if (!fs.existsSync(src)) throw new Error('missing dir: ' + dir);
  fs.cpSync(src, path.join(out, dir), { recursive: true });
}

/* The landing files do not exist in the APK. Drop their precache block so an
   install can never fail on a file that was never copied. */
const swPath = path.join(out, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8')
  .replace(/[ \t]*\/\* landing:start[^\n]*\n[\s\S]*?[ \t]*\/\* landing:end[^\n]*\n/, '');
if (sw.indexOf('landing:start') !== -1) throw new Error('landing block not stripped from sw.js');
fs.writeFileSync(swPath, sw);

/* The installed app opens the app, not the landing page. */
const manifestPath = path.join(out, 'manifest.webmanifest');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.start_url = './index.html';
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

const files = fs.readdirSync(out, { recursive: true });
console.log('copied ' + files.length + ' entries into ' + out);
