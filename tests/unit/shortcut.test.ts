import { describe, expect, it } from 'vitest';
import { matchesShortcut, parseShortcut, shortcutLabel } from '../../src/core/shortcut';

describe('shortcut parsing', () => {
  it('parses modifier combinations', () => {
    expect(parseShortcut('Alt+A')).toEqual({ key: 'a', alt: true, ctrl: false, meta: false, shift: false });
    expect(parseShortcut('Ctrl+Shift+K')).toMatchObject({ key: 'k', ctrl: true, shift: true });
    expect(parseShortcut('')).toBeNull();
    expect(parseShortcut('Alt+')).toBeNull();
  });

  it('matches only the exact modifier set', () => {
    const parsed = parseShortcut('Alt+A')!;
    expect(
      matchesShortcut(new KeyboardEvent('keydown', { key: 'a', altKey: true }), parsed),
    ).toBe(true);
    expect(
      matchesShortcut(new KeyboardEvent('keydown', { key: 'a', altKey: true, shiftKey: true }), parsed),
    ).toBe(false);
    expect(matchesShortcut(new KeyboardEvent('keydown', { key: 'a' }), parsed)).toBe(false);
    expect(
      matchesShortcut(new KeyboardEvent('keydown', { key: 'a', altKey: true, repeat: true }), parsed),
    ).toBe(false);
  });

  it('renders a human-readable label', () => {
    expect(shortcutLabel(parseShortcut('Alt+Shift+A')!)).toBe('Alt + Shift + A');
  });
});
