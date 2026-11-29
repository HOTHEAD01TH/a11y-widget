import type { A11yWidgetOptions, ResolvedOptions } from './types';

export const DEFAULT_ICON =
  '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">' +
  '<circle cx="12" cy="3.9" r="2.1" fill="currentColor"/>' +
  '<path d="M3.8 8.4c2.7.8 5.4 1.2 8.2 1.2s5.5-.4 8.2-1.2M12 9.6v4.6m0 0 3.4 6.2M12 14.2l-3.4 6.2" ' +
  'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

export const DEFAULTS: ResolvedOptions = {
  position: 'bottom-right',
  offset: { x: 20, y: 20 },
  lang: 'auto',
  defaultProfile: '',
  theme: 'auto',
  primary: '#0b57c2',
  radius: '14px',
  icon: DEFAULT_ICON,
  label: '',
  trigger: null,
  hideOnMobile: false,
  features: null,
  excludeFeatures: [],
  hiddenControls: [],
  shortcut: 'Alt+A',
  zIndex: 2147483000,
  storageKey: 'a11y-widget:prefs',
  nonce: '',
  restore: true,
  respectSystem: true,
  fontUrls: {},
  mediaHooks: {},
  statementUrl: '',
  feedbackUrl: '',
  debug: false,
  prepaint: true,
};

export function resolveOptions(input: A11yWidgetOptions = {}): ResolvedOptions {
  const offset =
    typeof input.offset === 'number'
      ? { x: input.offset, y: input.offset }
      : { x: input.offset?.x ?? DEFAULTS.offset.x, y: input.offset?.y ?? DEFAULTS.offset.y };

  return {
    ...DEFAULTS,
    ...input,
    offset,
    radius: typeof input.radius === 'number' ? `${input.radius}px` : (input.radius ?? DEFAULTS.radius),
    features: input.features ?? null,
    excludeFeatures: input.excludeFeatures ?? [],
    hiddenControls: input.hiddenControls ?? [],
    fontUrls: input.fontUrls ?? {},
    mediaHooks: input.mediaHooks ?? {},
    statementUrl: input.statementUrl ?? '',
    feedbackUrl: input.feedbackUrl ?? '',
  };
}

/** Read options from data-* attributes on the script tag (CDN usage). */
export function optionsFromScript(script: HTMLScriptElement | null): A11yWidgetOptions {
  if (!script) return {};
  const data = (name: string): string | undefined => script.getAttribute(`data-${name}`) ?? undefined;
  const bool = (name: string): boolean | undefined => {
    const raw = data(name);
    if (raw === undefined) return undefined;
    return raw !== 'false' && raw !== '0';
  };
  const num = (name: string): number | undefined => {
    const raw = data(name);
    if (raw === undefined) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  const list = (name: string): string[] | undefined => {
    const raw = data(name);
    if (!raw) return undefined;
    return raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  };

  const options: A11yWidgetOptions = {};
  const position = data('position');
  if (position) options.position = position as A11yWidgetOptions['position'];
  const offset = num('offset');
  if (offset !== undefined) {
    const y = num('offset-y');
    options.offset = y === undefined ? offset : { x: offset, y };
  }
  const lang = data('lang');
  if (lang) options.lang = lang;
  const defaultProfile = data('profile');
  if (defaultProfile) options.defaultProfile = defaultProfile;
  const theme = data('theme');
  if (theme === 'light' || theme === 'dark' || theme === 'auto') options.theme = theme;
  const primary = data('primary');
  if (primary) options.primary = primary;
  const radius = data('radius');
  if (radius) options.radius = radius;
  const icon = data('icon');
  if (icon) options.icon = icon;
  const label = data('label');
  if (label) options.label = label;
  const shortcut = data('shortcut');
  if (shortcut !== undefined) options.shortcut = shortcut === 'false' ? false : shortcut;
  const features = list('features');
  if (features) options.features = features;
  const exclude = list('exclude-features');
  if (exclude) options.excludeFeatures = exclude;
  const hidden = list('hidden-controls');
  if (hidden) options.hiddenControls = hidden;
  const statement = data('statement-url');
  if (statement) options.statementUrl = statement;
  const feedback = data('feedback-url');
  if (feedback) options.feedbackUrl = feedback;
  const zIndex = num('z-index');
  if (zIndex !== undefined) options.zIndex = zIndex;
  const nonce = script.nonce || data('nonce');
  if (nonce) options.nonce = nonce;
  const hideOnMobile = bool('hide-on-mobile');
  if (hideOnMobile !== undefined) options.hideOnMobile = hideOnMobile;
  const restore = bool('restore');
  if (restore !== undefined) options.restore = restore;
  const respectSystem = bool('respect-system');
  if (respectSystem !== undefined) options.respectSystem = respectSystem;
  const debug = bool('debug');
  if (debug !== undefined) options.debug = debug;
  return options;
}
