import { describe, expect, it } from 'vitest';
import { contrastLevel, contrastRatio, parseColor, relativeLuminance } from '../../src/core/color';

describe('colour maths', () => {
  it('parses short and long hex plus rgb()', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor('#1a56db')).toEqual({ r: 26, g: 86, b: 219 });
    expect(parseColor('rgb(0, 0, 0)')).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseColor('nonsense')).toBeNull();
  });

  it('computes WCAG contrast ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it('classifies AA / AAA thresholds', () => {
    expect(contrastLevel(21)).toBe('AAA');
    expect(contrastLevel(4.5)).toBe('AA');
    expect(contrastLevel(3)).toBe('AA-large');
    expect(contrastLevel(2.9)).toBe('fail');
  });

  it('uses the WCAG luminance coefficients', () => {
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 4);
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
  });
});
