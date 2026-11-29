import type { ActionSpec, ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { textBlocks } from './helpers';
import { setHtml } from '../core/dom';

interface SpeechState {
  queue: HTMLElement[];
  index: number;
  current: SpeechSynthesisUtterance | null;
  paused: boolean;
  active: boolean;
}

/**
 * Text-to-speech reader. Off by default and never auto-starts, so it cannot
 * talk over NVDA/JAWS/VoiceOver unless the user asks for it.
 * Word highlighting uses Range rectangles, so the page DOM is never rewritten.
 */
export class SpeechModule extends BaseFeature {
  readonly id = 'speech';
  readonly group = 'speech' as const;
  readonly titleKey = 'section.speech';

  readonly controls: ControlSpec[] = [
    {
      id: 'speech.readHover',
      group: 'speech',
      kind: 'switch',
      labelKey: 'control.readHover',
      default: false,
      hidden: true,
    },
    {
      id: 'speech.rate',
      group: 'speech',
      kind: 'range',
      labelKey: 'control.speed',
      default: 1,
      min: 0.5,
      max: 2,
      step: 0.1,
      hidden: true,
    },
    {
      id: 'speech.pitch',
      group: 'speech',
      kind: 'range',
      labelKey: 'control.pitch',
      default: 1,
      min: 0,
      max: 2,
      step: 0.1,
      hidden: true,
    },
    {
      id: 'speech.voice',
      group: 'speech',
      kind: 'select',
      labelKey: 'control.voice',
      default: '',
      options: [],
      hidden: true,
    },
  ];

  readonly actions: ActionSpec[] = [
    { id: 'speech.readPage', group: 'speech', labelKey: 'control.readPage', hidden: true, run: (ctx) => this.readPage(ctx) },
    {
      id: 'speech.readSelection',
      group: 'speech',
      labelKey: 'control.readSelection',
      hidden: true,
      run: (ctx) => this.readSelection(ctx),
    },
    { id: 'speech.pause', group: 'speech', labelKey: 'control.pauseSpeech', hidden: true, run: (ctx) => this.pause(ctx) },
    { id: 'speech.resume', group: 'speech', labelKey: 'control.resumeSpeech', hidden: true, run: (ctx) => this.resume(ctx) },
    { id: 'speech.stop', group: 'speech', labelKey: 'control.stopSpeech', hidden: true, run: (ctx) => this.stop(ctx) },
  ];

  private state: SpeechState = { queue: [], index: 0, current: null, paused: false, active: false };
  private highlight: HTMLElement | null = null;
  private hoverOff: (() => void) | null = null;
  private statusEl: HTMLElement | null = null;

  override sync(ctx: ModuleContext): void {
    if (!ctx.capabilities.speechSynthesis) this.stop(ctx);
    this.applyHover(ctx, ctx.isOn('speech.readHover'));
  }

  private synth(ctx: ModuleContext): SpeechSynthesis | null {
    return ctx.capabilities.speechSynthesis ? ctx.win.speechSynthesis : null;
  }

  private applyHover(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.hoverOff?.();
      this.hoverOff = null;
      return;
    }
    if (this.hoverOff) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last: Element | null = null;

    const over = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-a11y-widget-host]')) return;
      const block = target.closest<HTMLElement>(
        'p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, figcaption, summary',
      );
      if (!block || block === last) return;
      last = block;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (this.state.active) return;
        const text = block.textContent?.replace(/\s+/g, ' ').trim();
        if (text && text.length > 1) this.speak(ctx, text.slice(0, 1200));
      }, 600);
    };
    const out = () => {
      if (timer) clearTimeout(timer);
      last = null;
      if (this.state.active && ctx.isOn('speech.readHover')) this.stop(ctx);
    };

    ctx.doc.addEventListener('mouseover', over, { passive: true });
    ctx.doc.addEventListener('mouseout', out, { passive: true });
    this.hoverOff = () => {
      ctx.doc.removeEventListener('mouseover', over);
      ctx.doc.removeEventListener('mouseout', out);
    };
    ctx.onDestroy(() => this.applyHover(ctx, false));
  }

  private pickVoice(ctx: ModuleContext): SpeechSynthesisVoice | null {
    const synth = this.synth(ctx);
    if (!synth) return null;
    const wanted = String(ctx.get('speech.voice') ?? '');
    const voices = synth.getVoices();
    if (!voices.length) return null;
    return voices.find((voice) => voice.voiceURI === wanted) ?? voices[0] ?? null;
  }

  private utterance(ctx: ModuleContext, text: string): SpeechSynthesisUtterance | null {
    const Ctor = (ctx.win as Window & { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance })
      .SpeechSynthesisUtterance;
    if (!Ctor) return null;
    const utterance = new Ctor(text);
    utterance.rate = Number(ctx.get('speech.rate')) || 1;
    utterance.pitch = Number(ctx.get('speech.pitch')) || 1;
    const voice = this.pickVoice(ctx);
    if (voice) utterance.voice = voice;
    utterance.lang = ctx.doc.documentElement.getAttribute('lang') || ctx.win.navigator.language || 'en-US';
    return utterance;
  }

  private ensureHighlight(ctx: ModuleContext): HTMLElement {
    if (this.highlight) return this.highlight;
    const el = ctx.doc.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:absolute;left:0;top:0;width:0;height:0;background:rgba(255,221,0,.42);' +
      'border-radius:2px;pointer-events:none;z-index:2147483000;display:none';
    ctx.element('speech-highlight', el);
    this.highlight = el;
    return el;
  }

  private positionHighlight(ctx: ModuleContext, block: HTMLElement, charIndex?: number, charLength?: number): void {
    const el = this.ensureHighlight(ctx);
    try {
      let rect: DOMRect | null = null;
      const range = ctx.doc.createRange();
      if (charIndex !== undefined) {
        const walker = ctx.doc.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        let remaining = charIndex;
        let node = walker.nextNode();
        while (node) {
          const length = node.textContent?.length ?? 0;
          if (remaining <= length) {
            const start = Math.max(0, remaining);
            const end = Math.min(length, start + (charLength ?? 1));
            range.setStart(node, start);
            range.setEnd(node, Math.max(start + 1, end));
            rect = range.getBoundingClientRect();
            break;
          }
          remaining -= length;
          node = walker.nextNode();
        }
      }
      if (!rect) rect = block.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      el.style.display = 'block';
      el.style.left = `${rect.left + ctx.win.scrollX}px`;
      el.style.top = `${rect.top + ctx.win.scrollY}px`;
      el.style.width = `${rect.width}px`;
      el.style.height = `${rect.height}px`;
    } catch {
      /* ignore */
    }
  }

  private setStatus(text: string): void {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  private setActive(ctx: ModuleContext, active: boolean): void {
    this.state.active = active;
    if (!active) {
      this.highlight?.style.setProperty('display', 'none');
      this.setStatus('');
    }
    void ctx;
  }

  readPage(ctx: ModuleContext): void {
    if (!this.synth(ctx)) {
      ctx.announce(ctx.t('speech.unsupported'), true);
      return;
    }
    this.stop(ctx);
    const blocks = textBlocks(ctx.doc).slice(0, 250);
    if (!blocks.length) {
      ctx.announce(ctx.t('summary.empty'), true);
      return;
    }
    this.state.queue = blocks;
    this.state.index = 0;
    this.state.paused = false;
    this.setActive(ctx, true);
    this.setStatus(ctx.t('status.reading'));
    ctx.announce(ctx.t('announce.reading'));
    this.speakNext(ctx);
  }

  private speakNext(ctx: ModuleContext): void {
    const block = this.state.queue[this.state.index];
    if (!block) {
      this.setActive(ctx, false);
      return;
    }
    const text = block.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (!text) {
      this.state.index += 1;
      this.speakNext(ctx);
      return;
    }
    this.positionHighlight(ctx, block);
    this.speak(ctx, text.slice(0, 3000), {
      onend: () => {
        this.state.index += 1;
        this.speakNext(ctx);
      },
      onboundary: (index, length) => this.positionHighlight(ctx, block, index, length),
      onerror: () => {
        this.state.index += 1;
        this.speakNext(ctx);
      },
    });
  }

  private speak(
    ctx: ModuleContext,
    text: string,
    handlers?: { onend?: () => void; onboundary?: (index: number, length: number) => void; onerror?: () => void },
  ): void {
    const synth = this.synth(ctx);
    const utterance = this.utterance(ctx, text);
    if (!synth || !utterance) return;
    this.setActive(ctx, true);
    this.setStatus(ctx.t('status.reading'));
    utterance.onboundary = (event) => {
      if (event.name !== 'word' && event.name !== 'sentence') return;
      const length = (event as SpeechSynthesisEvent & { charLength?: number }).charLength ?? 1;
      handlers?.onboundary?.(event.charIndex, length);
    };
    utterance.onend = () => {
      this.state.current = null;
      handlers?.onend?.();
    };
    utterance.onerror = () => {
      this.state.current = null;
      handlers?.onerror?.();
    };
    this.state.current = utterance;
    synth.cancel();
    synth.speak(utterance);
  }

  readSelection(ctx: ModuleContext): void {
    const text = ctx.win.getSelection?.()?.toString().replace(/\s+/g, ' ').trim() ?? '';
    if (!text) {
      ctx.announce(ctx.t('dict.noSelection'), true);
      return;
    }
    this.stop(ctx);
    this.speak(ctx, text.slice(0, 4000));
    ctx.announce(ctx.t('announce.reading'));
  }

  pause(ctx: ModuleContext): void {
    this.synth(ctx)?.pause();
    this.state.paused = true;
    this.setStatus(ctx.t('speech.paused'));
  }

  resume(ctx: ModuleContext): void {
    this.synth(ctx)?.resume();
    this.state.paused = false;
    this.setStatus(ctx.t('status.reading'));
  }

  stop(ctx: ModuleContext): void {
    this.synth(ctx)?.cancel();
    this.state = { queue: [], index: 0, current: null, paused: false, active: false };
    this.setActive(ctx, false);
  }

  destroy(ctx: ModuleContext): void {
    this.stop(ctx);
    this.applyHover(ctx, false);
    this.statusEl = null;
    this.highlight = null;
  }

  // ------------------------------------------------------------- panel UI ---

  render(container: HTMLElement, ctx: ModuleContext): void {
    const doc = ctx.doc;
    if (!ctx.capabilities.speechSynthesis) {
      const note = doc.createElement('p');
      note.className = 'aw-status';
      note.textContent = ctx.t('speech.unsupported');
      container.append(note);
      return;
    }

    const bar = doc.createElement('div');
    bar.className = 'aw-button-row';
    const button = (labelKey: string, onClick: () => void) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'aw-btn';
      b.textContent = ctx.t(labelKey);
      b.addEventListener('click', onClick);
      return b;
    };
    bar.append(
      button('control.readPage', () => this.readPage(ctx)),
      button('control.readSelection', () => this.readSelection(ctx)),
      button('control.pauseSpeech', () => this.pause(ctx)),
      button('control.resumeSpeech', () => this.resume(ctx)),
      button('control.stopSpeech', () => this.stop(ctx)),
    );

    const status = doc.createElement('p');
    status.className = 'aw-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    this.statusEl = status;

    // Read-on-hover switch (shown here rather than as a generic control row).
    const hoverRow = doc.createElement('div');
    hoverRow.className = 'aw-row';
    const hoverId = 'a11y-speech-hover';
    const hoverLabel = doc.createElement('span');
    hoverLabel.className = 'aw-label-text';
    hoverLabel.id = hoverId;
    hoverLabel.textContent = ctx.t('control.readHover');
    const hoverSwitch = doc.createElement('button');
    hoverSwitch.type = 'button';
    hoverSwitch.className = 'aw-switch';
    hoverSwitch.setAttribute('role', 'switch');
    hoverSwitch.setAttribute('aria-checked', String(ctx.isOn('speech.readHover')));
    hoverSwitch.setAttribute('aria-labelledby', hoverId);
    setHtml(hoverSwitch, '<span class="aw-track" aria-hidden="true"><span class="aw-thumb"></span></span>');
    hoverSwitch.addEventListener('click', () => {
      const next = !ctx.isOn('speech.readHover');
      ctx.set('speech.readHover', next);
      hoverSwitch.setAttribute('aria-checked', String(next));
    });
    hoverRow.append(hoverLabel, hoverSwitch);

    const rate = this.renderRange(ctx, doc, 'speech.rate', 'control.speed', 0.5, 2, 0.1);
    const pitch = this.renderRange(ctx, doc, 'speech.pitch', 'control.pitch', 0, 2, 0.1);

    const voiceRow = doc.createElement('div');
    voiceRow.className = 'aw-row';
    const voiceLabel = doc.createElement('label');
    voiceLabel.className = 'aw-label-text';
    const voiceId = 'a11y-speech-voice';
    voiceLabel.htmlFor = voiceId;
    voiceLabel.textContent = ctx.t('control.voice');
    const select = doc.createElement('select');
    select.className = 'aw-select';
    select.id = voiceId;
    const fillVoices = () => {
      const synth = this.synth(ctx);
      if (!synth) return;
      select.textContent = '';
      const voices = synth.getVoices();
      for (const v of voices) {
        const option = doc.createElement('option');
        option.value = v.voiceURI;
        option.textContent = `${v.name} (${v.lang})`;
        select.append(option);
      }
      select.value = String(ctx.get('speech.voice') ?? '') || voices[0]?.voiceURI || '';
    };
    fillVoices();
    if (typeof ctx.win.speechSynthesis.addEventListener === 'function') {
      const onVoices = () => fillVoices();
      ctx.win.speechSynthesis.addEventListener('voiceschanged', onVoices);
      ctx.onDestroy(() => ctx.win.speechSynthesis.removeEventListener('voiceschanged', onVoices));
    }
    select.addEventListener('change', () => ctx.set('speech.voice', select.value));
    voiceRow.append(voiceLabel, select);

    container.append(bar, status, hoverRow, rate, pitch, voiceRow);
  }

  private renderRange(
    ctx: ModuleContext,
    doc: Document,
    id: string,
    labelKey: string,
    min: number,
    max: number,
    step: number,
  ): HTMLElement {
    const row = doc.createElement('div');
    row.className = 'aw-row aw-row-range';
    const label = doc.createElement('label');
    label.className = 'aw-label-text';
    const inputId = `a11y-${id.replace(/\./g, '-')}`;
    label.htmlFor = inputId;
    label.textContent = ctx.t(labelKey);
    const input = doc.createElement('input');
    input.type = 'range';
    input.id = inputId;
    input.className = 'aw-range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(Number(ctx.get(id)) || min);
    const output = doc.createElement('output');
    output.className = 'aw-output';
    output.setAttribute('aria-live', 'off');
    output.textContent = Number(input.value).toFixed(1);
    output.setAttribute('for', inputId);
    input.setAttribute('aria-describedby', `${inputId}-out`);
    output.id = `${inputId}-out`;
    input.addEventListener('input', () => {
      const value = Number(input.value);
      output.textContent = value.toFixed(1);
      ctx.set(id, value);
    });
    row.append(label, input, output);
    return row;
  }
}
