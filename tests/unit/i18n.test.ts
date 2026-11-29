import { describe, expect, it } from 'vitest';
import {
  LOCALE_CODES,
  LOCALE_LABELS,
  createTranslator,
  detectLocale,
  isRtl,
  localeDirection,
  missingKeys,
  registerMessages,
} from '../../src/i18n';
import { en } from '../../src/i18n/en';

describe('i18n', () => {
  it('ships ten complete locales and twenty partial packs', () => {
    const full = ['en', 'es', 'fr', 'de', 'hi', 'ar', 'pt', 'zh', 'ja', 'ru'] as const;
    for (const code of full) {
      expect(missingKeys(code), `locale ${code}`).toEqual([]);
    }
    for (const code of LOCALE_CODES) {
      expect(createTranslator(code)('tabs.vision'), `locale ${code}`).not.toBe('tabs.vision');
      expect(createTranslator(code)('section.text'), `locale ${code}`).not.toBe('section.text');
    }
    expect(Object.keys(LOCALE_LABELS)).toHaveLength(30);
  });

  it('interpolates named placeholders and keeps unknown ones intact', () => {
    const t = createTranslator('en');
    expect(t('announce.textSize', { value: 140 })).toBe('Text size 140%');
    expect(t('announce.fixes', { count: 3 })).toBe('3 automatic fixes applied');
    expect(t('announce.fixes', {})).toBe('{count} automatic fixes applied');
  });

  it('falls back to English for missing keys, then to the key itself', () => {
    const t = createTranslator('en');
    expect(t('does.not.exist')).toBe('does.not.exist');
  });

  it('detects RTL languages', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('ar-EG')).toBe(true);
    expect(isRtl('en')).toBe(false);
    expect(localeDirection('he')).toBe('rtl');
  });

  it('detects the page language with navigator fallback', () => {
    document.documentElement.lang = 'fr-CA';
    expect(detectLocale(window)).toBe('fr');
    document.documentElement.lang = '';
    expect(detectLocale(window, 'de')).toBe('de');
    expect(detectLocale(window, 'xx')).toBe('en');
  });

  it('accepts community translations at runtime', () => {
    registerMessages('en', { ...en, appTitle: 'Custom title' });
    expect(createTranslator('en')('appTitle')).toBe('Custom title');
    registerMessages('en', en);
  });
});
