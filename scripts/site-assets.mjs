/**
 * Copies the built CDN bundle and the self-hosted fonts into the landing page folder.
 * Run after `npm run build`, then start the dev server before shooting or auditing.
 */
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('site/assets/fonts', { recursive: true });

copyFileSync('dist/a11y-widget.iife.js', 'site/assets/a11y-widget.js');

for (const file of [
  'atkinson-hyperlegible.woff2',
  'atkinson-hyperlegible-700-latin.woff2',
  'schibsted-grotesk-400-latin.woff2',
  'schibsted-grotesk-500-latin.woff2',
  'schibsted-grotesk-600-latin.woff2',
  'schibsted-grotesk-700-latin.woff2',
]) {
  copyFileSync(`assets/fonts/${file}`, `site/assets/fonts/${file}`);
}

console.log('site/assets: bundle and fonts copied');
