import type { ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { rafThrottle } from '../core/dom';
import { createHoverPreview, type HoverPreview } from '../core/hover-preview';

const TEXT_TARGETS =
  ':where(p, li, dt, dd, td, th, blockquote, figcaption, label, button, input, textarea, select, summary)';

const FONT_FACE_READABLE = 'A11yWidgetReadable';
const FONT_FACE_DYSLEXIA = 'A11yWidgetDyslexia';

export class TextModule extends BaseFeature {
  readonly id = 'text';
  readonly group = 'vision' as const;
  readonly titleKey = 'section.text';

  readonly controls: ControlSpec[] = [
    {
      id: 'text.size',
      group: 'vision',
      kind: 'range',
      labelKey: 'control.textSize',
      default: 100,
      min: 75,
      max: 200,
      step: 5,
      unit: '%',
    },
    {
      id: 'text.lineHeight',
      group: 'vision',
      kind: 'range',
      labelKey: 'control.lineHeight',
      default: 100,
      min: 75,
      max: 200,
      step: 5,
      unit: '%',
    },
    {
      id: 'text.letterSpacing',
      group: 'vision',
      kind: 'range',
      labelKey: 'control.letterSpacing',
      default: 0,
      min: 0,
      max: 30,
      step: 1,
      unit: 'em',
    },
    {
      id: 'text.wordSpacing',
      group: 'vision',
      kind: 'range',
      labelKey: 'control.wordSpacing',
      default: 0,
      min: 0,
      max: 50,
      step: 5,
      unit: 'em',
    },
    {
      id: 'text.align',
      group: 'vision',
      kind: 'select',
      labelKey: 'control.align',
      default: 'default',
      options: [
        { value: 'default', labelKey: 'align.default' },
        { value: 'left', labelKey: 'align.left' },
        { value: 'center', labelKey: 'align.center' },
        { value: 'right', labelKey: 'align.right' },
        { value: 'justify', labelKey: 'align.justify' },
      ],
    },
    {
      id: 'text.readableFont',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.readableFont',
      default: false,
    },
    {
      id: 'text.dyslexiaFont',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.dyslexiaFont',
      hintKey: 'hint.dyslexiaFont',
      default: false,
    },
    { id: 'text.bold', group: 'vision', kind: 'switch', labelKey: 'control.bold', default: false },
    {
      id: 'text.underlineLinks',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.underlineLinks',
      default: false,
    },
    {
      id: 'text.highlightLinks',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.highlightLinks',
      default: false,
    },
    {
      id: 'text.highlightHeadings',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.highlightHeadings',
      default: false,
    },
    {
      id: 'text.highlightFocus',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.highlightFocus',
      default: false,
    },
    {
      id: 'text.magnifier',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.magnifier',
      hintKey: 'hint.magnifier',
      default: false,
    },
  ];

  private magnifier: HoverPreview | null = null;
  private magnifierListeners: (() => void)[] = [];

  override sync(ctx: ModuleContext): void {
    // Fonts are mutually exclusive; the most specific choice wins.
    if (ctx.isOn('text.dyslexiaFont') && ctx.isOn('text.readableFont')) {
      ctx.set('text.readableFont', false);
    }

    const size = Number(ctx.get('text.size')) || 100;
    const lineHeight = Number(ctx.get('text.lineHeight')) || 100;
    const letterSpacing = Number(ctx.get('text.letterSpacing')) || 0;
    const wordSpacing = Number(ctx.get('text.wordSpacing')) || 0;
    const align = String(ctx.get('text.align') ?? 'default');

    let css = '';

    if (size !== 100) {
      const factor = size / 100;
      css += `html[data-a11y-text-size]{font-size:${size}% !important}\n`;
      css += `html[data-a11y-text-size] ${TEXT_TARGETS}{font-size:${(factor * 100).toFixed(1)}% !important}\n`;
      css += `html[data-a11y-text-size] :where(input,textarea,select,button){font-size:${Math.max(factor, 1).toFixed(2)}em !important}\n`;
    }

    if (lineHeight !== 100) {
      css += `html[data-a11y-text-lineheight] :where(p,li,dt,dd,td,th,blockquote,figcaption,div,span,a,label,button,summary){line-height:${((lineHeight / 100) * 1.5).toFixed(2)} !important}\n`;
    }

    if (letterSpacing > 0) {
      css += `html[data-a11y-text-letterspacing] *:not(script):not(style){letter-spacing:${(letterSpacing / 100).toFixed(2)}em !important}\n`;
    }

    if (wordSpacing > 0) {
      css += `html[data-a11y-text-wordspacing] *:not(script):not(style){word-spacing:${(wordSpacing / 100).toFixed(2)}em !important}\n`;
    }

    if (align !== 'default') {
      css += `html[data-a11y-text-align] :where(p,li,dt,dd,td,th,blockquote,figcaption,h1,h2,h3,h4,h5,h6,div){text-align:${align} !important}\n`;
    }

    if (ctx.isOn('text.bold')) {
      css += `html[data-a11y-text-bold] :where(p,li,dt,dd,td,th,blockquote,figcaption,span,a,label,button,summary,em,strong){font-weight:700 !important}\n`;
    }

    if (ctx.isOn('text.underlineLinks')) {
      css += `html[data-a11y-text-underline] :where(a, a *){text-decoration:underline !important;text-underline-offset:0.18em !important}\n`;
    }

    if (ctx.isOn('text.highlightLinks')) {
      css +=
        `html[data-a11y-text-highlight-links] :where(a, a *){background-color:#ffdd00 !important;color:#000 !important;` +
        `outline:2px solid #000 !important;box-shadow:none !important;text-decoration:underline !important}\n`;
    }

    if (ctx.isOn('text.highlightHeadings')) {
      css +=
        `html[data-a11y-text-highlight-headings] :where(h1,h2,h3,h4,h5,h6,[role="heading"]){` +
        `background-color:rgba(255,221,0,0.35) !important;box-shadow:0 0 0 2px rgba(0,0,0,0.35) !important;border-radius:2px}\n`;
    }

    if (ctx.isOn('text.highlightFocus')) {
      css +=
        `html[data-a11y-text-highlight-focus] :where(a,button,input,select,textarea,summary,[tabindex]):focus,` +
        `html[data-a11y-text-highlight-focus] :where(a,button,input,select,textarea,summary,[tabindex]):focus-visible{` +
        `outline:4px solid #ffbf47 !important;outline-offset:3px !important;background-color:rgba(255,191,71,0.18) !important}\n`;
    }

    const { fontUrls, nonce } = { fontUrls: ctx.option('fontUrls'), nonce: ctx.option('nonce') };
    void nonce;

    if (ctx.isOn('text.readableFont') || ctx.isOn('text.dyslexiaFont')) {
      const dyslexia = ctx.isOn('text.dyslexiaFont');
      const family = dyslexia
        ? `'${FONT_FACE_DYSLEXIA}','OpenDyslexic','Comic Sans MS','Trebuchet MS',Verdana,sans-serif`
        : `'${FONT_FACE_READABLE}','Atkinson Hyperlegible',Verdana,Tahoma,system-ui,sans-serif`;
      const url = dyslexia ? fontUrls.dyslexia : fontUrls.readable;
      if (url) {
        css +=
          `@font-face{font-family:'${dyslexia ? FONT_FACE_DYSLEXIA : FONT_FACE_READABLE}';` +
          `src:url('${url.replace(/'/g, "%27")}') format('woff2');font-display:swap;}\n`;
      }
      css +=
        `html[data-a11y-font="${dyslexia ? 'dyslexia' : 'readable'}"] body,` +
        `html[data-a11y-font="${dyslexia ? 'dyslexia' : 'readable'}"] body *:not(code):not(pre):not(kbd):not(samp):not(svg *):not(i):not(.fa):not([class*="icon"])` +
        `{font-family:${family} !important}\n`;
    }

    ctx.style('text', css || null);

    ctx.attr('text-size', size !== 100 ? String(size) : null);
    ctx.attr('text-lineheight', lineHeight !== 100 ? String(lineHeight) : null);
    ctx.attr('text-letterspacing', letterSpacing > 0 ? String(letterSpacing) : null);
    ctx.attr('text-wordspacing', wordSpacing > 0 ? String(wordSpacing) : null);
    ctx.attr('text-align', align !== 'default' ? align : null);
    ctx.attr('text-bold', ctx.isOn('text.bold') ? '' : null);
    ctx.attr('text-underline', ctx.isOn('text.underlineLinks') ? '' : null);
    ctx.attr('text-highlight-links', ctx.isOn('text.highlightLinks') ? '' : null);
    ctx.attr(
      'text-highlight-headings',
      ctx.isOn('text.highlightHeadings') ? '' : null,
    );
    ctx.attr('text-highlight-focus', ctx.isOn('text.highlightFocus') ? '' : null);
    ctx.attr(
      'font',
      ctx.isOn('text.dyslexiaFont') ? 'dyslexia' : ctx.isOn('text.readableFont') ? 'readable' : null,
    );

    this.applyMagnifier(ctx);
  }

  private applyMagnifier(ctx: ModuleContext): void {
    if (!ctx.isOn('text.magnifier')) {
      this.teardownMagnifier(ctx);
      return;
    }
    if (this.magnifier) return;

    const doc = ctx.doc;
    const preview = createHoverPreview(
      doc,
      'position:fixed;z-index:2147483001;max-width:min(38ch, 70vw);padding:.45em .6em;' +
        'border-radius:10px;background:#111;color:#fff;font:600 clamp(18px,1.4vw,28px)/1.35 system-ui,sans-serif;' +
        'box-shadow:0 10px 30px rgba(0,0,0,.45);display:none;overflow-wrap:anywhere;' +
        'border:2px solid #fff;',
    );
    preview.el.setAttribute('data-a11y-magnifier', '');
    this.magnifier = preview;
    ctx.element('magnifier', preview.el);

    const position = rafThrottle(ctx.win, (x: number, y: number) => {
      const viewportW = ctx.win.innerWidth;
      const viewportH = ctx.win.innerHeight;
      const rect = preview.el.getBoundingClientRect();
      let left = x + 16;
      let top = y + 18;
      if (left + rect.width > viewportW - 8) left = Math.max(8, x - rect.width - 16);
      if (top + rect.height > viewportH - 8) top = Math.max(8, y - rect.height - 18);
      preview.el.style.left = `${left}px`;
      preview.el.style.top = `${top}px`;
    });

    const show = (target: EventTarget | null, point?: { x: number; y: number }) => {
      if (!(target instanceof Element) || preview.el.contains(target)) return;
      if (target.closest('[data-a11y-widget-host]')) return;
      const block = target.closest(
        'p, li, h1, h2, h3, h4, h5, h6, a, button, label, td, th, dd, dt, blockquote, figcaption, summary',
      );
      const source = block ?? target;
      const raw = source.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      if (raw.length < 2) return;
      const text = raw.length > 260 ? `${raw.slice(0, 260)}…` : raw;
      const rect = source.getBoundingClientRect();
      const x = point?.x ?? rect.left + Math.min(rect.width / 2, 80);
      const y = point?.y ?? rect.bottom;
      preview.reveal(source, text, () => position(x, y));
    };

    const onPointer = (event: Event) => {
      const mouse = event as MouseEvent;
      show(event.target, { x: mouse.clientX, y: mouse.clientY });
    };
    const onFocus = (event: Event) => show(event.target);
    const onPointerLeave = (event: Event) => {
      const mouse = event as MouseEvent;
      preview.leave(event.target, mouse.relatedTarget, 'pointer');
    };
    const onFocusLeave = (event: Event) => {
      const focus = event as FocusEvent;
      preview.leave(event.target, focus.relatedTarget, 'focus');
    };

    const onScroll = () => preview.hide();
    doc.addEventListener('mouseover', onPointer);
    doc.addEventListener('mouseout', onPointerLeave);
    doc.addEventListener('focusin', onFocus);
    doc.addEventListener('focusout', onFocusLeave);
    ctx.win.addEventListener('scroll', onScroll, { passive: true });

    this.magnifierListeners = [
      () => doc.removeEventListener('mouseover', onPointer),
      () => doc.removeEventListener('mouseout', onPointerLeave),
      () => doc.removeEventListener('focusin', onFocus),
      () => doc.removeEventListener('focusout', onFocusLeave),
      () => ctx.win.removeEventListener('scroll', onScroll),
    ];
    ctx.onDestroy(() => this.teardownMagnifier(ctx));
  }

  private teardownMagnifier(ctx: ModuleContext): void {
    for (const off of this.magnifierListeners.splice(0)) off();
    this.magnifier?.destroy();
    this.magnifier = null;
    ctx.element('magnifier', null);
  }
}
