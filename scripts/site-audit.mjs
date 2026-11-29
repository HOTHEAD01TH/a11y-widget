/**
 * Audits every marketing page in light and dark themes at 320, 768 and 1440px:
 * axe-core WCAG 2.2 A/AA + best practice, horizontal overflow, console errors,
 * font loading and the 44px control target rule.
 *
 * Usage: node scripts/site-audit.mjs  (expects the dev server on :4321)
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const origin = 'http://localhost:4321/site/';
const pages = ['', 'install/', 'compatibility/', 'conformance/', 'changelog/'];
const widths = [320, 768, 1440];
const themes = ['light', 'dark'];

const browser = await chromium.launch();
let failed = false;

for (const path of pages) {
  for (const theme of themes) {
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.addInitScript((next) => {
        localStorage.setItem('a11y-site-theme', next);
      }, theme);
      await page.goto(origin + path, { waitUntil: 'networkidle' });
      await page.addScriptTag({ content: axeSource });

      const result = await page.evaluate(async () => {
        const audit = await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
          },
        });
        const visible = (el) => {
          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
        };
        const controls = Array.from(
          document.querySelectorAll(
            '.btn, .tab, .switch, .theme-toggle, .nav-toggle, .demo-reset, .copy, .profile-pick, .site-nav a, .foot-col a, .evidence-links a, .side-nav a, .text-link',
          ),
        );
        const small = controls
          .filter(visible)
          .map((el) => {
            const rect = el.getBoundingClientRect();
            return { label: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40), w: Math.round(rect.width), h: Math.round(rect.height) };
          })
          .filter((item) => item.w < 44 || item.h < 44);
        const host = document.querySelector('[data-a11y-widget-host]');
        const trigger = host?.shadowRoot?.querySelector('.aw-trigger');
        const triggerRect = trigger?.getBoundingClientRect();
        const panel = host?.shadowRoot?.querySelector('#a11y-widget-panel');
        const panelHidden = panel ? panel.hidden || getComputedStyle(panel).display === 'none' : true;
        return {
          violations: audit.violations.map((violation) => ({
            id: violation.id,
            impact: violation.impact,
            nodes: violation.nodes.map((node) => node.target.join(' ')).slice(0, 4),
          })),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          fonts: {
            serif: document.fonts.check('600 40px "Schibsted Grotesk"'),
            sans: document.fonts.check('16px "Schibsted Grotesk"'),
          },
          small,
          trigger: triggerRect ? { visible: triggerRect.width > 0, bottom: Math.round(innerHeight - triggerRect.bottom), right: Math.round(innerWidth - triggerRect.right) } : null,
          panelHidden,
        };
      });

      const problems = [];
      if (result.violations.length) problems.push(`${result.violations.length} axe`);
      if (result.overflow > 0) problems.push(`${result.overflow}px overflow`);
      if (!result.fonts.serif || !result.fonts.sans) problems.push('font missing');
      if (result.small.length) problems.push(`${result.small.length} small targets`);
      if (!result.trigger?.visible) problems.push('launcher missing');
      if (!result.panelHidden) problems.push('panel open by default');
      if (errors.length) problems.push(`${errors.length} console errors`);
      if (problems.length) failed = true;

      console.log(
        `${(path || 'home').padEnd(14)} ${theme.padEnd(5)} ${String(width).padStart(4)}px — ` +
          `axe ${result.violations.length ? JSON.stringify(result.violations) : '0'}, ` +
          `overflow ${result.overflow}px, targets ${result.small.length ? JSON.stringify(result.small.slice(0, 4)) : 'ok'}, ` +
          `launcher ${result.trigger?.visible ? 'ok' : 'missing'}`,
      );
      if (errors.length) console.log('  console:', errors.slice(0, 3).join(' | '));
      await page.close();
    }
  }
}

await browser.close();
if (failed) process.exit(1);
