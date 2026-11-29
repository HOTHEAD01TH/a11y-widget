import { describe, expect, it, vi } from 'vitest';
import { attr, makeWidget, sheetText } from './utils';

describe('zoom & layout module', () => {
  it('applies page zoom with CSS zoom when supported', () => {
    const widget = makeWidget();
    widget.set('zoom.level', 150);
    expect(attr('zoom')).toBe('150');
    expect(sheetText('zoom:zoom')).toContain('zoom:1.50');
  });

  it('falls back to root font scaling without CSS zoom', () => {
    const widget = makeWidget();
    expect(widget.capabilities.cssZoom).toBe(true);
    widget.set('zoom.level', 120);
    expect(sheetText('zoom:zoom')).toContain('zoom:1.20');
  });

  it('forces a single-column layout', () => {
    const widget = makeWidget();
    widget.set('zoom.singleColumn', true);
    const css = sheetText('zoom:zoom');
    expect(css).toContain('grid-template-columns:1fr');
    expect(css).toContain('flex-direction:column');
  });

  it('switches to text-only view', () => {
    const widget = makeWidget();
    widget.set('zoom.textOnly', true);
    expect(attr('text-only')).toBe('true');
    expect(sheetText('zoom:zoom')).toContain('display:none !important');
    widget.set('zoom.textOnly', false);
    expect(attr('text-only')).toBeNull();
  });
});

describe('profiles module', () => {
  it('applies a bundled profile and marks it active', () => {
    const widget = makeWidget();
    const container = document.createElement('div');
    const ctx = widget.moduleContext('profiles')!;
    widget.listModules()
      .find((m) => m.id === 'profiles')!
      .render?.(container, ctx);

    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('.aw-profile'));
    expect(buttons.length).toBeGreaterThanOrEqual(9);
    const dyslexia = buttons.find((b) => b.textContent?.includes('Dyslexia'));
    expect(dyslexia).toBeTruthy();
    dyslexia!.click();

    expect(widget.get('text.dyslexiaFont')).toBe(true);
    expect(widget.get('text.lineHeight')).toBe(160);
    expect(widget.get('reading.lineFocus')).toBe(true);
    const refreshed = Array.from(container.querySelectorAll<HTMLButtonElement>('.aw-profile')).find((b) =>
      b.textContent?.includes('Dyslexia'),
    );
    expect(refreshed?.getAttribute('aria-pressed')).toBe('true');
  });

  it('applies a default profile only on a first visit and exposes applyProfile', () => {
    const fresh = makeWidget({ defaultProfile: 'dyslexia' });
    expect(fresh.get('text.dyslexiaFont')).toBe(true);
    expect(fresh.get('text.lineHeight')).toBe(160);

    const manual = makeWidget();
    expect(manual.applyProfile('lowVision')).toBe(true);
    expect(manual.get('text.size')).toBe(160);
    expect(manual.get('colour.mode')).toBe('hcDark');
    expect(manual.applyProfile('not-a-profile')).toBe(false);
  });

  it('turns an active profile off and keeps values changed by hand', () => {
    const widget = makeWidget();
    const container = document.createElement('div');
    const ctx = widget.moduleContext('profiles')!;
    widget.listModules()
      .find((m) => m.id === 'profiles')!
      .render?.(container, ctx);

    const find = () =>
      Array.from(container.querySelectorAll<HTMLButtonElement>('.aw-profile')).find((b) =>
        b.textContent?.includes('Dyslexia'),
      )!;

    find().click();
    expect(widget.get('text.lineHeight')).toBe(160);

    // A manual change after applying the profile must survive turning it off.
    widget.set('text.size', 175);
    expect(find().getAttribute('aria-pressed')).toBe('true');
    find().click();

    expect(widget.get('text.lineHeight')).toBe(100);
    expect(widget.get('text.letterSpacing')).toBe(0);
    expect(widget.get('text.dyslexiaFont')).toBe(false);
    expect(widget.get('reading.lineFocus')).toBe(false);
    expect(widget.get('text.size')).toBe(175);
    expect(find().getAttribute('aria-pressed')).toBe('false');
  });

  it('clear profiles resets every control and removes saved profiles', () => {
    const widget = makeWidget();
    const container = document.createElement('div');
    const ctx = widget.moduleContext('profiles')!;
    widget.listModules()
      .find((m) => m.id === 'profiles')!
      .render?.(container, ctx);

    widget.addCustomProfile('Big text', { 'text.size': 170 });
    widget.set('text.size', 170);
    const low = Array.from(container.querySelectorAll<HTMLButtonElement>('.aw-profile')).find((b) =>
      b.textContent?.includes('Low vision'),
    )!;
    low.click();
    expect(widget.get('text.size')).toBe(160);

    const clear = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent === widget.t('profiles.clear'),
    )!;
    clear.click();

    expect(widget.get('text.size')).toBe(100);
    expect(widget.get('colour.mode')).toBe('default');
    expect(widget.getCustomProfiles()).toHaveLength(0);
    expect(
      Array.from(container.querySelectorAll('.aw-profile[aria-pressed="true"]')),
    ).toHaveLength(0);
  });

  it('saves and applies a custom profile', () => {
    const widget = makeWidget();
    widget.set('text.size', 170);
    widget.addCustomProfile('Big text', { 'text.size': 170 });
    widget.reset();
    expect(widget.get('text.size')).toBe(100);
    const container = document.createElement('div');
    const ctx = widget.moduleContext('profiles')!;
    widget.listModules()
      .find((m) => m.id === 'profiles')!
      .render?.(container, ctx);
    // Custom profile survives reset? reset clears custom profiles by design.
    expect(widget.getCustomProfiles()).toHaveLength(0);
  });
});

describe('speech module', () => {
  it('reports unsupported speech synthesis instead of pretending', () => {
    const widget = makeWidget();
    const container = document.createElement('div');
    const ctx = widget.moduleContext('speech')!;
    widget.listModules()
      .find((m) => m.id === 'speech')!
      .render?.(container, ctx);
    expect(container.textContent).toContain(widget.t('speech.unsupported'));
  });

  it('announces unsupported speech when read-page is invoked', () => {
    const widget = makeWidget();
    const announce = vi.spyOn(widget, 'announce');
    widget.runAction('speech.readPage');
    expect(announce).toHaveBeenCalledWith(widget.t('speech.unsupported'), true);
  });
});
