import type { ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { rafThrottle } from '../core/dom';

const CURSOR_SIZES: Record<string, number> = { default: 0, small: 24, medium: 34, large: 48 };

function cursorDataUrl(colour: string, size: number): string {
  const stroke = colour === 'white' ? '#000' : '#fff';
  const scale = Math.max(1, size / 24);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">` +
    `<path d="M4 2.5 20 12l-7.2 1.4L9 21.5z" fill="${colour === 'white' ? '#fff' : '#000'}" ` +
    `stroke="${stroke}" stroke-width="${2 / scale}" stroke-linejoin="round"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

interface OverlayHandle {
  el: HTMLElement;
  off: () => void;
}

export class MotorModule extends BaseFeature {
  readonly id = 'motor';
  readonly group = 'motor' as const;
  readonly titleKey = 'section.motor';

  readonly controls: ControlSpec[] = [
    {
      id: 'motor.cursorSize',
      group: 'motor',
      kind: 'select',
      labelKey: 'control.cursorSize',
      default: 'default',
      options: [
        { value: 'default', labelKey: 'cursor.default' },
        { value: 'small', labelKey: 'cursor.small' },
        { value: 'medium', labelKey: 'cursor.medium' },
        { value: 'large', labelKey: 'cursor.large' },
      ],
    },
    {
      id: 'motor.cursorColour',
      group: 'motor',
      kind: 'buttons',
      labelKey: 'control.cursorColour',
      default: 'black',
      options: [
        { value: 'black', labelKey: 'cursorColour.black' },
        { value: 'white', labelKey: 'cursorColour.white' },
      ],
    },
    {
      id: 'motor.cursorHighlight',
      group: 'motor',
      kind: 'switch',
      labelKey: 'control.cursorHighlight',
      default: false,
    },
    { id: 'motor.readingGuide', group: 'motor', kind: 'switch', labelKey: 'control.readingGuide', default: false },
    { id: 'motor.readingMask', group: 'motor', kind: 'switch', labelKey: 'control.readingMask', default: false },
    { id: 'motor.clickGuard', group: 'motor', kind: 'switch', labelKey: 'control.clickGuard', default: false },
    {
      id: 'motor.targets',
      group: 'motor',
      kind: 'switch',
      labelKey: 'control.enlargeTargets',
      default: false,
    },
    {
      id: 'motor.spacing',
      group: 'motor',
      kind: 'switch',
      labelKey: 'control.controlSpacing',
      default: false,
    },
    {
      id: 'motor.hoverMenus',
      group: 'motor',
      kind: 'switch',
      labelKey: 'control.disableHoverMenus',
      hintKey: 'hint.disableHoverMenus',
      default: false,
    },
    {
      id: 'motor.voice',
      group: 'motor',
      kind: 'switch',
      labelKey: 'control.voiceControl',
      default: false,
      supports: () => typeof window !== 'undefined' && Boolean(
        (window as unknown as Record<string, unknown>).SpeechRecognition ||
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition,
      ),
    },
    {
      id: 'motor.keyboard',
      group: 'motor',
      kind: 'switch',
      labelKey: 'control.virtualKeyboard',
      default: false,
    },
  ];

  private cursorRing: OverlayHandle | null = null;
  private guide: OverlayHandle | null = null;
  private mask: OverlayHandle | null = null;
  private clickGuardOff: (() => void) | null = null;
  private keyboardEl: HTMLElement | null = null;
  private keyboardCleanup: (() => void) | null = null;
  private voice: { stop: () => void } | null = null;
  private voiceLoading = false;

  override sync(ctx: ModuleContext): void {
    const sizeKey = String(ctx.get('motor.cursorSize') ?? 'default');
    const size = CURSOR_SIZES[sizeKey] ?? 0;
    const colour = String(ctx.get('motor.cursorColour') ?? 'black') === 'white' ? 'white' : 'black';
    const guide = ctx.isOn('motor.readingGuide');
    const mask = ctx.isOn('motor.readingMask');

    let css = '';
    if (size > 0) {
      const url = cursorDataUrl(colour, size);
      const hotX = Math.round(size * 0.17);
      const hotY = Math.round(size * 0.1);
      css +=
        `html[data-a11y-cursor] body,html[data-a11y-cursor] body *{cursor:${url} ${hotX} ${hotY},auto !important}\n`;
      css += `html[data-a11y-cursor] a,html[data-a11y-cursor] button,html[data-a11y-cursor] [role="button"]{cursor:${url} ${hotX} ${hotY},pointer !important}\n`;
    }
    if (ctx.isOn('motor.targets')) {
      css +=
        'html[data-a11y-targets] :where(a[href],button,summary,[role="button"],[role="link"]){' +
        'min-height:44px !important;min-width:44px !important;padding-block:.4em !important;' +
        'display:inline-flex !important;align-items:center !important;justify-content:center !important}\n';
      css +=
        'html[data-a11y-targets] :where(input,select,textarea){min-height:44px !important;min-width:44px !important}\n';
    }
    if (ctx.isOn('motor.spacing')) {
      css +=
        'html[data-a11y-spacing] :where(a[href],button,input,select,textarea,[role="button"],summary){' +
        'margin-block:.45em !important;margin-inline:.3em !important}\n';
      css += 'html[data-a11y-spacing] :where(p,li){margin-block:1.1em !important}\n';
    }
    if (ctx.isOn('motor.hoverMenus')) {
      css +=
        'html[data-a11y-hover-menus] :where(li,[role="menuitem"],[aria-haspopup]):focus-within > :where(ul,ol,[role="menu"],[class*="menu"],[class*="dropdown"],[class*="submenu"]){' +
        'display:block !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important}\n';
      css +=
        'html[data-a11y-hover-menus] :where([aria-haspopup="true"]):focus + :where([role="menu"],[class*="menu"],[class*="dropdown"]){' +
        'display:block !important;visibility:visible !important;opacity:1 !important}\n';
    }
    ctx.style('motor', css || null);

    ctx.attr('cursor', size > 0 ? `${sizeKey}-${colour}` : null);
    ctx.attr('targets', ctx.isOn('motor.targets') ? 'true' : null);
    ctx.attr('spacing', ctx.isOn('motor.spacing') ? 'true' : null);
    ctx.attr('hover-menus', ctx.isOn('motor.hoverMenus') ? 'true' : null);

    this.toggleRing(ctx, ctx.isOn('motor.cursorHighlight'));
    this.toggleGuide(ctx, guide);
    this.toggleMask(ctx, mask);
    this.toggleClickGuard(ctx, ctx.isOn('motor.clickGuard'));
    this.toggleKeyboard(ctx, ctx.isOn('motor.keyboard'));
    void this.toggleVoice(ctx, ctx.isOn('motor.voice'));
  }

  private toggleRing(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.cursorRing?.off();
      this.cursorRing?.el.remove();
      this.cursorRing = null;
      return;
    }
    if (this.cursorRing) return;
    const el = ctx.doc.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:absolute;left:0;top:0;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;' +
      'border:3px solid #ffdd00;box-shadow:0 0 0 2px #000,0 0 14px rgba(0,0,0,.5);pointer-events:none;' +
      'z-index:2147483002;display:none';
    const move = rafThrottle(ctx.win, (x: number, y: number) => {
      el.style.display = 'block';
      el.style.transform = `translate(${x + ctx.win.scrollX}px, ${y + ctx.win.scrollY}px)`;
    });
    const onMove = (event: PointerEvent) => move(event.clientX, event.clientY);
    const onLeave = () => {
      el.style.display = 'none';
    };
    ctx.doc.addEventListener('pointermove', onMove, { passive: true });
    ctx.doc.addEventListener('pointerleave', onLeave, { passive: true });
    ctx.element('cursor-ring', el);
    this.cursorRing = {
      el,
      off: () => {
        ctx.doc.removeEventListener('pointermove', onMove);
        ctx.doc.removeEventListener('pointerleave', onLeave);
      },
    };
  }

  private toggleGuide(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.guide?.off();
      this.guide?.el.remove();
      this.guide = null;
      return;
    }
    if (this.guide) return;
    const el = ctx.doc.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:absolute;left:0;right:0;height:0;border-top:3px solid #ffdd00;' +
      'box-shadow:0 -2px 0 #000,0 2px 0 #000;pointer-events:none;z-index:2147483002;display:none';
    const move = rafThrottle(ctx.win, (x: number, y: number) => {
      void x;
      el.style.display = 'block';
      el.style.top = `${y + ctx.win.scrollY}px`;
    });
    const onMove = (event: PointerEvent) => move(event.clientX, event.clientY);
    ctx.doc.addEventListener('pointermove', onMove, { passive: true });
    ctx.element('reading-guide', el);
    this.guide = {
      el,
      off: () => ctx.doc.removeEventListener('pointermove', onMove),
    };
  }

  private toggleMask(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.mask?.off();
      this.mask?.el.remove();
      this.mask = null;
      return;
    }
    if (this.mask) return;
    const el = ctx.doc.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:absolute;left:0;right:0;height:120px;transform:translateY(-50%);pointer-events:none;' +
      'box-shadow:0 0 0 9999px rgba(0,0,0,0.62);z-index:2147483002;display:none';
    const move = rafThrottle(ctx.win, (x: number, y: number) => {
      void x;
      el.style.display = 'block';
      el.style.top = `${y + ctx.win.scrollY}px`;
    });
    const onMove = (event: PointerEvent) => move(event.clientX, event.clientY);
    ctx.doc.addEventListener('pointermove', onMove, { passive: true });
    ctx.element('reading-mask', el);
    this.mask = {
      el,
      off: () => ctx.doc.removeEventListener('pointermove', onMove),
    };
  }

  private toggleClickGuard(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.clickGuardOff?.();
      this.clickGuardOff = null;
      return;
    }
    if (this.clickGuardOff) return;
    let downX = 0;
    let downY = 0;
    let downAt = 0;
    const onDown = (event: PointerEvent) => {
      downX = event.clientX;
      downY = event.clientY;
      downAt = Date.now();
    };
    const onClick = (event: MouseEvent) => {
      const moved = Math.hypot(event.clientX - downX, event.clientY - downY);
      const elapsed = Date.now() - downAt;
      // A tremor drag (>12px) or a very short tap is treated as accidental.
      if (moved > 12 || (elapsed > 0 && elapsed < 60 && event.detail > 1)) {
        event.preventDefault();
        event.stopPropagation();
        ctx.announce(ctx.t('common.bestEffort'));
      }
    };
    ctx.doc.addEventListener('pointerdown', onDown, { passive: true, capture: true });
    ctx.doc.addEventListener('click', onClick, true);
    this.clickGuardOff = () => {
      ctx.doc.removeEventListener('pointerdown', onDown, true);
      ctx.doc.removeEventListener('click', onClick, true);
    };
    ctx.onDestroy(() => this.toggleClickGuard(ctx, false));
  }

  private toggleKeyboard(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.keyboardCleanup?.();
      this.keyboardCleanup = null;
      this.keyboardEl?.remove();
      this.keyboardEl = null;
      return;
    }
    if (this.keyboardEl) return;

    const lastField = { current: ctx.doc.activeElement as HTMLElement | null };
    const remember = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement) lastField.current = target;
    };
    ctx.doc.addEventListener('focusin', remember, { passive: true });

    const rows: string[][] = [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '?'],
    ];

    const el = ctx.doc.createElement('div');
    el.setAttribute('data-a11y-keyboard', '');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', ctx.t('control.virtualKeyboard'));
    el.style.cssText =
      'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483003;' +
      'display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:14px;background:#111;' +
      'border:2px solid #fff;box-shadow:0 12px 40px rgba(0,0,0,.5);max-width:min(96vw,720px)';

    const insert = (text: string) => {
      const field = lastField.current;
      if (!field) return;
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.focus();
        const start = field.selectionStart ?? field.value.length;
        const end = field.selectionEnd ?? start;
        field.setRangeText(text, start, end, 'end');
        field.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (field.isContentEditable) {
        field.focus();
        try {
          ctx.doc.execCommand('insertText', false, text);
        } catch {
          /* ignore */
        }
      }
    };

    const keyButton = (label: string, action: string, minWidth = '2.2rem') => {
      const button = ctx.doc.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.style.cssText =
        `min-width:${minWidth};min-height:2.4rem;padding:0 .45rem;border-radius:8px;border:1px solid #555;` +
        'background:#242424;color:#fff;font:600 1rem/1 system-ui,sans-serif;cursor:pointer';
      button.addEventListener('mousedown', (event) => event.preventDefault());
      button.addEventListener('click', () => {
        if (action === 'backspace') insert('\b');
        else if (action === 'enter') insert('\n');
        else if (action === 'space') insert(' ');
        else if (action === 'tab') insert('\t');
        else insert(action);
      });
      return button;
    };

    // Backspace needs real deletion semantics.
    const backspace = keyButton('⌫', 'backspace', '3.2rem');
    backspace.addEventListener(
      'click',
      () => {
        const field = lastField.current;
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
          const end = field.selectionEnd ?? field.value.length;
          const start = field.selectionStart ?? end;
          if (end > start) field.setRangeText('', start, end, 'end');
          else if (end > 0) field.setRangeText('', end - 1, end, 'end');
          field.dispatchEvent(new Event('input', { bubbles: true }));
        }
      },
      true,
    );

    for (const row of rows) {
      const rowEl = ctx.doc.createElement('div');
      rowEl.style.cssText = 'display:flex;gap:6px;justify-content:center;flex-wrap:wrap';
      for (const key of row) rowEl.append(keyButton(key, key));
      el.append(rowEl);
    }
    const bottom = ctx.doc.createElement('div');
    bottom.style.cssText = 'display:flex;gap:6px;justify-content:center;flex-wrap:wrap';
    bottom.append(keyButton('space', 'space', '8rem'), keyButton('⏎', 'enter'), backspace);
    el.append(bottom);
    el.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') return;
      event.stopPropagation();
    });

    ctx.doc.body.appendChild(el);
    this.keyboardEl = el;
    this.keyboardCleanup = () => ctx.doc.removeEventListener('focusin', remember);
    ctx.onDestroy(() => this.toggleKeyboard(ctx, false));
  }

  private async toggleVoice(ctx: ModuleContext, on: boolean): Promise<void> {
    if (!on) {
      this.voice?.stop();
      this.voice = null;
      ctx.attr('voice-status', null);
      return;
    }
    if (this.voice || this.voiceLoading) return;
    this.voiceLoading = true;
    try {
      const mod = await import('./voice');
      if (!this.voice) {
        this.voice = mod.startVoiceControl(ctx);
      }
    } catch {
      ctx.announce(ctx.t('announce.voiceUnsupported'), true);
      return;
    } finally {
      this.voiceLoading = false;
    }
  }

  destroy(ctx: ModuleContext): void {
    this.toggleRing(ctx, false);
    this.toggleGuide(ctx, false);
    this.toggleMask(ctx, false);
    this.toggleClickGuard(ctx, false);
    this.toggleKeyboard(ctx, false);
    void this.toggleVoice(ctx, false);
  }
}
