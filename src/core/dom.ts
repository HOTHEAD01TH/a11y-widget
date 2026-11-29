export interface ElProps {
  class?: string;
  text?: string;
  /** Trusted, static markup only (icons). Never pass user or page content. */
  html?: string;
  attrs?: Record<string, string | number | boolean | null | undefined>;
  style?: Record<string, string>;
  on?: Record<string, EventListener>;
}

type Child = Node | string | null | undefined | false;

let htmlPolicy: { createHTML(value: string): string } | null = null;

/**
 * Assign trusted, static markup. When Trusted Types is enforced, route it
 * through a named policy so the widget does not break the host's CSP.
 */
export function setHtml(el: Element, html: string): void {
  const view = el.ownerDocument.defaultView as
    | (Window & {
        trustedTypes?: {
          createPolicy(
            name: string,
            rules: { createHTML(value: string): string },
          ): { createHTML(value: string): string };
        };
      })
    | null;
  try {
    if (view?.trustedTypes?.createPolicy) {
      htmlPolicy ??= view.trustedTypes.createPolicy('a11y-widget', {
        createHTML: (value: string) => value,
      });
      el.innerHTML = htmlPolicy.createHTML(html);
      return;
    }
  } catch {
    /* Policy blocked by CSP: fall through to the plain assignment. */
  }
  el.innerHTML = html;
}

/** Tiny element factory that never uses innerHTML for dynamic content. */
export function h<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  props: ElProps = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const el = doc.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.text !== undefined) el.textContent = props.text;
  if (props.html !== undefined) setHtml(el, props.html);
  if (props.attrs) {
    for (const [name, value] of Object.entries(props.attrs)) {
      if (value === null || value === undefined || value === false) continue;
      el.setAttribute(name, value === true ? '' : String(value));
    }
  }
  if (props.style) {
    for (const [prop, value] of Object.entries(props.style)) {
      el.style.setProperty(prop, value);
    }
  }
  if (props.on) {
    for (const [event, handler] of Object.entries(props.on)) {
      el.addEventListener(event, handler);
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? doc.createTextNode(child) : child);
  }
  return el;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number): (...args: A) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: A) => {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, wait);
  };
}

/** Throttle to one call per animation frame (with a timer fallback). */
export function rafThrottle<A extends unknown[]>(win: Window, fn: (...args: A) => void): (...args: A) => void {
  let queued = false;
  let lastArgs: A;
  return (...args: A) => {
    lastArgs = args;
    if (queued) return;
    queued = true;
    const run = () => {
      queued = false;
      fn(...lastArgs);
    };
    if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(run);
    else setTimeout(run, 16);
  };
}

export function isVisible(el: Element): boolean {
  const anyEl = el as HTMLElement;
  if (typeof anyEl.getClientRects === 'function' && anyEl.getClientRects().length === 0) return false;
  const style = anyEl.ownerDocument?.defaultView?.getComputedStyle?.(anyEl);
  if (!style) return true;
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (parseFloat(style.opacity) === 0) return false;
  return true;
}

const INTERACTIVE_SELECTOR =
  'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"], audio[controls], video[controls]';

export function focusables(container: ParentNode): HTMLElement[] {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR));
  return nodes.filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && isVisible(el));
}

export function accessibleNameOf(el: Element): string {
  return (
    el.getAttribute('aria-label')?.trim() ||
    (el.getAttribute('aria-labelledby')
      ? el
          .getAttribute('aria-labelledby')!
          .split(/\s+/)
          .map((id) => el.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
          .join(' ')
          .trim()
      : '') ||
    el.textContent?.replace(/\s+/g, ' ').trim() ||
    el.getAttribute('title')?.trim() ||
    ''
  );
}

/** Unique id generator scoped to the widget (no crypto dependency). */
let uidCounter = 0;
export function uid(prefix = 'aw'): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter.toString(36)}`;
}

export function prefersReducedMotion(win: Window): boolean {
  try {
    return win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

/** Copy text without the clipboard permission (falls back to a hidden textarea). */
export async function copyText(doc: Document, text: string): Promise<boolean> {
  try {
    const nav = doc.defaultView?.navigator;
    if (nav?.clipboard?.writeText) {
      await nav.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    const ok = doc.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function downloadText(doc: Document, filename: string, text: string, mime = 'application/json'): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
