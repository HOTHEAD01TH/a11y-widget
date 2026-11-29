import type { ModuleContext } from '../core/types';
import { accessibleNameOf, debounce } from '../core/dom';

interface AppliedFix {
  el: Element;
  attr: string;
  value: string | null;
}

/**
 * Narrow, reversible repairs. Rules:
 *  - never overwrite an attribute the author already set,
 *  - never invent a page language, a generic "Button"/"Link" name, or alt text from a camera filename,
 *  - record every write so it can be undone,
 *  - re-run on DOM mutations for SPAs, throttled.
 */
export class RemediationRunner {
  private fixes: AppliedFix[] = [];
  private listeners: { el: Element; type: string; fn: EventListener }[] = [];
  private wired = new Set<Element>();
  private observer: MutationObserver | null = null;
  private runDebounced: (() => void) | null = null;
  private running = false;

  get count(): number {
    return this.fixes.length;
  }

  sync(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.undo(ctx);
      return;
    }
    this.run(ctx);
    this.observe(ctx);
  }

  private set(el: Element, attr: string, value: string): void {
    if (el.hasAttribute(attr)) return;
    el.setAttribute(attr, value);
    this.fixes.push({ el, attr, value: null });
  }

  private run(ctx: ModuleContext): void {
    if (this.running || !ctx.doc.body) return;
    this.running = true;
    try {
      const doc = ctx.doc;
      const before = this.fixes.length;

      // Page language is not guessed. The widget locale is not the page language.

      // 1. Accessible names only when the page already implies one.
      for (const el of Array.from(
        doc.querySelectorAll<HTMLElement>(
          'button, [role="button"], input[type="submit"], input[type="button"], input[type="reset"], a[href]',
        ),
      )) {
        if (el.closest('[data-a11y-widget-host]')) continue;
        if (accessibleNameOf(el)) continue;
        const label = nameForControl(el);
        if (label) this.set(el, 'aria-label', label);
      }

      // 2. Fields whose only visible prompt is the placeholder or a human name.
      for (const el of Array.from(
        doc.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, textarea'),
      )) {
        if (el.closest('[data-a11y-widget-host]')) continue;
        if (
          el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          el.getAttribute('title')
        ) {
          continue;
        }
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
          if (el.labels && el.labels.length > 0) continue;
          const label = nameFromPrompt(el.getAttribute('placeholder') || el.getAttribute('name') || '');
          if (label) this.set(el, 'aria-label', label);
        }
      }

      // 3. Images. Generated images with no alt are decorative. A filename is
      // used only when it is already a short phrase, never a hash or "IMG_2048".
      for (const img of Array.from(doc.querySelectorAll('img:not([alt])'))) {
        if (img.closest('[data-a11y-widget-host]')) continue;
        const alt = altFromSrc(img.getAttribute('src') ?? '');
        if (alt !== null) this.set(img, 'alt', alt);
      }

      // 4. Clickable containers that are not already controls.
      for (const el of Array.from(doc.querySelectorAll<HTMLElement>('div[onclick], span[onclick]'))) {
        if (el.closest('[data-a11y-widget-host]')) continue;
        if (el.getAttribute('role')) continue;
        if (el.querySelector('a, button, input, select, textarea, [role="button"], [role="link"]')) continue;
        this.set(el, 'role', 'button');
        if (!el.hasAttribute('tabindex')) this.set(el, 'tabindex', '0');
        if (this.wired.has(el)) continue;
        const keydown: EventListener = (event) => {
          const key = (event as KeyboardEvent).key;
          if (key === 'Enter' || key === ' ') {
            event.preventDefault();
            el.click();
          }
        };
        el.addEventListener('keydown', keydown);
        this.listeners.push({ el, type: 'keydown', fn: keydown });
        this.wired.add(el);
      }

      // 5. A main landmark only on an element the author already marked as the article.
      if (!doc.querySelector('main, [role="main"]')) {
        const root = doc.querySelector<HTMLElement>('article, #content, #main, .post-content, .entry-content');
        if (
          root &&
          root !== doc.body &&
          !root.closest('nav, header, footer, aside') &&
          !root.getAttribute('role')
        ) {
          this.set(root, 'role', 'main');
        }
      }

      const added = this.fixes.length - before;
      if (added > 0) {
        ctx.attr('fixes', String(this.fixes.length));
        ctx.announce(ctx.t('announce.fixes', { count: this.fixes.length }));
      }
    } finally {
      this.running = false;
    }
  }

  private observe(ctx: ModuleContext): void {
    if (this.observer || !ctx.capabilities.mutationObserver || !ctx.doc.body) return;
    if (!this.runDebounced) this.runDebounced = debounce(() => this.run(ctx), 300);
    const run = this.runDebounced;
    const Observer = (ctx.win as Window & { MutationObserver?: typeof MutationObserver }).MutationObserver;
    if (!Observer || !ctx.doc.body) return;
    this.observer = new Observer(() => run());
    this.observer.observe(ctx.doc.body, { childList: true, subtree: true });
    ctx.onDestroy(() => this.undo(ctx));
  }

  undo(ctx: ModuleContext): void {
    for (const fix of this.fixes.splice(0)) {
      try {
        fix.el.removeAttribute(fix.attr);
      } catch {
        /* ignore */
      }
    }
    for (const listener of this.listeners.splice(0)) {
      listener.el.removeEventListener(listener.type, listener.fn);
    }
    this.observer?.disconnect();
    this.observer = null;
    this.runDebounced = null;
    this.wired.clear();
    ctx.attr('fixes', null);
  }
}

const GENERIC_STEM = new Set([
  'img',
  'image',
  'photo',
  'pic',
  'picture',
  'icon',
  'sprite',
  'banner',
  'hero',
  'bg',
  'background',
  'thumb',
  'thumbnail',
  'placeholder',
  'untitled',
  'screenshot',
  'asset',
  'graphic',
  'spacer',
]);

function usablePhrase(value: string): string | null {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length < 3 || text.length > 60) return null;
  if (!/[a-z]/i.test(text)) return null;
  if (!/[aeiouy]/i.test(text)) return null;
  const digits = (text.match(/\d/g) ?? []).length;
  if (digits / text.length > 0.35) return null;
  const words = text.toLowerCase().split(' ').filter(Boolean);
  if (words.length === 0 || words.every((word) => GENERIC_STEM.has(word))) return null;
  if (/^(button|link|click|here|image|icon)$/i.test(text)) return null;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function nameFromPrompt(raw: string): string | null {
  return usablePhrase(raw.replace(/[-_]+/g, ' '));
}

function nameForControl(el: HTMLElement): string | null {
  if (el instanceof HTMLInputElement) {
    return nameFromPrompt(el.value);
  }
  const img = el.querySelector('img[alt]');
  const fromImg = img?.getAttribute('alt')?.trim();
  if (fromImg && usablePhrase(fromImg)) return usablePhrase(fromImg);
  const dataLabel = el.getAttribute('data-label');
  if (dataLabel) {
    const named = nameFromPrompt(dataLabel);
    if (named) return named;
  }
  if (el.tagName === 'A') return nameFromPrompt(humaniseHref(el.getAttribute('href') ?? ''));
  return null;
}

/** Empty string marks a generated image as decorative. Null means leave it alone. */
function altFromSrc(src: string): string | null {
  if (src.startsWith('data:')) return '';
  const file = src.split('?')[0]?.split('#')[0]?.split('/').pop() ?? '';
  const stem = file
    .replace(/\.(png|jpe?g|gif|webp|avif|svg)$/i, '')
    .replace(/@[0-9.]+x$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (/\d{2,}\s*[x×]\s*\d{2,}/i.test(stem)) return null;
  if (/[0-9a-f]{8,}/i.test(stem.replace(/\s/g, ''))) return null;
  const phrase = usablePhrase(stem);
  return phrase ? phrase.toLowerCase() : null;
}

function humaniseHref(href: string): string {
  try {
    if (href.startsWith('#') || href === '' || href === '/') return '';
    const url = new URL(href, 'https://example.invalid');
    const last = url.pathname.split('/').filter(Boolean).pop() ?? url.hostname;
    return last.replace(/[-_]+/g, ' ').replace(/\.(html?|php|aspx?)$/i, '').trim();
  } catch {
    return '';
  }
}
