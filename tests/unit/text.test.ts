import { describe, expect, it } from 'vitest';
import { attr, makeWidget, sheetText } from './utils';

describe('text module', () => {
  it('scales text size and resets cleanly', () => {
    const widget = makeWidget();
    widget.set('text.size', 160);
    expect(attr('text-size')).toBe('160');
    expect(sheetText('text:text')).toContain('font-size:160%');
    expect(sheetText('text:text')).toContain('font-size:160.0%');

    widget.set('text.size', 100);
    expect(attr('text-size')).toBeNull();
    expect(sheetText('text:text')).toBe('');
  });

  it('supports line height, spacing and alignment', () => {
    const widget = makeWidget();
    widget.set('text.lineHeight', 180);
    widget.set('text.letterSpacing', 8);
    widget.set('text.wordSpacing', 25);
    widget.set('text.align', 'justify');

    const css = sheetText('text:text');
    expect(css).toContain('line-height:2.70');
    expect(css).toContain('letter-spacing:0.08em');
    expect(css).toContain('word-spacing:0.25em');
    expect(css).toContain('text-align:justify');
    expect(attr('text-align')).toBe('justify');
  });

  it('keeps readable and dyslexia fonts mutually exclusive', () => {
    const widget = makeWidget();
    widget.set('text.readableFont', true);
    expect(attr('font')).toBe('readable');
    widget.set('text.dyslexiaFont', true);
    expect(widget.get('text.readableFont')).toBe(false);
    expect(attr('font')).toBe('dyslexia');
    expect(sheetText('text:text')).toContain('OpenDyslexic');
  });

  it('renders link, heading and focus highlights as CSS only', () => {
    const widget = makeWidget();
    widget.set('text.highlightLinks', true);
    widget.set('text.highlightHeadings', true);
    widget.set('text.highlightFocus', true);
    const css = sheetText('text:text');
    expect(css).toContain('background-color:#ffdd00');
    expect(css).toContain('rgba(255,221,0,0.35)');
    expect(css).toContain('outline:4px solid #ffbf47');
  });

  it('adds a hover magnifier overlay and removes it again', () => {
    const widget = makeWidget();
    widget.set('text.magnifier', true);
    const magnifier = document.querySelector('[data-a11y-magnifier]');
    expect(magnifier).not.toBeNull();
    expect(magnifier?.getAttribute('aria-hidden')).toBe('true');
    widget.set('text.magnifier', false);
    expect(document.querySelector('[data-a11y-magnifier]')).toBeNull();
  });

  it('dismisses the magnifier with Escape and keeps it hoverable', () => {
    document.body.innerHTML = '<button id="bake">Bake the loaf</button>';
    const widget = makeWidget();
    widget.set('text.magnifier', true);
    const button = document.querySelector<HTMLButtonElement>('#bake')!;
    button.focus();
    const magnifier = document.querySelector<HTMLElement>('[data-a11y-magnifier]')!;
    expect(magnifier.textContent).toBe('Bake the loaf');
    expect(magnifier.style.display).toBe('block');
    expect(magnifier.style.pointerEvents).toBe('auto');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(magnifier.style.display).toBe('none');
    expect(document.activeElement).toBe(button);
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(magnifier.style.display).toBe('none');

    document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(magnifier.style.display).toBe('block');
    expect(magnifier.textContent).toBe('Bake the loaf');

    button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: magnifier }));
    expect(magnifier.style.display).toBe('block');
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(magnifier);
    selection?.removeAllRanges();
    selection?.addRange(range);
    expect(selection?.toString()).toBe('Bake the loaf');
    widget.set('text.magnifier', false);
  });
});

describe('self-hosted fonts', () => {
  it('emits an @font-face only while the font is enabled', () => {
    const widget = makeWidget({
      fontUrls: { readable: 'https://cdn.example.com/fonts/atkinson.woff2' },
    });
    widget.set('text.readableFont', true);
    const css = sheetText('text:text');
    expect(css).toContain('@font-face');
    expect(css).toContain('https://cdn.example.com/fonts/atkinson.woff2');
    widget.set('text.readableFont', false);
    expect(sheetText('text:text')).not.toContain('@font-face');
  });
});
