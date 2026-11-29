/**
 * Captures the panel screenshots used by the landing page.
 * Usage: node scripts/site-shots.mjs  (expects the dev server on :4321)
 */
import { chromium } from '@playwright/test';

const base = 'http://localhost:4321/site/';
const browser = await chromium.launch();

async function openPanel(page) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => Boolean(window.a11yWidget));
  await page.evaluate(() => window.a11yWidget.open());
  const panel = page.locator('.aw-panel');
  await panel.waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  return panel;
}

const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
const panel = await openPanel(desktop);
await panel.evaluate((el) => { el.style.height = '666px'; });
await panel.screenshot({ path: 'site/assets/panel-vision@2x.png' });

await desktop.getByRole('tab', { name: 'Colour' }).click();
await desktop.waitForTimeout(200);
await panel.screenshot({ path: 'site/assets/panel-colour@2x.png' });

await desktop.getByRole('tab', { name: 'Profiles' }).click();
await desktop.waitForTimeout(200);
await panel.evaluate((el) => {
  el.style.maxHeight = 'none';
  el.style.height = '760px';
});
await panel.screenshot({ path: 'site/assets/panel-profiles@2x.png' });
const heroBox = await panel.boundingBox();
await desktop.screenshot({
  path: 'site/assets/panel-hero@2x.png',
  clip: { x: heroBox.x, y: heroBox.y, width: 390, height: 484 },
});
await panel.evaluate((el) => {
  el.style.maxHeight = '';
  el.style.height = '666px';
});

await desktop.getByRole('tab', { name: 'Navigation' }).click();
await desktop.waitForTimeout(400);
await panel.screenshot({ path: 'site/assets/panel-navigation@2x.png' });

const mobile = await browser.newPage({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2 });
await openPanel(mobile);
await mobile.screenshot({ path: 'site/assets/panel-mobile@2x.png' });

await browser.close();
console.log('panel screenshots written to site/assets/');
