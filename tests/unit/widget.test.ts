import { describe, expect, it, vi } from 'vitest';
import { makeWidget, shadow, sheetKeys, attr, wait } from './utils';
import { initA11yWidget } from '../../src/index';
import type { FeatureModule } from '../../src/core/types';

describe('A11yWidget core', () => {
  it('mounts a shadow-DOM host with an accessible trigger and a labelled modal dialog', () => {
    const widget = makeWidget();
    const el = document.querySelector('[data-a11y-widget-host]');
    expect(el).not.toBeNull();
    expect(el?.shadowRoot).not.toBeNull();

    const root = shadow();
    const trigger = root.querySelector<HTMLButtonElement>('.aw-trigger');
    expect(trigger?.tagName).toBe('BUTTON');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe('a11y-widget-panel');
    expect(trigger?.getAttribute('aria-label')).toBeTruthy();

    const panel = root.querySelector<HTMLElement>('#a11y-widget-panel');
    expect(panel?.getAttribute('role')).toBe('dialog');
    expect(panel?.getAttribute('aria-modal')).toBe('true');
    expect(panel?.hasAttribute('hidden')).toBe(true);
    expect(widget.isOpen()).toBe(false);
  });

  it('opens, focuses the heading, closes and returns focus', () => {
    const widget = makeWidget();
    const root = shadow();
    const trigger = root.querySelector<HTMLElement>('.aw-trigger')!;
    widget.open();
    expect(widget.isOpen()).toBe(true);
    expect(root.querySelector('#a11y-widget-panel')?.hasAttribute('hidden')).toBe(false);
    expect(root.activeElement?.id).toBe('a11y-widget-title');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    widget.close();
    expect(widget.isOpen()).toBe(false);
    expect(root.activeElement).toBe(trigger);
  });

  it('opens with the configured keyboard shortcut', () => {
    const widget = makeWidget({ shortcut: 'Alt+Shift+K' });
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'K', altKey: true, shiftKey: true, bubbles: true }),
    );
    expect(widget.isOpen()).toBe(true);
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'K', altKey: true, bubbles: true }),
    );
    // Missing shift must not toggle.
    expect(widget.isOpen()).toBe(true);
  });

  it('coerces, clamps and validates values', () => {
    const widget = makeWidget();
    widget.set('text.size', 999);
    expect(widget.get('text.size')).toBe(200);
    widget.set('text.size', '140');
    expect(widget.get('text.size')).toBe(140);
    widget.set('text.bold', 'yes');
    expect(widget.get('text.bold')).toBe(true);
    widget.set('text.align', 'sideways');
    expect(widget.get('text.align')).toBe('default');
    widget.set('nope.nope', 1);
    expect(widget.get('nope.nope')).toBe(false);
  });

  it('applies styles through namespaced, removable sheets', () => {
    const widget = makeWidget();
    widget.set('text.size', 150);
    expect(sheetKeys()).toContain('text:text');
    expect(attr('text-size')).toBe('150');
    widget.set('text.size', 100);
    expect(attr('text-size')).toBeNull();
    expect(sheetKeys()).not.toContain('text:text');
  });

  it('persists preferences and restores them', async () => {
    const first = makeWidget();
    first.set('colour.mode', 'hcDark');
    first.set('text.size', 130);
    await wait(220);

    const stored = JSON.parse(localStorage.getItem('a11y-widget:test') ?? '{}') as {
      controls: Record<string, unknown>;
    };
    expect(stored.controls['colour.mode']).toBe('hcDark');

    first.destroy();
    const second = makeWidget();
    expect(second.get('colour.mode')).toBe('hcDark');
    expect(second.get('text.size')).toBe(130);
  });

  it('resets every control and clears stored preferences', async () => {
    const widget = makeWidget();
    widget.set('text.bold', true);
    widget.set('colour.mode', 'dark');
    await wait(200);
    widget.reset();
    expect(widget.get('text.bold')).toBe(false);
    expect(widget.get('colour.mode')).toBe('default');
    expect(localStorage.getItem('a11y-widget:test')).toBeNull();
  });

  it('exports and imports settings JSON', () => {
    const widget = makeWidget();
    widget.set('text.lineHeight', 160);
    const json = widget.exportSettings();
    expect(json).toContain('text.lineHeight');

    const other = makeWidget({ storageKey: 'a11y-widget:other' });
    expect(other.get('text.lineHeight')).toBe(100);
    expect(other.importSettings(json)).toBe(true);
    expect(other.get('text.lineHeight')).toBe(160);
    expect(other.importSettings('{bad')).toBe(false);
  });

  it('stores and applies custom profiles', () => {
    const widget = makeWidget();
    expect(widget.addCustomProfile('Mine', { 'text.size': 160 })).toBe(true);
    expect(widget.getCustomProfiles()[0]?.name).toBe('Mine');
    widget.addCustomProfile('Mine', { 'text.size': 120 });
    expect(widget.getCustomProfiles()).toHaveLength(1);
    expect(widget.getCustomProfiles()[0]?.controls['text.size']).toBe(120);
    widget.removeCustomProfile('Mine');
    expect(widget.getCustomProfiles()).toHaveLength(0);
  });

  it('registers and unregisters third-party modules', () => {
    const widget = makeWidget();
    const module: FeatureModule = {
      id: 'demo',
      group: 'settings',
      titleKey: 'section.settings',
      controls: [
        { id: 'demo.flag', group: 'settings', kind: 'switch', labelKey: 'control.bold', default: false },
      ],
      apply: () => undefined,
    };
    expect(widget.register(module)).toBe(true);
    expect(widget.register(module)).toBe(false);
    widget.set('demo.flag', true);
    expect(widget.get('demo.flag')).toBe(true);
    expect(widget.unregister('demo')).toBe(true);
    expect(widget.get('demo.flag')).toBe(false);
  });

  it('exposes per-feature enable(), disable() and getState()', () => {
    const widget = makeWidget();
    const before = widget.getFeatureState('text');
    expect(before?.['text.bold']).toBe(false);
    expect(before?.['text.size']).toBe(100);

    expect(widget.enableFeature('text')).toBe(true);
    expect(widget.get('text.bold')).toBe(true);
    expect(widget.getFeatureState('text')?.['text.bold']).toBe(true);

    expect(widget.disableFeature('text')).toBe(true);
    expect(widget.get('text.bold')).toBe(false);
    expect(widget.get('text.size')).toBe(100);

    expect(widget.enableFeature('nope')).toBe(false);
    expect(widget.getFeatureState('nope')).toBeNull();
  });

  it('emits change and reset events', () => {
    const widget = makeWidget();
    const onChange = vi.fn();
    const onReset = vi.fn();
    widget.on('change', onChange);
    widget.on('reset', onReset);
    widget.set('text.size', 110);
    expect(onChange).toHaveBeenCalledWith({ id: 'text.size', value: 110, previous: 100 });
    widget.reset();
    expect(onReset).toHaveBeenCalled();
  });

  it('is a singleton across repeated init calls', () => {
    const a = initA11yWidget();
    const b = initA11yWidget({ position: 'top-left' });
    expect(a).toBe(b);
    expect(window.a11yWidget).toBe(a);
  });

  it('removes every trace on destroy', () => {
    const widget = makeWidget();
    widget.set('text.bold', true);
    widget.set('colour.mode', 'dark');
    const html = document.documentElement;
    expect(html.getAttribute('data-a11y-text-bold')).toBe('');

    widget.destroy();
    expect(document.querySelector('[data-a11y-widget-host]')).toBeNull();
    expect(document.querySelectorAll('style[data-a11y-widget-style]')).toHaveLength(0);
    for (const attribute of Array.from(html.attributes)) {
      expect(attribute.name.startsWith('data-a11y-')).toBe(false);
    }
    expect(widget.isDestroyed).toBe(true);
  });
});
