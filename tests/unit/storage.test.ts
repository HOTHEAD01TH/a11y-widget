import { describe, expect, it } from 'vitest';
import { PreferenceStore, sanitizeState } from '../../src/core/storage';

describe('PreferenceStore', () => {
  it('round-trips state through localStorage', () => {
    const store = new PreferenceStore(window, 'test:prefs');
    expect(store.backend.kind).toBe('localStorage');
    store.save({ v: 2, controls: { 'text.size': 140, 'text.bold': true }, locale: 'de' });
    const loaded = store.load();
    expect(loaded?.controls['text.size']).toBe(140);
    expect(loaded?.controls['text.bold']).toBe(true);
    expect(loaded?.locale).toBe('de');
  });

  it('returns null for malformed JSON and clears storage', () => {
    const store = new PreferenceStore(window, 'test:prefs');
    localStorage.setItem('test:prefs', '{not json');
    expect(store.load()).toBeNull();
    store.save({ v: 2, controls: {} });
    store.clear();
    expect(store.load()).toBeNull();
  });

  it('sanitises unknown control types and long keys', () => {
    const sanitized = sanitizeState({
      v: 99,
      controls: { good: true, bad: { nested: true }, ['x'.repeat(80)]: 1 },
      customProfiles: [{ name: 'Mine', controls: { 'text.size': 160 } }, { nope: true }],
    });
    expect(sanitized?.controls).toEqual({ good: true });
    expect(sanitized?.customProfiles).toHaveLength(1);
    expect(sanitized?.customProfiles?.[0]?.name).toBe('Mine');
  });

  it('never throws when storage is unavailable', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    try {
      const store = new PreferenceStore(window, 'test:prefs');
      expect(['cookie', 'memory']).toContain(store.backend.kind);
      expect(() => store.save({ v: 2, controls: {} })).not.toThrow();
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
    }
  });
});
