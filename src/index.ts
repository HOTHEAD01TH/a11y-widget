import { A11yWidget } from './core/widget';
import { isBrowser } from './core/capabilities';
import type { A11yWidgetOptions } from './core/types';

export { A11yWidget } from './core/widget';
export { VERSION } from './version';
export { LOCALE_CODES, LOCALE_LABELS } from './i18n';
export { defaultModules } from './features';
export { contrastRatio, contrastLevel } from './core/color';
export type {
  A11yWidgetOptions,
  ActionSpec,
  Capabilities,
  ControlOption,
  ControlSpec,
  ControlValue,
  CustomProfile,
  FeatureModule,
  GroupId,
  MediaHooks,
  ModuleContext,
  ResolvedOptions,
  WidgetEvent,
  WidgetHandle,
  WidgetPosition,
} from './core/types';
export type { Messages, LocaleCode } from './i18n';

declare global {
  interface Window {
    /** The live widget instance, set by `initA11yWidget()` / the CDN bundle. */
    a11yWidget?: A11yWidget | null;
  }
}

const INSTANCE_KEY = '__a11yWidgetInstance';

type WindowWithInstance = Window & { [INSTANCE_KEY]?: A11yWidget };

/**
 * Create (or return) the singleton widget.
 *
 * Safe to call more than once and safe to call during SSR: it returns `null`
 * when there is no browser environment. Never touches `window` at import time.
 */
export function initA11yWidget(options: A11yWidgetOptions = {}): A11yWidget | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (!isBrowser(window)) return null;

  const win = window as WindowWithInstance;
  const existing = win[INSTANCE_KEY];
  if (existing && !existing.isDestroyed) return existing;

  const widget = new A11yWidget(window, options);
  win[INSTANCE_KEY] = widget;
  window.a11yWidget = widget;
  return widget;
}

/** The current instance, if one was created. */
export function getA11yWidget(): A11yWidget | null {
  if (typeof window === 'undefined') return null;
  const win = window as WindowWithInstance;
  return win[INSTANCE_KEY] ?? null;
}

/** Tear the widget down and remove every trace from the page. */
export function destroyA11yWidget(): void {
  if (typeof window === 'undefined') return;
  const win = window as WindowWithInstance;
  win[INSTANCE_KEY]?.destroy();
  win[INSTANCE_KEY] = undefined;
  window.a11yWidget = null;
}

export default initA11yWidget;
