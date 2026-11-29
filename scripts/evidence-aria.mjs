/**
 * Evidence generator: captures the accessibility tree each engine exposes for
 * the widget, plus an axe-core WCAG A/AA scan. This is the *input* a screen
 * reader consumes — it is not a substitute for listening to NVDA/VoiceOver.
 *
 * Usage: npm run evidence   (builds first, serves the demo, writes evidence/)
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = `${root}evidence`;
mkdirSync(`${outDir}/aria`, { recursive: true });

const PORT = 4399;
const server = spawn(process.execPath, [`${root}scripts/serve.mjs`, String(PORT)], {
  stdio: 'ignore',
  cwd: root,
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await sleep(800);

const engines = [
  ['chromium', chromium],
  ['firefox', firefox],
  ['webkit', webkit],
];
const today = new Date().toISOString().slice(0, 10);
const summary = [];

for (const [name, engine] of engines) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`http://localhost:${PORT}/demo/clean.html`);
  await page.waitForFunction(() => Boolean(window.a11yWidget));

  const triggerTree = await page.locator('[data-a11y-widget-host]').ariaSnapshot();
  await page.locator('.aw-trigger').click();
  await page.waitForTimeout(250);

  // Focus order: first focus must be the dialog heading.
  const firstFocus = await page.evaluate(() => {
    const host = document.querySelector('[data-a11y-widget-host]');
    const active = host?.shadowRoot?.activeElement;
    return active ? `${active.tagName.toLowerCase()}#${active.id}` : null;
  });

  const dialogTree = await page.locator('#a11y-widget-panel').ariaSnapshot();

  // State propagation: toggle a switch and capture the checked state.
  await page.getByRole('switch', { name: 'Bold text' }).click();
  await page.waitForTimeout(150);
  const toggledTree = await page.locator('#a11y-widget-panel').ariaSnapshot();
  await page.getByRole('switch', { name: 'Bold text' }).click();

  // Structure navigator lives on the Navigation tab.
  await page.locator('#aw-tab-navigation').click();
  await page.waitForTimeout(150);
  const structureTree = await page.locator('#aw-panel-navigation').ariaSnapshot();

  const header = `# ${name} accessibility-tree snapshot\n# url: http://localhost:${PORT}/demo/clean.html\n# generated: ${today}\n# command: npm run evidence\n# note: this is browser-exposed semantics, not screen-reader speech\n\n`;
  writeFileSync(`${outDir}/aria/${name}-trigger.yml`, header + triggerTree + '\n');
  writeFileSync(`${outDir}/aria/${name}-dialog.yml`, header + dialogTree + '\n');
  writeFileSync(`${outDir}/aria/${name}-toggled.yml`, header + toggledTree + '\n');
  writeFileSync(`${outDir}/aria/${name}-navigation.yml`, header + structureTree + '\n');

  let axeViolations = [];
  try {
    // Fresh page so the scan is reproducible and not affected by snapshots.
    await page.goto(`http://localhost:${PORT}/demo/clean.html`);
    await page.waitForFunction(() => Boolean(window.a11yWidget));
    await page.locator('.aw-trigger').click();
    await page.waitForTimeout(200);
    await page.addScriptTag({ content: axeSource });
    axeViolations = await page.evaluate(async () => {
      const outcome = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      });
      return outcome.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target.join(' ')),
      }));
    });
  } catch (error) {
    axeViolations = [{ error: String(error) }];
  }

  summary.push({ browser: name, date: today, firstFocus, axeViolations });
  await browser.close();
}

writeFileSync(
  `${outDir}/axe.json`,
  JSON.stringify({ date: today, url: `/demo/clean.html`, engines: summary }, null, 2) + '\n',
);

server.kill();
console.log(JSON.stringify(summary, null, 2));
console.log(`\nWrote ${outDir}/aria/*.yml and evidence/axe.json`);
