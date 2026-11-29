import { en } from './en';
import type { MessageKey, Messages, PartialMessages } from './en';

export type { Messages, MessageKey, PartialMessages };

export type LocaleCode =
  | 'en' | 'es' | 'fr' | 'de' | 'hi' | 'ar' | 'pt' | 'zh' | 'ja' | 'ru'
  | 'bg' | 'hr' | 'cs' | 'da' | 'nl' | 'et' | 'fi' | 'el' | 'hu' | 'ga'
  | 'it' | 'lv' | 'lt' | 'mt' | 'no' | 'pl' | 'ro' | 'sk' | 'sl' | 'sv';

export const LOCALE_CODES: LocaleCode[] = [
  'en', 'es', 'fr', 'de', 'hi', 'ar', 'pt', 'zh', 'ja', 'ru',
  'bg', 'hr', 'cs', 'da', 'nl', 'et', 'fi', 'el', 'hu', 'ga',
  'it', 'lv', 'lt', 'mt', 'no', 'pl', 'ro', 'sk', 'sl', 'sv',
];

/** Native names, so users can find their language whatever the current UI language. */
export const LOCALE_LABELS: Record<LocaleCode, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  hi: 'हिन्दी',
  ar: 'العربية',
  pt: 'Português',
  zh: '中文',
  ja: '日本語',
  ru: 'Русский',
  bg: 'Български',
  hr: 'Hrvatski',
  cs: 'Čeština',
  da: 'Dansk',
  nl: 'Nederlands',
  et: 'Eesti',
  fi: 'Suomi',
  el: 'Ελληνικά',
  hu: 'Magyar',
  ga: 'Gaeilge',
  it: 'Italiano',
  lv: 'Latviešu',
  lt: 'Lietuvių',
  mt: 'Malti',
  no: 'Norsk',
  pl: 'Polski',
  ro: 'Română',
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  sv: 'Svenska',
};

/** Only English ships in the initial chunk; the rest are code-split. */
const loaded = new Map<LocaleCode, Messages>([['en', en]]);
const complete = (messages: PartialMessages): Messages => ({ ...en, ...messages });

const LOADERS: Record<LocaleCode, () => Promise<PartialMessages>> = {
  en: () => Promise.resolve(en),
  es: () => import('./es').then((module) => module.es),
  fr: () => import('./fr').then((module) => module.fr),
  de: () => import('./de').then((module) => module.de),
  hi: () => import('./hi').then((module) => module.hi),
  ar: () => import('./ar').then((module) => module.ar),
  pt: () => import('./pt').then((module) => module.pt),
  zh: () => import('./zh').then((module) => module.zh),
  ja: () => import('./ja').then((module) => module.ja),
  ru: () => import('./ru').then((module) => module.ru),
  bg: () => import('./bg').then((module) => module.bg),
  hr: () => import('./hr').then((module) => module.hr),
  cs: () => import('./cs').then((module) => module.cs),
  da: () => import('./da').then((module) => module.da),
  nl: () => import('./nl').then((module) => module.nl),
  et: () => import('./et').then((module) => module.et),
  fi: () => import('./fi').then((module) => module.fi),
  el: () => import('./el').then((module) => module.el),
  hu: () => import('./hu').then((module) => module.hu),
  ga: () => import('./ga').then((module) => module.ga),
  it: () => import('./it').then((module) => module.it),
  lv: () => import('./lv').then((module) => module.lv),
  lt: () => import('./lt').then((module) => module.lt),
  mt: () => import('./mt').then((module) => module.mt),
  no: () => import('./no').then((module) => module.no),
  pl: () => import('./pl').then((module) => module.pl),
  ro: () => import('./ro').then((module) => module.ro),
  sk: () => import('./sk').then((module) => module.sk),
  sl: () => import('./sl').then((module) => module.sl),
  sv: () => import('./sv').then((module) => module.sv),
};

/** Insert a translation table (bundlers, tests, community translations). */
export function registerMessages(code: LocaleCode, messages: PartialMessages): void {
  loaded.set(code, complete(messages));
}

export function getMessages(code: LocaleCode): Messages {
  return loaded.get(code) ?? en;
}

/** Load a bundled locale; resolves immediately when already loaded. */
export async function loadLocale(code: LocaleCode): Promise<Messages> {
  const existing = loaded.get(code);
  if (existing) return existing;
  try {
    const messages = complete(await LOADERS[code]());
    loaded.set(code, messages);
    return messages;
  } catch {
    loaded.set(code, en);
    return en;
  }
}

const RTL_LANGUAGES = new Set(['ar', 'he', 'fa', 'ur', 'yi', 'dv', 'ps', 'sd']);

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === 'string' && (LOCALE_CODES as string[]).includes(value);
}

export function baseLanguage(tag: string | null | undefined): string {
  if (!tag) return '';
  return tag.trim().toLowerCase().split(/[-_]/)[0] ?? '';
}

export function isRtl(locale: string): boolean {
  return RTL_LANGUAGES.has(baseLanguage(locale));
}

export function localeDirection(locale: string): 'rtl' | 'ltr' {
  return isRtl(locale) ? 'rtl' : 'ltr';
}

/**
 * Pick a bundled locale. Order: explicit widget option, <html lang>,
 * navigator.languages, then English.
 */
export function detectLocale(win: Window, requested: 'auto' | string = 'auto'): LocaleCode {
  if (requested && requested !== 'auto') {
    const base = baseLanguage(requested);
    if (isLocaleCode(base)) return base;
    if (isLocaleCode(requested)) return requested;
  }
  try {
    const docLang = baseLanguage(win.document.documentElement.lang);
    if (isLocaleCode(docLang)) return docLang;
  } catch {
    /* ignore */
  }
  try {
    const candidates = [...(win.navigator.languages ?? []), win.navigator.language].filter(Boolean);
    for (const candidate of candidates) {
      const base = baseLanguage(candidate);
      if (isLocaleCode(base)) return base;
    }
  } catch {
    /* ignore */
  }
  return 'en';
}

export type Translate = (key: string, vars?: Record<string, string | number>) => string;

/**
 * Translator with English fallback and `{placeholder}` interpolation.
 * The table is read on every call, so registering a lazily loaded locale
 * updates existing translator functions.
 */
export function createTranslator(locale: LocaleCode): Translate {
  return (key, vars) => {
    const table = getMessages(locale) as Record<string, string>;
    const template = table[key] ?? (en as Record<string, string>)[key] ?? key;
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = vars[name];
      return value === undefined ? match : String(value);
    });
  };
}

/** For tests / tooling: list keys missing from a locale. */
export function missingKeys(locale: LocaleCode): string[] {
  const table = getMessages(locale) as Record<string, string>;
  return Object.keys(en).filter((key) => !(key in table) || !table[key]);
}
