/**
 * Shared types for the public API, feature modules and the plugin registry.
 * This file is type-only on purpose: it is safe to import from anywhere.
 */

export type ControlValue = boolean | number | string;

export type GroupId =
  | 'vision'
  | 'colour'
  | 'media'
  | 'motor'
  | 'navigation'
  | 'speech'
  | 'reading'
  | 'profiles'
  | 'settings';

export type ControlKind = 'switch' | 'range' | 'select' | 'buttons' | 'color' | 'action';

export interface ControlOption {
  /** Machine value stored in preferences. */
  value: string;
  /** i18n key of the human label. */
  labelKey: string;
  /** Literal label for values that are names, e.g. language endonyms. */
  label?: string;
}

export interface ControlSpec {
  /** Globally unique id, e.g. `text.size`. Also the key used by `.set()`. */
  id: string;
  group: GroupId;
  kind: ControlKind;
  /** i18n key shown as the control label. */
  labelKey: string;
  /** Optional i18n key for a plain-language hint below the control. */
  hintKey?: string;
  default: ControlValue;
  min?: number;
  max?: number;
  step?: number;
  /** Suffix rendered after the numeric value, e.g. `%` or `px`. */
  unit?: string;
  options?: ControlOption[];
  /** Minimum supported value for cap-/floor-testing (e.g. 100 for percentages). */
  supports?: () => boolean;
  /** Hidden from the panel but still part of the state (e.g. internal helpers). */
  hidden?: boolean;
  /** Action controls are not persisted: they run once when activated. */
  action?: boolean;
  /** Value the control returns to when `.reset(id)` is used (defaults to `default`). */
  resetValue?: ControlValue;
}

export interface DictionaryResult {
  word: string;
  phonetic?: string;
  meanings?: { partOfSpeech?: string; definitions?: string[] }[];
  attribution?: string;
}

export interface ActionSpec {
  /** Unique id, e.g. `speech.readPage`. */
  id: string;
  group: GroupId;
  labelKey: string;
  hintKey?: string;
  /** Run the action. Receives the module context for styles/announcements. */
  run(ctx: ModuleContext): void;
  /** Hide the action when the browser cannot support it. */
  supports?: () => boolean;
  /** Registered for the API / voice control but drawn by a custom render(). */
  hidden?: boolean;
}

export interface MediaHooks {
  audioDescription?: () => void;
  captions?: () => void;
  transcript?: () => void;
}

/** The subset of the widget instance feature modules may rely on. */
export interface WidgetHandle {
  readonly locale: string;
  set(id: string, value: ControlValue): void;
  get(id: string): ControlValue;
  reset(id?: string): void;
  open(): void;
  close(): void;
  isOpen(): boolean;
  announce(message: string, assertive?: boolean): void;
  t(key: string, vars?: Record<string, string | number>): string;
  exportSettings(): string;
  importSettings(json: string): boolean;
  getState(): Record<string, ControlValue>;
  runAction(id: string): void;
  setLocale(locale: string): void;
  /** Apply one of the nine built-in profiles by id (`dyslexia`, `lowVision`, …). */
  applyProfile(id: string): boolean;
  option<K extends keyof ResolvedOptions>(key: K): ResolvedOptions[K];
  getCustomProfiles(): CustomProfile[];
  addCustomProfile(name: string, controls: Record<string, ControlValue>): boolean;
  removeCustomProfile(name: string): void;
  /** Batch several `set()` calls into a single apply + persist pass. */
  batch(fn: () => void): void;
  enableFeature(moduleId: string): boolean;
  disableFeature(moduleId: string): boolean;
  getFeatureState(moduleId: string): Record<string, ControlValue> | null;
}

export interface CustomProfile {
  name: string;
  controls: Record<string, ControlValue>;
}

export interface ModuleContext {
  readonly doc: Document;
  readonly win: Window;
  readonly root: HTMLElement;
  readonly capabilities: Capabilities;
  readonly widget: WidgetHandle;
  /** Current value of any control id. */
  get<T extends ControlValue = ControlValue>(id: string): T;
  isOn(id: string): boolean;
  /** Every control value owned by a module. */
  values(moduleId: string): Record<string, ControlValue>;
  option<K extends keyof ResolvedOptions>(key: K): ResolvedOptions[K];
  t(key: string, vars?: Record<string, string | number>): string;
  /**
   * Add, replace or remove (`null`) a namespaced style sheet owned by the
   * calling module. All sheets are removed by `.destroy()` and by reset.
   */
  style(key: string, css: string | null): void;
  /** Set `data-a11y-<name>` on <html>. `null` removes it. */
  attr(name: string, value: string | null): void;
  /** Add / remove a managed element in <body> (overlays, guides, filters). */
  element(key: string, el: Element | null): void;
  /** Announce through the widget's polite live region. */
  announce(message: string, assertive?: boolean): void;
  /** Directly update a control value without re-applying modules. */
  set(id: string, value: ControlValue): void;
  /** Register a teardown callback for `.destroy()`. */
  onDestroy(fn: () => void): void;
}

export interface FeatureModule {
  /** Stable id, also the prefix of the control ids it owns. */
  id: string;
  group: GroupId;
  /** i18n key for the module title inside its tab. */
  titleKey: string;
  controls: ControlSpec[];
  /** One-shot buttons (read page, open navigator, undo fixes). Never persisted. */
  actions?: ActionSpec[];
  /** Recompute every effect of the module from current state. Must be idempotent. */
  apply(ctx: ModuleContext): void;
  /** Optional bespoke UI (profiles grid, structure navigator, settings). */
  render?(container: HTMLElement, ctx: ModuleContext): void;
  /** Called by `.destroy()` before managed elements are removed. */
  destroy?(ctx: ModuleContext): void;
  /** Per-feature API (all built-in features implement these). */
  enable?(ctx: ModuleContext): void;
  disable?(ctx: ModuleContext): void;
  getState?(ctx: ModuleContext): Record<string, ControlValue>;
}

export type WidgetEvent =
  | 'ready'
  | 'open'
  | 'close'
  | 'change'
  | 'reset'
  | 'profile'
  | 'destroy'
  | 'error';

export interface ChangeDetail {
  id: string;
  value: ControlValue;
  previous: ControlValue;
}

export type EventHandler = (detail?: unknown) => void;

export type WidgetPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'center-right'
  | 'center-left';

export interface A11yWidgetOptions {
  /** Where the floating trigger sits. Default `bottom-right`. */
  position?: WidgetPosition;
  /** Distance from the edges in CSS px (number) or per-axis object. */
  offset?: number | { x?: number; y?: number };
  /** UI language: `auto` (page/lang attributes) or an ISO code. */
  lang?: 'auto' | string;
  /** Built-in profile applied only when the visitor has no saved state. */
  defaultProfile?: string;
  /** Widget colour theme. Default `auto` (follows prefers-color-scheme). */
  theme?: 'auto' | 'light' | 'dark';
  /** Accent colour, mapped to `--a11y-primary`. */
  primary?: string;
  /** Corner radius, mapped to `--a11y-radius`. */
  radius?: string | number;
  /** Trigger icon: an SVG string, or short text such as `A`. */
  icon?: string;
  /** Accessible label for the trigger (overrides the translation). */
  label?: string;
  /** Use an existing element as the trigger instead of the floating button. */
  trigger?: HTMLElement | null;
  /** Hide the floating trigger on viewports narrower than 540px. */
  hideOnMobile?: boolean;
  /** Allow-list of module ids to load. */
  features?: string[];
  /** Module ids to leave out. */
  excludeFeatures?: string[];
  /** Control ids to hide from the panel (state still works via the API). */
  hiddenControls?: string[];
  /** Global shortcut, e.g. `Alt+A`. `false` disables it. */
  shortcut?: string | false;
  /** Trigger / panel stacking order. Default 2147483000. */
  zIndex?: number;
  /** localStorage key for preferences. */
  storageKey?: string;
  /** CSP nonce applied to injected <style> elements. */
  nonce?: string;
  /** Restore saved preferences. Default true. */
  restore?: boolean;
  /** Adopt OS preferences on a first visit. Default true. */
  respectSystem?: boolean;
  /** Self-hosted font URLs, loaded only when the user enables the font. */
  fontUrls?: { readable?: string; dyslexia?: string };
  /** Optional, user-triggered dictionary lookup. No network call is made by the widget. */
  dictionary?: (word: string) => Promise<DictionaryResult | null> | DictionaryResult | null;
  /** Optional, user-triggered page summary callback. No network call is made by the widget. */
  summary?: (text: string) => Promise<string> | string;
  /** Hooks for integrator-provided captions / transcripts / audio description. */
  mediaHooks?: MediaHooks;
  /** Accessible-statement URL shown in the panel. */
  statementUrl?: string;
  /** Barrier-report URL or mailto:. */
  feedbackUrl?: string;
  /** Called for every widget event (in addition to `.on()`). */
  onEvent?: (name: WidgetEvent, detail?: unknown) => void;
  /** Log warnings to the console. Default false. */
  debug?: boolean;
  /**
   * Apply saved preferences synchronously at script evaluation (before the
   * panel is built) to reduce flash of unstyled content.
   */
  prepaint?: boolean;
}

export interface ResolvedOptions {
  position: WidgetPosition;
  offset: { x: number; y: number };
  lang: 'auto' | string;
  defaultProfile: string;
  theme: 'auto' | 'light' | 'dark';
  primary: string;
  radius: string;
  icon: string;
  label: string;
  trigger: HTMLElement | null;
  hideOnMobile: boolean;
  features: string[] | null;
  excludeFeatures: string[];
  hiddenControls: string[];
  shortcut: string | false;
  zIndex: number;
  storageKey: string;
  nonce: string;
  restore: boolean;
  respectSystem: boolean;
  fontUrls: { readable?: string; dyslexia?: string };
  dictionary?: (word: string) => Promise<DictionaryResult | null> | DictionaryResult | null;
  summary?: (text: string) => Promise<string> | string;
  mediaHooks: MediaHooks;
  statementUrl: string;
  feedbackUrl: string;
  onEvent?: (name: WidgetEvent, detail?: unknown) => void;
  debug: boolean;
  prepaint: boolean;
}

export interface Capabilities {
  localStorage: boolean;
  speechSynthesis: boolean;
  speechRecognition: boolean;
  mutationObserver: boolean;
  cssFilters: boolean;
  cssZoom: boolean;
  svgFilters: boolean;
  matchMedia: boolean;
  shadowDom: boolean;
  reducedMotion: boolean;
  forcedColors: boolean;
  prefersContrastMore: boolean;
  prefersDark: boolean;
}
