import { initA11yWidget } from '../index';
import { optionsFromScript } from '../core/options';

/**
 * CDN entry point. Reads `data-*` options from its own <script> tag, creates
 * the widget immediately (so stored preferences are applied before first
 * paint when the script is placed in <head>) and exposes it on
 * `window.a11yWidget` for inline control.
 *
 * Calling init twice is a no-op: the singleton is reused.
 */
function autoInit(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let script = document.currentScript as HTMLScriptElement | null;
  if (!script) {
    const scripts = Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]'));
    script =
      scripts.find((candidate) => /a11y-widget(\.iife)?(\.min)?\.js/.test(candidate.src)) ??
      scripts.find((candidate) => candidate.hasAttribute('data-a11y-widget')) ??
      null;
  }

  const options = optionsFromScript(script);
  const preset = (window as unknown as { a11yWidgetOptions?: Record<string, unknown> })
    .a11yWidgetOptions;
  if (preset && typeof preset === 'object') {
    Object.assign(options, preset);
  }

  // The CDN bundle ships Atkinson Hyperlegible next to itself. Point the font
  // option at it so "readable font" works without any configuration, and
  // still fetch it only when the user enables the feature.
  if (!options.fontUrls && script?.src) {
    try {
      const base = new URL('.', script.src);
      options.fontUrls = {
        readable: new URL('fonts/atkinson-hyperlegible.woff2', base).href,
      };
    } catch {
      /* relative/invalid script URL: keep the system font stack */
    }
  }

  const widget = initA11yWidget(options);
  if (widget && typeof window !== 'undefined') {
    window.a11yWidget = widget;
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    // Apply stored preferences synchronously; the UI mounts when <body> exists.
    autoInit();
  } else {
    autoInit();
  }
}

export { initA11yWidget, getA11yWidget, destroyA11yWidget, VERSION } from '../index';
export { A11yWidget } from '../core/widget';
export type { A11yWidgetOptions } from '../core/types';
