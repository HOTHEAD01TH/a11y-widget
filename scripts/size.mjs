import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const files = readdirSync(dist).filter((file) => file.endsWith('.js') && !file.endsWith('.map'));

const rows = files
  .map((file) => {
    const path = join(dist, file);
    return { file, size: statSync(path).size, gzip: gzipSync(readFileSync(path)).length };
  })
  .sort((a, b) => b.gzip - a.gzip);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;

console.log('Artifact                                 raw        gzip');
console.log('------------------------------------------------------------');
for (const row of rows) console.log(`${row.file.padEnd(40)} ${kb(row.size).padStart(9)}  ${kb(row.gzip).padStart(9)}`);

const shared = rows.filter((row) => /^index-.*\.js$/.test(row.file));
const entry = rows.find((row) => row.file === 'index.js');
const core = shared.length ? shared[0] : entry;
const iife = rows.find((row) => row.file === 'a11y-widget.iife.js');
const locales = rows.filter((row) => /^[a-z]{2}-.*\.js$/.test(row.file));
const voice = rows.find((row) => row.file.startsWith('voice-'));

if (core) console.log(`\nCore ESM (entry + shared chunk): ${kb(core.gzip)} gzipped`);
if (locales.length) {
  const sizes = locales.map((row) => row.gzip);
  console.log(`Locale chunks (${locales.length}): ${kb(Math.min(...sizes))}–${kb(Math.max(...sizes))} each`);
}
if (voice) console.log(`Lazy voice chunk: ${kb(voice.gzip)} gzipped`);
if (iife) console.log(`CDN IIFE (all locales + voice): ${kb(iife.gzip)} gzipped`);
