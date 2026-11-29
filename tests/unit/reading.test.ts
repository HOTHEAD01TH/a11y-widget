import { describe, expect, it, vi } from 'vitest';
import { attr, makeWidget, shadow, sheetText, wait } from './utils';

describe('reading module', () => {
  it('hides clutter and siblings in reading mode, then restores them', () => {
    document.body.innerHTML = `
      <nav id="menu">Navigation</nav>
      <main id="main"><h1>Article</h1><p>${'Long form prose. '.repeat(30)}</p></main>
      <footer id="foot">Footer</footer>`;
    const widget = makeWidget();
    widget.set('reading.mode', true);
    expect(attr('reading')).toBe('true');
    expect(document.querySelector('nav')?.hasAttribute('data-a11y-reading-hidden')).toBe(true);
    expect(document.querySelector('footer')?.hasAttribute('data-a11y-reading-hidden')).toBe(true);
    expect(sheetText('reading:reading')).toContain('display:none !important');

    widget.set('reading.mode', false);
    expect(document.querySelector('nav')?.hasAttribute('data-a11y-reading-hidden')).toBe(false);
    expect(document.querySelector('footer')?.hasAttribute('data-a11y-reading-hidden')).toBe(false);
  });

  it('hides distractions in focus mode', () => {
    const widget = makeWidget();
    widget.set('reading.focusMode', true);
    const css = sheetText('reading:reading');
    expect(css).toContain('[class*="newsletter"]');
    expect(attr('focus-mode')).toBe('true');
  });

  it('creates and removes the super-focus overlay', () => {
    const widget = makeWidget();
    expect(document.querySelector('[data-a11y-spotlight]')).toBeNull();
    widget.set('reading.spotlight', true);
    const overlay = document.querySelector('[data-a11y-spotlight]');
    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute('aria-hidden')).toBe('true');
    widget.set('reading.spotlight', false);
    expect(document.querySelector('[data-a11y-spotlight]')).toBeNull();
  });

  it('applies content spacing and tone-down filters', () => {
    const widget = makeWidget();
    widget.set('reading.contentSpacing', true);
    widget.set('reading.toneDown', true);
    const css = sheetText('reading:reading');
    expect(css).toContain('line-height:1.85');
    expect(css).toContain('saturate(.72)');
  });

  it('overrides the page language and restores it', () => {
    document.documentElement.lang = 'de';
    const widget = makeWidget();
    widget.set('reading.pageLanguage', 'ar');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(widget.locale).toBe('ar');
    widget.set('reading.pageLanguage', 'auto');
    expect(document.documentElement.lang).toBe('de');
    expect(document.documentElement.hasAttribute('dir')).toBe(false);
    expect(widget.locale).toBe('de');
  });

  it('renders dictionary results from the integrator hook', async () => {
    document.body.innerHTML = '<p id="sentence">Serendipity is a lovely word.</p>';
    const widget = makeWidget({
      dictionary: (word) => ({ word, meanings: [{ partOfSpeech: 'noun', definitions: ['Happy accident'] }] }),
    });
    const text = document.querySelector('#sentence')!.firstChild!;
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 10);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);

    widget.runAction('reading.dictionary');
    await wait(20);
    const result = shadow().querySelector('.aw-result');
    expect(result?.textContent).toContain('Happy accident');
  });

  it('explains when no dictionary is configured', async () => {
    const widget = makeWidget();
    const spy = vi.fn();
    widget.on('change', spy);
    widget.runAction('reading.dictionary');
    await wait(20);
    expect(widget.t('dict.noSelection').length).toBeGreaterThan(0);
  });

  it('wires the optional page summary hook', async () => {
    document.body.innerHTML = `<p>${'Content. '.repeat(50)}</p>`;
    const widget = makeWidget({ summary: () => 'A short summary.' });
    widget.runAction('reading.summary');
    await wait(20);
    expect(shadow().querySelector('.aw-result')?.textContent).toBe('A short summary.');
  });
});
