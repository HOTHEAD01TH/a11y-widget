import { afterEach, beforeAll } from 'vitest';

/* jsdom gaps the widget legitimately relies on at runtime. */
beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
  }

  if (!window.CSS) {
    Object.defineProperty(window, 'CSS', {
      writable: true,
      value: { supports: () => true },
    });
  } else if (!window.CSS.supports) {
    Object.defineProperty(window.CSS, 'supports', { writable: true, value: () => true });
  }

  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => undefined;
  }

  // jsdom has no layout engine: report one rect so visibility checks work.
  Element.prototype.getClientRects = function getClientRects() {
    const rect = { x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 20, width: 100, height: 20 };
    return Object.assign([rect], { item: (index: number) => (index === 0 ? rect : null) }) as unknown as DOMRectList;
  };

  if (!window.scrollTo) {
    Object.defineProperty(window, 'scrollTo', {
      writable: true,
      value: () => undefined,
    });
  }

  if (!window.requestAnimationFrame) {
    Object.defineProperty(window, 'requestAnimationFrame', {
      writable: true,
      value: (cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 0),
    });
  }

  if (!window.HTMLMediaElement.prototype.pause) {
    window.HTMLMediaElement.prototype.pause = () => undefined;
    window.HTMLMediaElement.prototype.play = () => Promise.resolve();
  }
});

afterEach(() => {
  document.documentElement.innerHTML = '<head></head><body></body>';
  document.documentElement.removeAttribute('data-a11y-locale');
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
  localStorage.clear();
});
