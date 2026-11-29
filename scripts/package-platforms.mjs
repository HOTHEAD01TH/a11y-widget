/**
 * Copies the built bundle into each platform package, refreshes the public
 * downloads, and creates portable zip files with forward-slash paths.
 *
 * Usage: npm run build && node scripts/package-platforms.mjs
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const bundle = 'dist/a11y-widget.iife.js';
const font = 'dist/fonts/atkinson-hyperlegible.woff2';
const wp = 'packaging/wordpress/a11y-widget/assets';
const shopify = 'packaging/shopify/extensions/a11y-widget/assets';
const downloads = 'site/downloads';

for (const dir of [wp, `${wp}/fonts`, shopify, downloads]) {
  mkdirSync(dir, { recursive: true });
}

copyFileSync(bundle, `${wp}/a11y-widget.iife.js`);
copyFileSync(font, `${wp}/fonts/atkinson-hyperlegible.woff2`);
copyFileSync(bundle, `${shopify}/a11y-widget.iife.js`);
copyFileSync(font, `${shopify}/atkinson-hyperlegible.woff2`);
copyFileSync(bundle, `${downloads}/a11y-widget.iife.js`);
copyFileSync('packaging/shopify/a11y-widget.liquid', `${downloads}/a11y-widget.liquid`);

const sri = `sha384-${createHash('sha384').update(readFileSync(bundle)).digest('base64')}`;
writeFileSync(`${downloads}/sri.txt`, `${sri}\n`, 'utf8');
writeFileSync('packaging/sri.txt', `${sri}\n`, 'utf8');

function archive(source, destination, prefix) {
  const run = spawnSync('python', ['scripts/zip-dir.py', source, destination, prefix], { stdio: 'inherit' });
  if (run.status !== 0) throw new Error(`zip failed for ${destination}`);
}

archive('packaging/wordpress/a11y-widget', `${downloads}/a11y-widget-wordpress.zip`, 'a11y-widget');
archive('packaging/shopify/extensions', `${downloads}/a11y-widget-shopify.zip`, 'extensions');

console.log(`platform packages written to ${downloads}/`);
console.log(`SRI: ${sri}`);
