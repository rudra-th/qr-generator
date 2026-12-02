import { readFileSync } from 'node:fs';

const js = readFileSync('popup.js', 'utf8');
const html = readFileSync('popup.html', 'utf8');

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const used = new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]));

const missing = [...used].filter((u) => !ids.has(u));
const unused = [...ids].filter((i) => !used.has(i));

console.log('used', used.size, 'ids', ids.size);
console.log('MISSING:', missing.join(', ') || 'none');
console.log('unreferenced:', unused.join(', ') || 'none');
