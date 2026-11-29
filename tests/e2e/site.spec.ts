import { test, expect } from '@playwright/test';

test.describe('marketing site', () => {
  test('launcher starts closed and the hero opens the panel', async ({ page }) => {
    await page.goto('/site/');
    const panel = page.locator('#a11y-widget-panel');
    await expect(panel).toBeHidden();
    await page.getByRole('button', { name: 'Try it live' }).click();
    await expect(panel).toBeVisible();
  });

  test('the skip link is the first keyboard stop', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari does not Tab to links by default; skipping is documented.');
    await page.goto('/site/');
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
  });

  test('theme toggle switches and survives a reload', async ({ page }) => {
    await page.goto('/site/');
    const toggle = page.locator('[data-theme-toggle]');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('install tabs move with the keyboard', async ({ page }) => {
    await page.goto('/site/install/');
    await page.locator('#itab-cdn').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#itab-npm')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#ipanel-npm')).toBeVisible();
    await expect(page.locator('#itab-cdn')).toHaveAttribute('tabindex', '-1');
  });

  test('live demo applies and resets real widget controls', async ({ page }) => {
    await page.goto('/site/');
    const dyslexia = page.locator('[data-demo-switch="dyslexia"]');
    await dyslexia.click();
    await expect(dyslexia).toHaveAttribute('aria-checked', 'true');
    expect(
      await page.evaluate(() => (window as unknown as { a11yWidget: { get(id: string): unknown } }).a11yWidget.get('text.dyslexiaFont')),
    ).toBe(true);
    await page.locator('[data-demo-reset]').click();
    await expect(dyslexia).toHaveAttribute('aria-checked', 'false');
  });
});
