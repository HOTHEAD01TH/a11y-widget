import type { ActionSpec, ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { contentRoot, hideSiblingsOf, pageText, CLUTTER_SELECTOR } from './helpers';
import { localeDirection, LOCALE_CODES } from '../i18n';
import { rafThrottle } from '../core/dom';

function languageLabel(code: string): string {
  try {
    const ctor = (Intl as unknown as {
      DisplayNames?: new (locales: string[], options: { type: string }) => { of(code: string): string | undefined };
    }).DisplayNames;
    if (ctor) return new ctor(['en'], { type: 'language' }).of(code) ?? code.toUpperCase();
  } catch {
    /* ignore */
  }
  return code.toUpperCase();
}

const INTERRUPTION_SELECTOR = [
  CLUTTER_SELECTOR,
  '[class*="toast"]',
  '[class*="notification"]',
  '[id*="chat"]',
  '[class*="chat"]',
  '[class*="cookie"]',
  '[class*="gdpr"]',
  '[class*="subscribe"]',
  '[class*="promo"]',
  '[class*="overlay"]',
].join(', ');

const TEXT_LINE_SELECTOR = 'p, li, td, th, dd, dt, blockquote, figcaption, h1, h2, h3, h4, h5, h6';

export class ReadingModule extends BaseFeature {
  readonly id = 'reading';
  readonly group = 'reading' as const;
  readonly titleKey = 'section.reading';

  readonly controls: ControlSpec[] = [
    { id: 'reading.mode', group: 'reading', kind: 'switch', labelKey: 'control.readingMode', default: false },
    { id: 'reading.focusMode', group: 'reading', kind: 'switch', labelKey: 'control.focusMode', default: false },
    {
      id: 'reading.interruptions',
      group: 'reading',
      kind: 'switch',
      labelKey: 'control.stopInterruptions',
      default: false,
    },
    { id: 'reading.toneDown', group: 'reading', kind: 'switch', labelKey: 'control.toneDown', default: false },
    {
      id: 'reading.contentSpacing',
      group: 'reading',
      kind: 'switch',
      labelKey: 'control.contentSpacing',
      default: false,
    },
    { id: 'reading.lineFocus', group: 'reading', kind: 'switch', labelKey: 'control.lineFocus', default: false },
    {
      id: 'reading.spotlight',
      group: 'reading',
      kind: 'switch',
      labelKey: 'control.spotlight',
      hintKey: 'hint.spotlight',
      default: false,
    },
    {
      id: 'reading.pageLanguage',
      group: 'reading',
      kind: 'select',
      labelKey: 'control.pageLanguage',
      default: 'auto',
      options: [
        { value: 'auto', labelKey: 'settings.langAuto' },
        ...LOCALE_CODES.map((code) => ({
          value: code,
          labelKey: code,
          label: languageLabel(code),
        })),
      ],
    },
  ];

  readonly actions: ActionSpec[] = [
    { id: 'reading.dictionary', group: 'reading', labelKey: 'control.dictionary', run: (ctx) => this.define(ctx) },
    { id: 'reading.summary', group: 'reading', labelKey: 'control.summary', run: (ctx) => this.summarise(ctx) },
  ];

  private readingHidden: HTMLElement[] = [];
  private lineFocusOff: (() => void) | null = null;
  private originalLang: string | null = null;
  private originalDir: string | null = null;
  /** Last page-language value that also changed the panel. Auto on first paint does not. */
  private appliedPageLanguage: string | null = null;
  private resultEl: HTMLElement | null = null;
  private lastElement: HTMLElement | null = null;
  private spotlight: { el: HTMLElement; off: () => void } | null = null;

  override sync(ctx: ModuleContext): void {
    const reading = ctx.isOn('reading.mode');
    const focusMode = ctx.isOn('reading.focusMode');
    const interruptions = ctx.isOn('reading.interruptions');
    const toneDown = ctx.isOn('reading.toneDown');
    const spacing = ctx.isOn('reading.contentSpacing');
    const lang = String(ctx.get('reading.pageLanguage') ?? 'auto');
    const lineFocus = ctx.isOn('reading.lineFocus');
    const spotlight = ctx.isOn('reading.spotlight');

    let css = '';
    if (reading) {
      css +=
        `html[data-a11y-reading] :where(${CLUTTER_SELECTOR}),` +
        'html[data-a11y-reading] [data-a11y-reading-hidden]{display:none !important}\n';
      css +=
        'html[data-a11y-reading] body{background:#fff !important;color:#111 !important}\n' +
        'html[data-a11y-reading] :where(main,[role="main"],article){max-width:74ch !important;margin:0 auto !important;' +
        'padding:1rem !important}\n' +
        'html[data-a11y-reading] :where(img,video,iframe){max-width:100% !important;height:auto !important}\n';
    }
    if (focusMode) {
      css += `html[data-a11y-focus-mode] :where(${CLUTTER_SELECTOR}){display:none !important}\n`;
      css +=
        'html[data-a11y-focus-mode] body{max-width:100% !important}\n' +
        'html[data-a11y-focus-mode] :where(main,[role="main"],article){max-width:min(100%, 90rem);margin:0 auto}\n';
    }
    if (interruptions) {
      css += `html[data-a11y-no-interruptions] :where(${INTERRUPTION_SELECTOR}){display:none !important}\n`;
      css += 'html[data-a11y-no-interruptions] [data-a11y-no-interruptions]{display:none !important}\n';
    }
    if (toneDown) {
      css +=
        'html[data-a11y-tone-down] :where(img,video,iframe,svg){filter:saturate(.72) contrast(.96) !important}\n';
      css +=
        'html[data-a11y-tone-down] body{background-color:#fbfaf7 !important;color:#20201e !important}\n' +
        'html[data-a11y-tone-down] :where(h1,h2,h3,h4,h5,h6){color:#1a1a18 !important}\n';
    }
    if (spacing) {
      css +=
        'html[data-a11y-content-spacing] :where(p,li,dd,dt,blockquote,figcaption)' +
        '{line-height:1.85 !important;margin-block:1.15em !important;letter-spacing:.012em !important}\n';
      css += 'html[data-a11y-content-spacing] :where(p){max-width:72ch}\n';
    }
    if (lineFocus) {
      css +=
        'html[data-a11y-line-focus] [data-a11y-focus-line]{background-color:rgba(255,221,0,.28) !important;' +
        'box-shadow:0 0 0 3px rgba(255,221,0,.28) !important;border-radius:2px}\n';
    }
    ctx.style('reading', css || null);

    ctx.attr('reading', reading ? 'true' : null);
    ctx.attr('focus-mode', focusMode ? 'true' : null);
    ctx.attr('no-interruptions', interruptions ? 'true' : null);
    ctx.attr('tone-down', toneDown ? 'true' : null);
    ctx.attr('content-spacing', spacing ? 'true' : null);
    ctx.attr('line-focus', lineFocus ? 'true' : null);

    this.applyReadingMode(ctx, reading);
    this.applyLineFocus(ctx, lineFocus);
    this.applySpotlight(ctx, spotlight);
    this.applyLanguage(ctx, lang);
  }

  private applySpotlight(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      if (this.spotlight) {
        this.spotlight.off();
        this.spotlight = null;
      }
      return;
    }
    if (this.spotlight) return;

    const win = ctx.doc.defaultView;
    if (!win || !ctx.doc.body) return;

    const el = ctx.doc.createElement('div');
    el.setAttribute('data-a11y-spotlight', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:fixed;left:0;top:0;width:0;height:0;display:none;pointer-events:none;' +
      'z-index:2147482900;border:2px solid #1b36f2;border-radius:4px;' +
      'box-shadow:0 0 0 100vmax rgba(9,11,15,.74);' +
      'transition:left .08s ease,top .08s ease,width .08s ease,height .08s ease';
    ctx.doc.body.append(el);

    let current: Element | null = null;
    const hide = () => {
      current = null;
      el.style.display = 'none';
    };
    const show = (target: Element | null) => {
      if (!target || target === ctx.doc.documentElement || target === ctx.doc.body) return hide();
      if (target.closest('[data-a11y-widget-host]')) return hide();
      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return hide();
      const right = Math.min(win.innerWidth, rect.right + 4);
      const bottom = Math.min(win.innerHeight, rect.bottom + 4);
      if (right <= 0 || bottom <= 0) return hide();
      current = target;
      el.style.display = 'block';
      el.style.left = `${Math.max(0, rect.left - 4)}px`;
      el.style.top = `${Math.max(0, rect.top - 4)}px`;
      el.style.width = `${Math.max(0, right - Math.max(0, rect.left - 4))}px`;
      el.style.height = `${Math.max(0, bottom - Math.max(0, rect.top - 4))}px`;
    };

    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element) show(event.target);
    };
    const onPointer = rafThrottle(win, (event: PointerEvent) => {
      show(ctx.doc.elementFromPoint(event.clientX, event.clientY));
    });
    const onLeave = () => hide();
    const onScroll = () => {
      if (current) show(current);
    };

    ctx.doc.addEventListener('focusin', onFocus, true);
    ctx.doc.addEventListener('pointermove', onPointer as EventListener, { passive: true });
    ctx.doc.addEventListener('pointerleave', onLeave);
    win.addEventListener('scroll', onScroll, true);

    this.spotlight = {
      el,
      off: () => {
        el.remove();
        ctx.doc.removeEventListener('focusin', onFocus, true);
        ctx.doc.removeEventListener('pointermove', onPointer as EventListener);
        ctx.doc.removeEventListener('pointerleave', onLeave);
        win.removeEventListener('scroll', onScroll, true);
      },
    };
  }

  private applyReadingMode(ctx: ModuleContext, on: boolean): void {
    if (on && this.readingHidden.length === 0) {
      const root = contentRoot(ctx.doc);
      if (root) this.readingHidden = hideSiblingsOf(root);
    } else if (!on && this.readingHidden.length > 0) {
      for (const el of this.readingHidden) el.removeAttribute('data-a11y-reading-hidden');
      this.readingHidden = [];
    }
  }

  private applyLineFocus(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.lineFocusOff?.();
      this.lineFocusOff = null;
      this.lastElement?.removeAttribute('data-a11y-focus-line');
      this.lastElement = null;
      return;
    }
    if (this.lineFocusOff) return;
    const onMove = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-a11y-widget-host]')) return;
      const block = target.closest<HTMLElement>(TEXT_LINE_SELECTOR);
      if (block === this.lastElement) return;
      this.lastElement?.removeAttribute('data-a11y-focus-line');
      this.lastElement = block;
      block?.setAttribute('data-a11y-focus-line', '');
    };
    ctx.doc.addEventListener('pointermove', onMove, { passive: true });
    this.lineFocusOff = () => ctx.doc.removeEventListener('pointermove', onMove);
    ctx.onDestroy(() => this.applyLineFocus(ctx, false));
  }

  private applyLanguage(ctx: ModuleContext, lang: string): void {
    const root = ctx.doc.documentElement;
    if (lang === 'auto') {
      if (this.originalLang !== null) {
        root.setAttribute('lang', this.originalLang);
        this.originalLang = null;
      }
      if (this.originalDir !== null) {
        if (this.originalDir) root.setAttribute('dir', this.originalDir);
        else root.removeAttribute('dir');
        this.originalDir = null;
      }
      // A saved panel language (Settings) must survive reload. Auto means
      // "leave the page tag alone", so it must not reset the widget locale
      // on every apply. Only an explicit return to Auto undoes a choice.
      if (this.appliedPageLanguage && this.appliedPageLanguage !== 'auto') {
        this.appliedPageLanguage = 'auto';
        ctx.widget.setLocale(ctx.widget.option('lang') || 'auto');
      }
      return;
    }
    if (this.originalLang === null) this.originalLang = root.getAttribute('lang') ?? '';
    if (this.originalDir === null) this.originalDir = root.getAttribute('dir') ?? '';
    root.setAttribute('lang', lang);
    root.setAttribute('dir', localeDirection(lang));
    // The panel is what the visitor is looking at. A language they pick here
    // has to change those labels, not only the page's lang attribute.
    if (this.appliedPageLanguage !== lang) {
      this.appliedPageLanguage = lang;
      ctx.widget.setLocale(lang);
    }
  }

  private showResult(ctx: ModuleContext, text: string, assertive = false): void {
    if (this.resultEl) {
      this.resultEl.textContent = text;
      this.resultEl.hidden = false;
    }
    ctx.announce(text.length > 220 ? `${text.slice(0, 220)}…` : text, assertive);
  }

  private define(ctx: ModuleContext): void {
    const selection = ctx.win.getSelection?.()?.toString().trim() ?? '';
    if (!selection) {
      this.showResult(ctx, ctx.t('dict.noSelection'), true);
      return;
    }
    const word = selection.split(/\s+/)[0].replace(/[^\p{L}\p{N}'-]/gu, '');
    if (!word) {
      this.showResult(ctx, ctx.t('dict.noSelection'), true);
      return;
    }
    const hook = ctx.option('dictionary');
    if (!hook) {
      this.showResult(ctx, ctx.t('dict.notConfigured'), true);
      return;
    }
    this.showResult(ctx, `${ctx.t('common.loading')}…`);
    Promise.resolve(hook(word))
      .then((result) => {
        if (!result) {
          this.showResult(ctx, ctx.t('dict.noResult'));
          return;
        }
        const parts = [result.word, result.phonetic ? `/${result.phonetic}/` : ''].filter(Boolean);
        for (const meaning of result.meanings ?? []) {
          const defs = (meaning.definitions ?? []).join('; ');
          parts.push(`${meaning.partOfSpeech ? `${meaning.partOfSpeech}: ` : ''}${defs}`);
        }
        if (result.attribution) parts.push(`— ${result.attribution}`);
        this.showResult(ctx, parts.join('\n'));
      })
      .catch(() => this.showResult(ctx, ctx.t('dict.noResult')));
  }

  private summarise(ctx: ModuleContext): void {
    const hook = ctx.option('summary');
    if (!hook) {
      this.showResult(ctx, ctx.t('summary.notConfigured'), true);
      return;
    }
    const text = pageText(ctx.doc);
    if (!text) {
      this.showResult(ctx, ctx.t('summary.empty'), true);
      return;
    }
    this.showResult(ctx, `${ctx.t('common.loading')}…`);
    Promise.resolve(hook(text))
      .then((summary) => this.showResult(ctx, summary || ctx.t('summary.empty')))
      .catch(() => this.showResult(ctx, ctx.t('summary.empty')));
  }

  render(container: HTMLElement, ctx: ModuleContext): void {
    const box = ctx.doc.createElement('p');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    box.className = 'aw-result';
    box.hidden = true;
    box.style.whiteSpace = 'pre-wrap';
    container.append(box);
    this.resultEl = box;
  }

  destroy(ctx: ModuleContext): void {
    this.applyReadingMode(ctx, false);
    this.applyLineFocus(ctx, false);
    this.applyLanguage(ctx, 'auto');
  }
}
