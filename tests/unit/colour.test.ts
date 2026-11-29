import { describe, expect, it } from 'vitest';
import { attr, makeWidget, sheetText } from './utils';
import { contrastFeedback } from '../../src/features/colour';

describe('colour module', () => {
  it('applies high-contrast modes through attributes and CSS', () => {
    const widget = makeWidget();
    widget.set('colour.mode', 'hcDark');
    expect(attr('colour-mode')).toBe('hcDark');
    expect(sheetText('colour:colour')).toContain('background:#000 !important');
    widget.set('colour.mode', 'default');
    expect(attr('colour-mode')).toBeNull();
  });

  it('inverts the page and counter-filters the widget host', () => {
    const widget = makeWidget();
    widget.set('colour.invert', true);
    const css = sheetText('colour:colour');
    expect(css).toContain('filter:invert(1) hue-rotate(180deg) !important');
    expect(css).toContain('[data-a11y-widget-host]');
    expect(attr('filtered')).toBe('true');
    widget.set('colour.invert', false);
    expect(attr('filtered')).toBeNull();
  });

  it('combines brightness, contrast, saturation and night filters', () => {
    const widget = makeWidget();
    widget.set('colour.brightness', 120);
    widget.set('colour.contrast', 80);
    widget.set('colour.saturation', 60);
    widget.set('colour.night', true);
    const css = sheetText('colour:colour');
    expect(css).toContain('brightness(1.20)');
    expect(css).toContain('contrast(0.80)');
    expect(css).toContain('saturate(0.60)');
    expect(css).toContain('sepia(0.45)');
  });

  it('creates SVG colour-vision matrices on demand', () => {
    const widget = makeWidget();
    widget.set('colour.cb', 'deuteranopia');
    const svg = document.querySelector('[data-a11y-cb-defs]');
    expect(svg).not.toBeNull();
    expect(svg?.querySelector('#a11y-cb-deuteranopia')).not.toBeNull();
    expect(sheetText('colour:colour')).toContain('url(#a11y-cb-deuteranopia)');
    widget.set('colour.cb', 'none');
    expect(document.querySelector('[data-a11y-cb-defs]')).toBeNull();
  });

  it('applies custom text and background colours', () => {
    const widget = makeWidget();
    widget.set('colour.text', '#112233');
    widget.set('colour.background', '#fafafa');
    widget.set('colour.headings', '#990000');
    expect(attr('custom-text')).toBe('true');
    expect(attr('custom-bg')).toBe('true');
    expect(attr('custom-headings')).toBe('true');
    const css = sheetText('colour:colour');
    expect(css).toContain('#112233');
    expect(css).toContain('#fafafa');
    expect(css).toContain('#990000');
  });

  it('reports contrast for the current pickers', () => {
    const widget = makeWidget();
    widget.set('colour.text', '#777777');
    widget.set('colour.background', '#ffffff');
    const ctx = widget.moduleContext('colour')!;
    const feedback = contrastFeedback(ctx);
    expect(feedback.ratio).toBeCloseTo(4.48, 1);
    expect(feedback.level).toBe('AA-large');
  });

  it('rejects invalid colour strings', () => {
    const widget = makeWidget();
    widget.set('colour.text', 'not-a-colour');
    expect(widget.get('colour.text')).toBe('');
  });
});
