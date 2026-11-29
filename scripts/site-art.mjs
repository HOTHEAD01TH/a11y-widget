/**
 * Renders the social card and the touch icon for the landing page.
 * Usage: node scripts/site-art.mjs  (expects the dev server on :4321)
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const base = 'http://localhost:4321/site/';
const withBase = (path) =>
  readFileSync(resolve(path), 'utf8').replace('<head>', `<head><base href="${base}">`);

const browser = await chromium.launch();

const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await og.setContent(withBase('scripts/og-card.html'), { waitUntil: 'networkidle' });
await og.evaluate(() => document.fonts.ready);
await og.waitForTimeout(250);
await og.screenshot({ path: 'site/assets/og.png' });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 });
await icon.setContent(withBase('scripts/icon-card.html'), { waitUntil: 'networkidle' });
await icon.waitForTimeout(200);
await icon.screenshot({ path: 'site/assets/apple-touch-icon.png' });

await browser.close();
console.log('wrote site/assets/og.png and site/assets/apple-touch-icon.png');
