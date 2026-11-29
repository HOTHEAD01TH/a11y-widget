import type { Capabilities } from './types';

function safeMatchMedia(win: Window, query: string): MediaQueryList | null {
  try {
    return typeof win.matchMedia === 'function' ? win.matchMedia(query) : null;
  } catch {
    return null;
  }
}

export function detectCapabilities(win: Window): Capabilities {
  const doc = win.document;
  const extended = win as Window & {
    SpeechSynthesisUtterance?: unknown;
    CSS?: { supports?: (property: string, value: string) => boolean };
    MutationObserver?: unknown;
  };
  const speechSynthesis =
    typeof extended.SpeechSynthesisUtterance === 'function' && 'speechSynthesis' in win;
  const speechRecognition =
    typeof (win as unknown as Record<string, unknown>).SpeechRecognition === 'function' ||
    typeof (win as unknown as Record<string, unknown>).webkitSpeechRecognition === 'function';

  let cssFilters = false;
  let cssZoom = false;
  try {
    const supports = extended.CSS?.supports;
    if (typeof supports === 'function') {
      cssFilters =
        supports.call(extended.CSS, 'filter', 'invert(1)') ||
        supports.call(extended.CSS, '-webkit-filter', 'invert(1)');
      cssZoom = supports.call(extended.CSS, 'zoom', '1.5');
    }
  } catch {
    /* ignore */
  }

  const reducedMotion = safeMatchMedia(win, '(prefers-reduced-motion: reduce)')?.matches ?? false;
  const forcedColors = safeMatchMedia(win, '(forced-colors: active)')?.matches ?? false;
  const prefersContrastMore = safeMatchMedia(win, '(prefers-contrast: more)')?.matches ?? false;
  const prefersDark = safeMatchMedia(win, '(prefers-color-scheme: dark)')?.matches ?? false;

  return {
    localStorage: (() => {
      try {
        return typeof win.localStorage !== 'undefined';
      } catch {
        return false;
      }
    })(),
    speechSynthesis,
    speechRecognition,
    mutationObserver: typeof extended.MutationObserver === 'function',
    cssFilters,
    cssZoom,
    svgFilters: typeof doc.createElementNS === 'function',
    matchMedia: typeof win.matchMedia === 'function',
    shadowDom: typeof doc.documentElement?.attachShadow === 'function',
    reducedMotion,
    forcedColors,
    prefersContrastMore,
    prefersDark,
  };
}

export function isMobileViewport(win: Window): boolean {
  try {
    return win.innerWidth > 0 && win.innerWidth < 540;
  } catch {
    return false;
  }
}

/** True when the runtime is a browser-like environment we can mount into. */
export function isBrowser(win: unknown): win is Window & typeof globalThis {
  if (!win || typeof win !== 'object') return false;
  const w = win as Window;
  return typeof w.document === 'object' && w.document !== null && typeof (w.document as Document).createElement === 'function';
}
