/* ==========================================================================
   Copies the shared, already-tested pieces out of the web app.

   The encoder and the two decoders are the same files the site ships, so the
   extension can never drift from them. Run `node sync.mjs` after changing any
   of them in the parent folder; the copies are committed so the folder can be
   loaded unpacked without running anything.
   ========================================================================== */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, '..');

const FILES = [
  ['js/qr.js', 'lib/qr.js'],
  ['jsqr.js', 'lib/jsqr.js'],
  ['zxing.min.js', 'lib/zxing.min.js']
];

await mkdir(join(here, 'lib'), { recursive: true });

const lines = [
  '# Vendored files',
  '',
  'These are copied from the web app by `node sync.mjs` in the extension root.',
  'Do not edit them here — edit the source and run the sync.',
  ''
];

for (const [from, to] of FILES) {
  const source = join(app, from);
  const target = join(here, to);
  const bytes = await readFile(source);
  await writeFile(target, bytes);
  lines.push(`- \`${to}\` ← \`../${from}\` — ${bytes.length} bytes, sha256 ${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}`);
}

await writeFile(join(here, 'lib/SOURCES.md'), lines.join('\n') + '\n');
console.log('synced', FILES.length, 'files');
