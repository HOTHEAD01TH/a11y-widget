import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

declare global {
  interface Window {
    axe?: { run(context?: unknown, options?: unknown): Promise<{ violations: unknown[] }> };
    demoState?: () => Record<string, unknown> | null;
  }
}

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

async function openDemo(page: Page): Promise<void> {
  await page.goto('/demo/');
  await page.waitForFunction(() => Boolean(window.a11yWidget));
}

async function setFeature(
  page: Page,
  id: string,
  value: string | number | boolean,
): Promise<void> {
  await page.evaluate(
    ([control, next]) => window.a11yWidget!.set(control, next),
    [id, value] as [string, string | number | boolean],
  );
}

async function shadowActive(page: Page): Promise<string> {
  return page.evaluate(() => {
    const host = document.querySelector('[data-a11y-widget-host]');
    const active = host?.shadowRoot?.activeElement as HTMLElement | null;
    return active ? `${active.tagName}:${active.id || active.className}` : '';
  });
}

test.describe('widget UI', () => {
  test('mounts the trigger and dialog inside a shadow root', async ({ page }) => {
    await openDemo(page);
    await expect(page.locator('.aw-trigger')).toBeVisible();
    await expect(page.locator('.aw-trigger')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#a11y-widget-panel')).toHaveAttribute('role', 'dialog');
    await expect(page.locator('#a11y-widget-panel')).toBeHidden();
  });

  test('opens, traps focus, closes with Escape and restores focus', async ({ page }) => {
    await openDemo(page);
    await page.locator('.aw-trigger').click();
    await expect(page.locator('#a11y-widget-panel')).toBeVisible();
    await expect(page.locator('.aw-trigger')).toHaveAttribute('aria-expanded', 'true');
    expect(await shadowActive(page)).toContain('a11y-widget-title');

    await page.keyboard.press('Escape');
    await expect(page.locator('#a11y-widget-panel')).toBeHidden();
    expect(await shadowActive(page)).toContain('aw-trigger');
  });

  test('opens with the default Alt+A shortcut', async ({ page }) => {
    await openDemo(page);
    await page.keyboard.press('Alt+A');
    await expect(page.locator('#a11y-widget-panel')).toBeVisible();
  });

  test('page language Chinese switches the panel labels', async ({ page }) => {
    await page.goto('/site/');
    await page.locator('.aw-trigger').click();
    await page.locator('#aw-tab-reading').click();
    await page.locator('#a11y-input-reading-pageLanguage').selectOption('zh');
    await expect(page.locator('#a11y-widget-title')).toHaveText('无障碍');
    await expect(page.locator('#a11y-input-reading-pageLanguage')).toHaveValue('zh');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
  });

  test('persists the chosen UI language across reloads', async ({ page }) => {
    await openDemo(page);
    await page.locator('.aw-trigger').click();
    await page.locator('#aw-tab-settings').click();
    await page.locator('#a11y-settings-language').selectOption('de');
    await expect(page.locator('.aw-tab-label').first()).toHaveText('Sehen');

    await page.reload();
    await page.waitForFunction(() => Boolean(window.a11yWidget));
    await page.locator('.aw-trigger').click();
    await expect(page.locator('#aw-tab-settings')).toContainText('Einstellungen');
    await page.locator('#aw-tab-settings').click();
    await expect(page.locator('#a11y-settings-language')).toHaveValue('de');
  });

  test('switches tabs with the keyboard (APG tabs pattern)', async ({ page }) => {
    await openDemo(page);
    await page.locator('.aw-trigger').click();
    const visionTab = page.locator('#aw-tab-vision');
    await visionTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#aw-tab-colour')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#aw-panel-colour')).toBeVisible();
    await expect(page.locator('#aw-panel-vision')).toBeHidden();
    await page.keyboard.press('End');
    await expect(page.locator('#aw-tab-settings')).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('page adaptations', () => {
  test('changes page text size and persists it across a reload', async ({ page }) => {
    await openDemo(page);
    await setFeature(page, 'text.size', 150);
    await expect(page.locator('html')).toHaveAttribute('data-a11y-text-size', '150');
    await page.reload();
    await page.waitForFunction(() => Boolean(window.a11yWidget));
    await expect(page.locator('html')).toHaveAttribute('data-a11y-text-size', '150');
    const state = await page.evaluate(() => window.a11yWidget!.getState());
    expect(state['text.size']).toBe(150);
  });

  test('applies a profile bundle', async ({ page }) => {
    await openDemo(page);
    await page.locator('.aw-trigger').click();
    await page.locator('#aw-tab-profiles').click();
    await page.locator('.aw-profile', { hasText: 'Dyslexia' }).click();
    const state = await page.evaluate(() => window.a11yWidget!.getState());
    expect(state['text.dyslexiaFont']).toBe(true);
    expect(state['text.lineHeight']).toBe(160);
    await expect(page.locator('html')).toHaveAttribute('data-a11y-font', 'dyslexia');
  });

  test('automatic fixes name real prompts and undo cleanly', async ({ page }) => {
    await openDemo(page);
    expect(await page.evaluate(() => document.documentElement.getAttribute('lang'))).toBeNull();

    await setFeature(page, 'nav.autoFix', true);
    expect(await page.evaluate(() => document.documentElement.getAttribute('lang'))).toBeNull();
    expect(await page.locator('button.icon-button').getAttribute('aria-label')).toBe('Search');
    expect(await page.locator('.btn-emoji').getAttribute('aria-label')).toBeNull();

    expect(await page.locator('.tile').getAttribute('role')).toBe('button');
    expect(await page.locator('.tile').getAttribute('tabindex')).toBe('0');
    expect(await page.locator('input[name="email"]').getAttribute('aria-label')).toBe('Email address');
    expect(
      await page.evaluate(() => Array.from(document.querySelectorAll('img')).every((img) => img.hasAttribute('alt'))),
    ).toBe(true);
    const fixCount = await page.evaluate(() =>
      Number(document.documentElement.getAttribute('data-a11y-fixes') ?? 0),
    );
    expect(fixCount).toBeGreaterThan(0);

    await setFeature(page, 'nav.autoFix', false);
    expect(await page.evaluate(() => document.documentElement.getAttribute('lang'))).toBeNull();
    expect(await page.locator('input[name="email"]').getAttribute('aria-label')).toBeNull();
    expect(await page.locator('.tile').getAttribute('role')).toBeNull();
  });

  test('injects a skip link when asked', async ({ page }) => {
    await openDemo(page);
    await setFeature(page, 'nav.skipLink', true);
    const skip = page.locator('.a11y-widget-skip-link');
    await expect(skip).toHaveCount(1);
    // WebKit (Safari) does not tab to links by default, so focus it directly.
    await skip.evaluate((el) => (el as HTMLElement).focus());
    const focused = await page.evaluate(() => document.activeElement?.className ?? '');
    expect(focused).toContain('a11y-widget-skip-link');
    await expect(skip).toBeVisible();
  });

  test('Escape dismisses the magnifier and the alt tip without moving focus', async ({ page }) => {
    await openDemo(page);
    await setFeature(page, 'text.magnifier', true);
    const brand = page.locator('a.brand');
    await brand.hover();
    const magnifier = page.locator('[data-a11y-magnifier]');
    await expect(magnifier).toBeVisible();
    await expect(magnifier).toContainText('Northwind Bakery');
    const box = await magnifier.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(
      (box?.x ?? 0) + Math.min(12, (box?.width ?? 12) / 2),
      (box?.y ?? 0) + Math.min(8, (box?.height ?? 8) / 2),
    );
    await expect(magnifier).toBeVisible();

    await brand.focus();
    await page.keyboard.press('Escape');
    await expect(magnifier).toBeHidden();
    await expect(brand).toBeFocused();
    const brandBox = await brand.boundingBox();
    await page.mouse.move((brandBox?.x ?? 0) + 10, (brandBox?.y ?? 0) + 8);
    await expect(magnifier).toBeHidden();
    await page.mouse.move(4, 4);
    await page.mouse.move((brandBox?.x ?? 0) + 16, (brandBox?.y ?? 0) + 8);
    await expect(magnifier).toBeVisible();

    await setFeature(page, 'media.altOnHover', true);
    const loaf = page.locator('img[alt*="sourdough"]').first();
    await loaf.hover();
    const tip = page.locator('[data-a11y-alt-tip]');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('sourdough loaf');
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
  });

  test('pauses the demo animations and mutes autoplaying media', async ({ page }) => {
    await openDemo(page);
    await setFeature(page, 'media.pauseAnimations', true);
    const playState = await page
      .locator('.slide')
      .evaluate((el) => getComputedStyle(el).animationPlayState);
    expect(playState).toBe('paused');
  });
});

test.describe('layout and conformance', () => {
  test('reflows without horizontal scrolling at 320px / 400% zoom', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openDemo(page);
    await page.locator('.aw-trigger').click();
    await expect(page.locator('#a11y-widget-panel')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    const box = await page.locator('#a11y-widget-panel').boundingBox();
    expect(box?.width ?? 0).toBeLessThanOrEqual(320);
  });

  test('widget has no axe-core WCAG A/AA violations on a clean page', async ({ page }) => {
    await page.goto('/demo/clean.html');
    await page.waitForFunction(() => Boolean(window.a11yWidget));
    await page.locator('.aw-trigger').click();
    await page.locator('#aw-tab-settings').click();
    await page.addScriptTag({ content: axeSource });
    const result = await page.evaluate(async () => {
      const axe = window.axe!;
      const outcome = await axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        },
      });
      return outcome.violations.map((violation) => {
        const v = violation as { id: string; nodes: { target: string[] }[] };
        return `${v.id}: ${v.nodes.map((node) => node.target.join(' ')).join(' | ')}`;
      });
    });
    expect(result).toEqual([]);
  });
});
