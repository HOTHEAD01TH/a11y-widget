import { afterEach } from 'vitest';
import { A11yWidget } from '../../src/core/widget';
import type { A11yWidgetOptions } from '../../src/core/types';
import { destroyA11yWidget } from '../../src/index';

const created: A11yWidget[] = [];

export function makeWidget(options: A11yWidgetOptions = {}): A11yWidget {
  const widget = new A11yWidget(window, {
    storageKey: 'a11y-widget:test',
    shortcut: 'Alt+A',
    ...options,
  });
  created.push(widget);
  return widget;
}

export function host(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-a11y-widget-host]');
}

export function shadow(): ShadowRoot {
  const el = host();
  if (!el?.shadowRoot) throw new Error('widget shadow root not mounted');
  return el.shadowRoot;
}

export function sheetKeys(): string[] {
  return Array.from(document.querySelectorAll('style[data-a11y-widget-style]')).map(
    (el) => el.getAttribute('data-a11y-widget-style') ?? '',
  );
}

export function sheetText(key: string): string {
  const el = document.querySelector(`style[data-a11y-widget-style="${key}"]`);
  return el?.textContent ?? '';
}

export function attr(name: string): string | null {
  return document.documentElement.getAttribute(`data-a11y-${name}`);
}

export function nextFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

afterEach(() => {
  for (const widget of created.splice(0)) {
    try {
      widget.destroy();
    } catch {
      /* already destroyed */
    }
  }
  destroyA11yWidget();
});
