import type { ModuleContext } from '../core/types';
import { accessibleNameOf, isVisible } from '../core/dom';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
  isFinal?: boolean;
}

interface SpeechRecognitionEventLike {
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}

interface SpeechRecognitionErrorLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

export interface VoiceControlHandle {
  stop(): void;
}

/**
 * Voice control built on the Web Speech API. Everything is user-triggered and
 * local to the browser's own recognition service; the widget never records or
 * uploads audio itself.
 */
export function startVoiceControl(ctx: ModuleContext): VoiceControlHandle | null {
  const win = ctx.win as Window & {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!Ctor) {
    ctx.announce(ctx.t('announce.voiceUnsupported'), true);
    ctx.set('motor.voice', false);
    return null;
  }

  let stopped = false;
  let recognition: SpeechRecognitionLike | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;

  const indicator = ctx.doc.createElement('div');
  indicator.setAttribute('data-a11y-voice-indicator', '');
  indicator.setAttribute('aria-hidden', 'true');
  indicator.style.cssText =
    'position:fixed;left:16px;bottom:16px;z-index:2147483003;display:flex;align-items:center;gap:.5em;' +
    'padding:.45em .8em;border-radius:999px;background:#111;color:#fff;border:2px solid #fff;' +
    'font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)';
  indicator.textContent = `🎙 ${ctx.t('status.listening')}`;
  ctx.element('voice-indicator', indicator);

  const announce = (message: string) => ctx.announce(message);

  const scrollBy = (factor: number) => {
    win.scrollBy({ top: win.innerHeight * factor, behavior: 'auto' });
  };

  const clickByName = (needle: string): boolean => {
    if (!needle) return false;
    const candidates = Array.from(
      ctx.doc.querySelectorAll<HTMLElement>(
        'a[href], button, [role="button"], [role="link"], summary, input[type="submit"], input[type="button"]',
      ),
    ).filter((el) => isVisible(el));
    const target = candidates.find((el) => {
      const name = accessibleNameOf(el).toLowerCase();
      return name.includes(needle) || needle.includes(name);
    });
    if (!target) return false;
    target.focus({ preventScroll: true });
    target.click();
    return true;
  };

  const openMenu = (): boolean => {
    const trigger = Array.from(
      ctx.doc.querySelectorAll<HTMLElement>(
        '[aria-haspopup="true"], [aria-haspopup="menu"], button[class*="menu"], [class*="hamburger"], nav button',
      ),
    ).find((el) => isVisible(el));
    if (!trigger) return false;
    trigger.click();
    return true;
  };

  const handle = (spoken: string) => {
    const text = spoken.replace(/[.,!?]/g, '').trim();
    if (!text) return;
    if (/(stop|stop listening|close microphone)/.test(text)) {
      stop();
      announce(ctx.t('announce.stopped'));
      return;
    }
    if (/scroll down|page down/.test(text)) return void scrollBy(0.85);
    if (/scroll up|page up/.test(text)) return void scrollBy(-0.85);
    if (/(go to top|scroll to top)/.test(text)) {
      win.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (/(go to bottom|scroll to bottom)/.test(text)) {
      win.scrollTo({ top: ctx.doc.documentElement.scrollHeight, behavior: 'auto' });
      return;
    }
    if (/increase text|bigger text|larger text/.test(text)) {
      ctx.set('text.size', Number(ctx.get('text.size')) + 10);
      return;
    }
    if (/decrease text|smaller text/.test(text)) {
      ctx.set('text.size', Math.max(100, Number(ctx.get('text.size')) - 10));
      return;
    }
    if (/zoom in/.test(text)) {
      ctx.set('zoom.level', Math.min(200, Number(ctx.get('zoom.level')) + 10));
      return;
    }
    if (/zoom out/.test(text)) {
      ctx.set('zoom.level', Math.max(100, Number(ctx.get('zoom.level')) - 10));
      return;
    }
    if (/(open menu|open the menu|show menu)/.test(text)) {
      announce(openMenu() ? ctx.t('control.disableHoverMenus') : ctx.t('structure.noResults'));
      return;
    }
    if (/(open accessibility|open settings|accessibility panel)/.test(text)) {
      ctx.widget.open();
      return;
    }
    if (/(close|dismiss)/.test(text)) {
      ctx.widget.close();
      return;
    }
    if (/(read page|read aloud|read this)/.test(text)) {
      ctx.widget.runAction('speech.readPage');
      return;
    }
    if (/dark mode/.test(text)) return ctx.set('colour.mode', 'dark');
    if (/light mode/.test(text)) return ctx.set('colour.mode', 'light');
    if (/high contrast/.test(text)) return ctx.set('colour.mode', 'hcDark');
    const clickMatch = text.match(/(?:click|press|tap|open)\s+(.+)/);
    if (clickMatch?.[1]) {
      const target = clickMatch[1].trim();
      if (!clickByName(target)) announce(`${ctx.t('structure.noResults')}: ${target}`);
      return;
    }
    // Last resort: treat the utterance as text to focus, e.g. "headings".
    announce(`${ctx.t('common.bestEffort')}: ${text}`);
  };

  const createRecognition = (): SpeechRecognitionLike => {
    const rec = new Ctor();
    rec.lang = ctx.doc.documentElement.lang || win.navigator.language || 'en-US';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const index = event.results.length - 1;
      const result = event.results[index];
      if (!result) return;
      const transcript = result[0]?.transcript ?? '';
      if (transcript) handle(transcript);
    };
    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        announce(ctx.t('announce.voiceUnsupported'));
        ctx.set('motor.voice', false);
        stop();
      }
    };
    rec.onend = () => {
      if (stopped) return;
      // Chrome stops after silence; restart gently while the feature is on.
      if (restartTimer !== null) clearTimeout(restartTimer);
      restartTimer = setTimeout(() => {
        try {
          rec.start();
        } catch {
          /* ignore */
        }
      }, 400);
    };
    return rec;
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (restartTimer !== null) clearTimeout(restartTimer);
    ctx.element('voice-indicator', null);
    ctx.attr('voice-status', null);
    try {
      recognition?.stop();
    } catch {
      /* ignore */
    }
    recognition = null;
  };

  try {
    recognition = createRecognition();
    recognition.start();
  } catch {
    ctx.announce(ctx.t('announce.voiceUnsupported'), true);
    ctx.set('motor.voice', false);
    stop();
    return null;
  }

  ctx.attr('voice-status', 'listening');
  ctx.announce(ctx.t('announce.voiceListening'));
  ctx.onDestroy(stop);

  return { stop };
}
