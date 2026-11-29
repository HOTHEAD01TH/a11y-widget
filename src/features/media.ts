import type { ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { debounce } from '../core/dom';
import { createHoverPreview, type HoverPreview } from '../core/hover-preview';

const FREEZE_CSS = `
html[data-a11y-freeze] *, html[data-a11y-freeze] *::before, html[data-a11y-freeze] *::after {
  animation-duration: 0.001ms !important;
  animation-delay: 0ms !important;
  animation-iteration-count: 1 !important;
  animation-play-state: paused !important;
  transition-duration: 0.001ms !important;
  transition-delay: 0ms !important;
  scroll-behavior: auto !important;
}`;

interface MediaSnapshot {
  muted: boolean;
  volume: number;
}

export class MediaModule extends BaseFeature {
  readonly id = 'media';
  readonly group = 'media' as const;
  readonly titleKey = 'section.media';

  readonly controls: ControlSpec[] = [
    { id: 'media.hideImages', group: 'media', kind: 'switch', labelKey: 'control.hideImages', default: false },
    {
      id: 'media.altOnHover',
      group: 'media',
      kind: 'switch',
      labelKey: 'control.altOnHover',
      hintKey: 'hint.altOnHover',
      default: false,
    },
    {
      id: 'media.flagMissingAlt',
      group: 'media',
      kind: 'switch',
      labelKey: 'control.flagMissingAlt',
      default: false,
    },
    {
      id: 'media.pauseAnimations',
      group: 'media',
      kind: 'switch',
      labelKey: 'control.pauseAnimations',
      default: false,
    },
    { id: 'media.mute', group: 'media', kind: 'switch', labelKey: 'control.muteMedia', default: false },
    {
      id: 'media.stopAutoplay',
      group: 'media',
      kind: 'switch',
      labelKey: 'control.stopAutoplay',
      default: false,
    },
    {
      id: 'media.hideBackgrounds',
      group: 'media',
      kind: 'switch',
      labelKey: 'control.hideBackgrounds',
      default: false,
    },
    { id: 'media.parallax', group: 'media', kind: 'switch', labelKey: 'control.parallax', default: false },
    { id: 'media.seizure', group: 'media', kind: 'switch', labelKey: 'control.seizure', default: false },
    {
      id: 'media.reduceMotion',
      group: 'media',
      kind: 'switch',
      labelKey: 'control.reduceMotion',
      default: false,
    },
  ];

  private snapshots = new WeakMap<HTMLMediaElement, MediaSnapshot>();
  private placeholders = new Map<HTMLImageElement, HTMLElement>();
  private frozenGifs = new Map<HTMLImageElement, string>();
  private observer: MutationObserver | null = null;
  private tip: HoverPreview | null = null;
  private tipListeners: (() => void)[] = [];
  private scanDebounced: (() => void) | null = null;

  override sync(ctx: ModuleContext): void {
    const seizure = ctx.isOn('media.seizure');
    const freeze = seizure || ctx.isOn('media.pauseAnimations') || ctx.isOn('media.reduceMotion');
    const mute = ctx.isOn('media.mute');
    const stopAutoplay = seizure || ctx.isOn('media.stopAutoplay');
    const hideImages = ctx.isOn('media.hideImages');
    const flagAlt = ctx.isOn('media.flagMissingAlt');
    const backgrounds = ctx.isOn('media.hideBackgrounds');
    const parallax = ctx.isOn('media.parallax');
    const altOnHover = ctx.isOn('media.altOnHover');

    let css = '';
    if (freeze) {
      css += FREEZE_CSS;
      css += `html[data-a11y-freeze] video,html[data-a11y-freeze] audio{pointer-events:auto}\n`;
    }
    if (hideImages) {
      css +=
        'html[data-a11y-hide-images] img,html[data-a11y-hide-images] picture,html[data-a11y-hide-images] video,' +
        'html[data-a11y-hide-images] canvas,html[data-a11y-hide-images] iframe{' +
        'display:none !important}\n';
      css += '[data-a11y-alt-placeholder]{display:inline-block !important;padding:.15em .4em;margin:.1em 0;' +
        'border:1px dashed currentColor;border-radius:4px;font-size:.9em;opacity:.85}\n';
    }
    if (flagAlt) {
      css += 'html[data-a11y-flag-alt] img:not([alt]){outline:5px dashed #d4351c !important;outline-offset:2px !important}\n';
      css += 'html[data-a11y-flag-alt] img:not([alt])::after{content:""}\n';
    }
    if (backgrounds) {
      css += 'html[data-a11y-hide-backgrounds] *:not(svg):not(svg *){background-image:none !important}\n';
    }
    if (parallax) {
      css += 'html[data-a11y-no-parallax] *,html[data-a11y-no-parallax] body{background-attachment:scroll !important}\n';
    }
    if (seizure) {
      css +=
        'html[data-a11y-seizure] marquee,html[data-a11y-seizure] blink,html[data-a11y-seizure] [class*="flash"],' +
        'html[data-a11y-seizure] [class*="blink"],html[data-a11y-seizure] [class*="strobe"]{display:none !important}\n';
    }
    ctx.style('media', css || null);

    ctx.attr('freeze', freeze ? 'true' : null);
    ctx.attr('hide-images', hideImages ? 'true' : null);
    ctx.attr('flag-alt', flagAlt ? 'true' : null);
    ctx.attr('hide-backgrounds', backgrounds ? 'true' : null);
    ctx.attr('no-parallax', parallax ? 'true' : null);
    ctx.attr('seizure', seizure ? 'true' : null);
    ctx.attr('reduce-motion', ctx.isOn('media.reduceMotion') ? 'true' : null);

    this.attachAltTip(ctx, altOnHover);
    this.scan(ctx, { hideImages, mute, stopAutoplay, freeze });
    this.watchDom(ctx, hideImages || mute || stopAutoplay);
  }

  private scan(
    ctx: ModuleContext,
    flags: { hideImages: boolean; mute: boolean; stopAutoplay: boolean; freeze: boolean },
  ): void {
    const doc = ctx.doc;
    if (!doc.body) return;

    if (flags.hideImages) {
      for (const img of Array.from(doc.images)) {
        if (this.placeholders.has(img)) continue;
        const alt = (img.getAttribute('alt') ?? '').trim();
        const name = alt || altFromSrc(img.getAttribute('src') ?? '');
        const span = doc.createElement('span');
        span.setAttribute('data-a11y-alt-placeholder', '');
        span.setAttribute('role', 'img');
        span.setAttribute('aria-label', name || 'Image');
        span.textContent = name ? `[${name}]` : '[Image]';
        img.setAttribute('data-a11y-img-hidden', '');
        img.insertAdjacentElement('afterend', span);
        this.placeholders.set(img, span);
      }
    } else {
      for (const [img, span] of Array.from(this.placeholders.entries())) {
        span.remove();
        img.removeAttribute('data-a11y-img-hidden');
        this.placeholders.delete(img);
      }
    }

    for (const media of Array.from(doc.querySelectorAll<HTMLMediaElement>('video, audio'))) {
      if (!this.snapshots.has(media)) {
        this.snapshots.set(media, { muted: media.muted, volume: media.volume });
      }
      if (flags.mute) {
        try {
          media.muted = true;
        } catch {
          /* ignore */
        }
      } else {
        const snapshot = this.snapshots.get(media);
        if (snapshot) {
          try {
            media.muted = snapshot.muted;
          } catch {
            /* ignore */
          }
        }
      }
      if (flags.stopAutoplay && (media.autoplay || !media.paused)) {
        try {
          media.autoplay = false;
          media.pause();
        } catch {
          /* ignore */
        }
      }
      if (flags.freeze) {
        try {
          if (!media.paused) media.pause();
        } catch {
          /* ignore */
        }
      }
    }

    // Animated GIFs: bake the current frame so they stop cycling.
    for (const img of Array.from(doc.images)) {
      const isGif = /\.gif(\?|#|$)/i.test(img.src) || img.src.startsWith('data:image/gif');
      if (!isGif) continue;
      if (flags.freeze) this.freezeGif(img);
      else {
        const original = this.frozenGifs.get(img);
        if (original) {
          img.src = original;
          this.frozenGifs.delete(img);
        }
      }
    }
  }

  private restoreMedia(ctx: ModuleContext): void {
    for (const media of Array.from(ctx.doc.querySelectorAll<HTMLMediaElement>('video, audio'))) {
      const snapshot = this.snapshots.get(media);
      if (!snapshot) continue;
      try {
        media.muted = snapshot.muted;
        media.volume = snapshot.volume;
      } catch {
        /* ignore */
      }
      this.snapshots.delete(media);
    }
    for (const [img, span] of Array.from(this.placeholders.entries())) {
      span.remove();
      img.removeAttribute('data-a11y-img-hidden');
      this.placeholders.delete(img);
    }
    for (const [img, src] of Array.from(this.frozenGifs.entries())) {
      img.src = src;
      this.frozenGifs.delete(img);
    }
  }

  private watchDom(ctx: ModuleContext, active: boolean): void {
    if (!active || !ctx.capabilities.mutationObserver) {
      this.observer?.disconnect();
      this.observer = null;
      this.scanDebounced = null;
      return;
    }
    if (this.observer) return;
    if (!this.scanDebounced) {
      this.scanDebounced = debounce(() => {
        this.scan(ctx, {
          hideImages: ctx.isOn('media.hideImages'),
          mute: ctx.isOn('media.mute'),
          stopAutoplay: ctx.isOn('media.stopAutoplay') || ctx.isOn('media.seizure'),
          freeze: ctx.isOn('media.pauseAnimations') || ctx.isOn('media.seizure') || ctx.isOn('media.reduceMotion'),
        });
      }, 250);
    }
    const run = this.scanDebounced;
    const Observer = (ctx.win as Window & { MutationObserver?: typeof MutationObserver }).MutationObserver;
    if (!Observer || !ctx.doc.body) return;
    this.observer = new Observer(() => run());
    this.observer.observe(ctx.doc.body, { childList: true, subtree: true });
    ctx.onDestroy(() => {
      this.observer?.disconnect();
      this.observer = null;
    });
  }

  private attachAltTip(ctx: ModuleContext, enabled: boolean): void {
    if (!enabled) {
      for (const off of this.tipListeners.splice(0)) off();
      this.tip?.destroy();
      this.tip = null;
      ctx.element('alt-tip', null);
      return;
    }
    if (this.tip) return;
    const preview = createHoverPreview(
      ctx.doc,
      'position:fixed;z-index:2147483001;display:none;max-width:40ch;padding:.4em .6em;border-radius:8px;' +
        'background:#111;color:#fff;font:500 15px/1.4 system-ui,sans-serif;border:1px solid #fff;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.4);overflow-wrap:anywhere',
    );
    preview.el.setAttribute('data-a11y-alt-tip', '');
    this.tip = preview;
    ctx.element('alt-tip', preview.el);

    const imageOf = (target: EventTarget | null): HTMLImageElement | null => {
      if (!(target instanceof Element) || preview.el.contains(target)) return null;
      if (target.closest('[data-a11y-widget-host]')) return null;
      if (target instanceof HTMLImageElement) return target;
      // Keyboard focus lands on the link or button that wraps a single image.
      if (target.matches('a, button, figure') && target.querySelectorAll('img').length === 1) {
        return target.querySelector('img');
      }
      return null;
    };

    const show = (event: Event) => {
      const img = imageOf(event.target);
      if (!img) return;
      const alt = img.getAttribute('alt');
      const text = alt?.trim() || `[${altFromSrc(img.getAttribute('src') ?? img.src)}]`;
      if (!text || text === '[]') return;
      preview.reveal(img, text, (el) => {
        const rect = img.getBoundingClientRect();
        // Overlap the image's bottom edge so the pointer can move onto the
        // tip without crossing a gap (1.4.13 Hoverable).
        const left = Math.max(8, Math.min(rect.left, ctx.win.innerWidth - 260));
        const top = Math.max(8, rect.bottom - 8);
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
      });
    };
    const out = (event: Event, kind: 'pointer' | 'focus') => {
      const related = (event as MouseEvent).relatedTarget;
      const img = imageOf(event.target) ?? (event.target instanceof Element ? event.target : null);
      preview.leave(img, related, kind);
    };
    const onScroll = () => preview.hide();
    const onPointerOut = (event: Event) => out(event, 'pointer');
    const onFocusOut = (event: Event) => out(event, 'focus');
    ctx.doc.addEventListener('mouseover', show);
    ctx.doc.addEventListener('mouseout', onPointerOut);
    ctx.doc.addEventListener('focusin', show);
    ctx.doc.addEventListener('focusout', onFocusOut);
    ctx.doc.addEventListener('scroll', onScroll, { passive: true });
    this.tipListeners = [
      () => ctx.doc.removeEventListener('mouseover', show),
      () => ctx.doc.removeEventListener('mouseout', onPointerOut),
      () => ctx.doc.removeEventListener('focusin', show),
      () => ctx.doc.removeEventListener('focusout', onFocusOut),
      () => ctx.doc.removeEventListener('scroll', onScroll),
    ];
    ctx.onDestroy(() => this.attachAltTip(ctx, false));
  }

  destroy(ctx: ModuleContext): void {
    this.attachAltTip(ctx, false);
    this.observer?.disconnect();
    this.observer = null;
    this.restoreMedia(ctx);
  }

  /**
   * Integrator hooks for their own media: the widget never invents captions or
   * audio description. Buttons only appear when a hook is configured.
   */
  render(container: HTMLElement, ctx: ModuleContext): void {
    const hooks = ctx.option('mediaHooks');
    const entries = [
      ['audioDescription', 'control.audioDescription'],
      ['captions', 'control.captions'],
      ['transcript', 'control.transcript'],
    ] as const;
    const available = entries.filter(([key]) => typeof hooks[key] === 'function');
    if (available.length === 0) return;

    const row = ctx.doc.createElement('div');
    row.className = 'aw-button-row';
    for (const [key, labelKey] of available) {
      const button = ctx.doc.createElement('button');
      button.type = 'button';
      button.className = 'aw-btn aw-btn-quiet';
      button.textContent = ctx.t(labelKey);
      button.addEventListener('click', () => {
        try {
          hooks[key]?.();
        } catch {
          /* an integrator hook must not break the panel */
        }
      });
      row.append(button);
    }
    container.append(row);
  }

  /** Freeze animated GIFs by baking the current frame into a PNG. */
  freezeGif(img: HTMLImageElement): boolean {
    if (this.frozenGifs.has(img)) return true;
    try {
      if (!img.complete || !img.naturalWidth) return false;
      const canvas = img.ownerDocument.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) return false;
      context.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL('image/png');
      this.frozenGifs.set(img, img.src);
      img.src = dataUrl;
      return true;
    } catch {
      // Cross-origin images taint the canvas: leave the GIF running.
      return false;
    }
  }
}

function altFromSrc(src: string): string {
  try {
    const clean = src.split('?')[0].split('#')[0];
    const file = clean.split('/').pop() ?? '';
    return file
      .replace(/\.(png|jpe?g|gif|webp|avif|svg)$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  } catch {
    return '';
  }
}
