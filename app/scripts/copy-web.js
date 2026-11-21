/* Copies the static web app into app/www for Capacitor. The web folder stays
   the single source of truth; nothing is edited here. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const out = path.resolve(__dirname, '..', 'www');

const FILES = [
  'index.html',
  'style.css',
  'sw.js',
  'manifest.webmanifest',
  'jsqr.js',
  'zxing.min.js'
];
const DIRS = ['js', 'icons'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const file of FILES) {
  const from = path.join(root, file);
  if (!fs.existsSync(from)) throw new Error('missing: ' + file);
  fs.copyFileSync(from, path.join(out, file));
}

for (const dir of DIRS) {
  const from = path.join(root, dir);
  if (!fs.existsSync(from)) throw new Error('missing dir: ' + dir);
  fs.cpSync(from, path.join(out, dir), { recursive: true });
}

const files = fs.readdirSync(out, { recursive: true });
console.log('copied ' + files.length + ' entries into ' + out);
