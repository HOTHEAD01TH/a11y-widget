import { Emitter } from './emitter';
import { PreferenceStore, sanitizeState, type PersistedState } from './storage';
import { StyleManager } from './styles';
import { detectCapabilities, isBrowser } from './capabilities';
import { resolveOptions } from './options';
import { matchesShortcut, parseShortcut, shortcutLabel } from './shortcut';
import { clamp } from './dom';
import { createTranslator, detectLocale, getMessages, loadLocale, type LocaleCode, type Translate } from '../i18n';
import { defaultModules } from '../features';
import { PROFILES } from '../features/profiles';
import { VERSION } from '../version';
import type {
  A11yWidgetOptions,
  ActionSpec,
  Capabilities,
  ControlSpec,
  ControlValue,
  CustomProfile,
  EventHandler,
  FeatureModule,
  ModuleContext,
  ResolvedOptions,
  WidgetEvent,
} from './types';
import { A11yUi } from '../ui/ui';

export interface RegisteredControl {
  spec: ControlSpec;
  moduleId: string;
}

export type { EventHandler };

/**
 * The accessibility widget instance. Created by `initA11yWidget()`; also
 * usable directly for tests (`new A11yWidget(window, options)`).
 *
 * Everything the widget changes in the host page is either
 *  - a `<style data-a11y-widget-style="...">` sheet,
 *  - a `data-a11y-*` attribute on `<html>`,
 *  - or an element carrying `data-a11y-widget-element="..."`,
 * which is what makes `.destroy()` able to remove every trace.
 */
export class A11yWidget {
  readonly win: Window;
  readonly doc: Document;
  readonly options: ResolvedOptions;
  readonly capabilities: Capabilities;
  readonly version = VERSION;

  locale: LocaleCode;
  t: Translate;

  private readonly emitter = new Emitter<WidgetEvent>();
  private readonly store: PreferenceStore;
  private readonly styles: StyleManager;
  private readonly modules = new Map<string, FeatureModule>();
  private readonly controls = new Map<string, RegisteredControl>();
  private readonly actions = new Map<string, ActionSpec>();
  private readonly values = new Map<string, ControlValue>();
  private readonly managedElements = new Map<string, Element>();
  private readonly touchedAttrs = new Map<string, string>();
  private readonly cleanups: (() => void)[] = [];
  private customProfiles: CustomProfile[] = [];
  private ui: A11yUi | null = null;
  private destroyed = false;
  private batchDepth = 0;
  private pendingAnnouncements: { message: string; assertive: boolean }[] = [];
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly flushHandler: () => void;
  private readonly visibilityHandler: () => void;
  private shortcutHandler: ((event: KeyboardEvent) => void) | null = null;
  private readonly readyBound: () => void;
  private hadStoredState = false;

  constructor(win: Window, options: A11yWidgetOptions = {}) {
    if (!isBrowser(win)) throw new Error('[a11y-widget] no browser environment');
    this.win = win;
    this.doc = win.document;
    this.options = resolveOptions(options);
    this.capabilities = detectCapabilities(win);
    this.styles = new StyleManager(this.doc, this.options.nonce);
    this.store = new PreferenceStore(win, this.options.storageKey);
    this.locale = detectLocale(win, this.options.lang);
    this.t = createTranslator(this.locale);
    void this.ensureLocaleLoaded();

    const modules = defaultModules()
      .filter((m) => !this.options.excludeFeatures.includes(m.id))
      .filter((m) => !this.options.features || this.options.features.includes(m.id));
    for (const module of modules) this.addModule(module);

    this.restoreState();
    if (!this.hadStoredState && this.options.defaultProfile) {
      this.applyProfileValues(this.options.defaultProfile);
    }
    if (this.get('settings.theme') === 'auto' && this.options.theme !== 'auto') {
      this.values.set('settings.theme', this.options.theme);
    }

    // Apply page effects immediately: styles only touch <head>/<html>, so this
    // works even while the document is still parsing (flash-free restore).
    this.applyAll();

    this.readyBound = () => this.mountUi();
    if (this.doc.body) this.mountUi();
    else this.doc.addEventListener('DOMContentLoaded', this.readyBound, { once: true });

    this.bindShortcut();
    // A debounced save must never lose the last change when the page unloads.
    this.flushHandler = () => this.flushSave();
    this.visibilityHandler = () => {
      if (this.doc.visibilityState === 'hidden') this.flushSave();
    };
    this.win.addEventListener('pagehide', this.flushHandler);
    this.doc.addEventListener('visibilitychange', this.visibilityHandler);
    this.emit('ready');
  }

  // ---------------------------------------------------------------- state ---

  get(id: string): ControlValue {
    if (this.values.has(id)) return this.values.get(id) as ControlValue;
    return this.controls.get(id)?.spec.default ?? false;
  }

  getNumber(id: string): number {
    const value = this.get(id);
    return typeof value === 'number' ? value : Number(this.controls.get(id)?.spec.default ?? 0);
  }

  isOn(id: string): boolean {
    return Boolean(this.get(id));
  }

  set(id: string, value: ControlValue): void {
    if (this.destroyed) return;
    const entry = this.controls.get(id);
    if (!entry) {
      this.warn(`unknown control "${id}"`);
      return;
    }
    const next = coerce(entry.spec, value);
    const previous = this.get(id);
    if (next === previous) return;
    this.values.set(id, next);

    if (this.batchDepth === 0) {
      this.applyModule(entry.moduleId);
      this.persist();
    }
    this.emit('change', { id, value: next, previous });
    if (entry.spec.kind === 'switch' && this.batchDepth === 0) {
      this.announce(
        this.t(next ? 'announce.enabled' : 'announce.disabled', {
          name: this.t(entry.spec.labelKey),
        }),
      );
    }
  }

  /** Group several changes into one apply + persist pass (used by profiles). */
  batch(fn: () => void): void {
    this.batchDepth += 1;
    try {
      fn();
    } finally {
      this.batchDepth -= 1;
      if (this.batchDepth === 0) {
        this.applyAll();
        this.persist();
      }
    }
  }

  reset(idOrModule?: string): void {
    if (this.destroyed) return;
    if (idOrModule) {
      const entry = this.controls.get(idOrModule);
      if (entry) {
        this.set(idOrModule, entry.spec.resetValue ?? entry.spec.default);
      } else {
        // A module id resets every control that module owns.
        for (const [id, reg] of this.controls) {
          if (reg.moduleId === idOrModule) this.set(id, reg.spec.resetValue ?? reg.spec.default);
        }
      }
      return;
    }
    this.batch(() => {
      for (const [id, reg] of this.controls) {
        this.values.set(id, reg.spec.resetValue ?? reg.spec.default);
      }
      this.customProfiles = [];
    });
    this.store.clear();
    this.emit('reset');
    this.announce(this.t('announce.resetAll'));
  }

  getState(): Record<string, ControlValue> {
    const out: Record<string, ControlValue> = {};
    for (const [id] of this.controls) out[id] = this.get(id);
    return out;
  }

  /** Values that differ from their defaults (the compact persisted form). */
  private changedValues(): Record<string, ControlValue> {
    const out: Record<string, ControlValue> = {};
    for (const [id, reg] of this.controls) {
      const value = this.get(id);
      if (value !== reg.spec.default) out[id] = value;
    }
    return out;
  }

  // ------------------------------------------------------------- registry ---

  register(module: FeatureModule): boolean {
    if (this.destroyed) return false;
    if (this.modules.has(module.id)) {
      this.warn(`module "${module.id}" is already registered`);
      return false;
    }
    for (const control of [...module.controls, ...(module.actions ?? [])]) {
      if (this.controls.has(control.id) || this.actions.has(control.id)) {
        this.warn(`control id "${control.id}" is already in use`);
        return false;
      }
      if (!control.id.startsWith(`${module.id}.`)) {
        this.warn(`control "${control.id}" must be namespaced with "${module.id}."`);
        return false;
      }
    }
    this.addModule(module);
    this.applyModule(module.id);
    this.ui?.rebuild();
    return true;
  }

  /** Turn on every switch of a feature (and apply it). */
  enableFeature(moduleId: string): boolean {
    const module = this.modules.get(moduleId);
    if (!module?.enable) return false;
    module.enable(this.contextFor(module));
    return true;
  }

  /** Return every control of a feature to its default. */
  disableFeature(moduleId: string): boolean {
    const module = this.modules.get(moduleId);
    if (!module?.disable) return false;
    module.disable(this.contextFor(module));
    return true;
  }

  /** Current values of one feature module, or null for an unknown id. */
  getFeatureState(moduleId: string): Record<string, ControlValue> | null {
    const module = this.modules.get(moduleId);
    if (!module?.getState) return null;
    return module.getState(this.contextFor(module));
  }

  unregister(moduleId: string): boolean {
    const module = this.modules.get(moduleId);
    if (!module) return false;
    this.removeModule(moduleId);
    this.ui?.rebuild();
    return true;
  }

  private addModule(module: FeatureModule): void {
    this.modules.set(module.id, module);
    for (const spec of module.controls) {
      this.controls.set(spec.id, { spec, moduleId: module.id });
      if (!this.values.has(spec.id)) this.values.set(spec.id, spec.default);
    }
    for (const action of module.actions ?? []) this.actions.set(action.id, action);
  }

  private removeModule(moduleId: string): void {
    const module = this.modules.get(moduleId);
    if (!module) return;
    module.destroy?.(this.contextFor(module));
    for (const spec of module.controls) {
      this.controls.delete(spec.id);
      this.values.delete(spec.id);
    }
    for (const action of module.actions ?? []) this.actions.delete(action.id);
    this.modules.delete(moduleId);
    this.styles.clear(`${moduleId}:`);
    for (const [key, el] of Array.from(this.managedElements.entries())) {
      if (key.startsWith(`${moduleId}:`)) {
        el.remove();
        this.managedElements.delete(key);
      }
    }
    for (const [attr, owner] of Array.from(this.touchedAttrs.entries())) {
      if (owner === moduleId) {
        this.doc.documentElement.removeAttribute(attr);
        this.touchedAttrs.delete(attr);
      }
    }
  }

  listModules(): FeatureModule[] {
    return Array.from(this.modules.values());
  }

  listControls(): ControlSpec[] {
    return Array.from(this.controls.values())
      .map((entry) => entry.spec)
      .filter((spec) => !spec.hidden)
      .filter((spec) => !this.options.hiddenControls.includes(spec.id))
      .filter((spec) => (spec.supports ? spec.supports() : true));
  }

  listActions(): ActionSpec[] {
    return Array.from(this.actions.values()).filter((action) =>
      action.supports ? action.supports() : true,
    );
  }

  controlsOf(moduleId: string): ControlSpec[] {
    const module = this.modules.get(moduleId);
    return module ? module.controls.filter((c) => !c.hidden) : [];
  }

  moduleTitle(moduleId: string): string {
    const module = this.modules.get(moduleId);
    return module ? this.t(module.titleKey) : moduleId;
  }

  runAction(actionId: string): void {
    const action = this.actions.get(actionId);
    if (!action) return;
    const owner = this.moduleOfAction(actionId);
    const mod = owner ? this.modules.get(owner) : null;
    if (!mod) return;
    try {
      action.run(this.contextFor(mod));
    } catch (error) {
      this.reportError(error);
    }
  }

  private moduleOfAction(actionId: string): string | null {
    for (const module of this.modules.values()) {
      if (module.actions?.some((a) => a.id === actionId)) return module.id;
    }
    return null;
  }

  // --------------------------------------------------------------- locale ---

  /** Apply one of the nine built-in profiles, with an announcement. */
  applyProfile(id: string): boolean {
    const profile = PROFILES.find((item) => item.id === id);
    if (!profile || !this.applyProfileValues(id)) return false;
    this.announce(this.t('announce.profileApplied', { name: this.t(profile.labelKey) }));
    return true;
  }

  private applyProfileValues(id: string): boolean {
    const profile = PROFILES.find((item) => item.id === id);
    if (!profile) return false;
    this.batch(() => {
      for (const [controlId, value] of Object.entries(profile.bundle)) {
        if (this.controls.has(controlId)) this.set(controlId, value);
      }
    });
    return true;
  }

  setLocale(locale: string): void {
    const next = detectLocale(this.win, locale);
    if (next === this.locale) return;
    this.locale = next;
    this.t = createTranslator(next);
    this.doc.documentElement.setAttribute('data-a11y-locale', next);
    this.persist();
    void this.ensureLocaleLoaded().then(() => {
      if (!this.destroyed) this.ui?.setLocale(next);
    });
    if (next === 'en' || getMessages(next) !== getMessages('en')) {
      this.ui?.setLocale(next);
    }
  }

  /** Load a non-English table without blocking init; rebuild the panel afterwards. */
  private async ensureLocaleLoaded(): Promise<void> {
    if (this.locale === 'en') return;
    await loadLocale(this.locale);
  }

  // ------------------------------------------------------- import / export ---

  exportSettings(): string {
    const payload = {
      v: 2,
      app: 'a11y-widget',
      version: VERSION,
      controls: this.changedValues(),
      locale: this.locale,
      customProfiles: this.customProfiles,
    };
    return JSON.stringify(payload, null, 2);
  }

  importSettings(json: string): boolean {
    try {
      const parsed: unknown = JSON.parse(json);
      const state = sanitizeState(parsed);
      if (!state) return false;
      this.batch(() => {
        for (const [id, value] of Object.entries(state.controls)) {
          const entry = this.controls.get(id);
          if (entry) this.values.set(id, coerce(entry.spec, value));
        }
        if (Array.isArray(state.customProfiles)) this.customProfiles = state.customProfiles;
      });
      if (state.locale) this.setLocale(state.locale);
      this.persist();
      this.emit('change', { id: '*', value: 'import', previous: null });
      this.announce(this.t('announce.imported'));
      return true;
    } catch {
      this.announce(this.t('announce.importFailed'), true);
      return false;
    }
  }

  // ------------------------------------------------------------- profiles ---

  getCustomProfiles(): CustomProfile[] {
    return this.customProfiles.map((profile) => ({ ...profile, controls: { ...profile.controls } }));
  }

  addCustomProfile(name: string, controls: Record<string, ControlValue>): boolean {
    const clean = name.trim().slice(0, 60);
    if (!clean) return false;
    const bundle: Record<string, ControlValue> = {};
    for (const [id, value] of Object.entries(controls)) {
      const entry = this.controls.get(id);
      if (entry) bundle[id] = coerce(entry.spec, value);
    }
    this.customProfiles = this.customProfiles.filter((p) => p.name !== clean);
    this.customProfiles.push({ name: clean, controls: bundle });
    this.persist();
    return true;
  }

  removeCustomProfile(name: string): void {
    this.customProfiles = this.customProfiles.filter((p) => p.name !== name);
    this.persist();
  }

  // ------------------------------------------------------------ UI bridge ---

  mountUi(): void {
    if (this.destroyed || this.ui || !this.doc.body) return;
    if (this.options.trigger) this.prepareCustomTrigger(this.options.trigger);
    this.ui = new A11yUi(this);
    this.ui.mount();
    // A saved locale is restored before its code-split table has loaded. Once
    // it arrives, redraw the shell so the restored language is visible.
    if (this.locale !== 'en' && getMessages(this.locale) === getMessages('en')) {
      void this.ensureLocaleLoaded().then(() => {
        if (!this.destroyed) this.ui?.setLocale(this.locale);
      });
    }
    // Re-apply now that <body> exists (overlays, media, skip link).
    this.applyAll();
    this.flushAnnouncements();
  }

  private prepareCustomTrigger(trigger: HTMLElement): void {
    if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', 'a11y-widget-panel');
    trigger.setAttribute('aria-expanded', 'false');
    const open = (event: Event) => {
      event.preventDefault();
      this.toggle();
    };
    trigger.addEventListener('click', open);
    this.cleanups.push(() => trigger.removeEventListener('click', open));
  }

  open(): void {
    if (this.destroyed) return;
    this.mountUi();
    if (this.isOpen()) return;
    this.ui?.open();
    this.emit('open');
  }

  close(): void {
    if (!this.isOpen()) return;
    this.ui?.close();
    this.emit('close');
  }

  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  isOpen(): boolean {
    return this.ui?.isOpen() ?? false;
  }

  announce(message: string, assertive = false): void {
    if (this.ui) {
      this.ui.announce(message, assertive);
      return;
    }
    this.pendingAnnouncements.push({ message, assertive });
    if (this.pendingAnnouncements.length > 5) this.pendingAnnouncements.shift();
  }

  private flushAnnouncements(): void {
    if (!this.ui) return;
    for (const item of this.pendingAnnouncements) this.ui.announce(item.message, item.assertive);
    this.pendingAnnouncements = [];
  }

  on(event: WidgetEvent, handler: EventHandler): () => void {
    return this.emitter.on(event, handler as never);
  }

  off(event: WidgetEvent, handler: EventHandler): void {
    this.emitter.off(event, handler as never);
  }

  private emit(event: WidgetEvent, detail?: unknown): void {
    this.emitter.emit(event, detail);
    try {
      this.options.onEvent?.(event, detail);
    } catch (error) {
      this.reportError(error);
    }
  }

  // ------------------------------------------------------------- shortcut ---

  get shortcutLabel(): string {
    if (!this.options.shortcut) return '';
    const parsed = parseShortcut(this.options.shortcut);
    return parsed ? shortcutLabel(parsed) : '';
  }

  private bindShortcut(): void {
    if (!this.options.shortcut) return;
    const parsed = parseShortcut(this.options.shortcut);
    if (!parsed) {
      this.warn(`could not parse shortcut "${this.options.shortcut}"`);
      return;
    }
    this.shortcutHandler = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (!matchesShortcut(event, parsed)) return;
      event.preventDefault();
      this.toggle();
    };
    this.doc.addEventListener('keydown', this.shortcutHandler, true);
  }

  // -------------------------------------------------------------- helpers ---

  option<K extends keyof ResolvedOptions>(key: K): ResolvedOptions[K] {
    return this.options[key];
  }

  private contextFor(module: FeatureModule): ModuleContext {
    const moduleId = module.id;
    return {
      doc: this.doc,
      win: this.win,
      root: this.doc.documentElement,
      capabilities: this.capabilities,
      widget: this,
      get: <T extends ControlValue = ControlValue>(id: string): T => this.get(id) as T,
      isOn: (id: string) => this.isOn(id),
      values: (id: string) => {
        const out: Record<string, ControlValue> = {};
        const target = id || moduleId;
        for (const spec of this.modules.get(target)?.controls ?? []) {
          out[spec.id.slice(target.length + 1)] = this.get(spec.id);
        }
        return out;
      },
      option: <K extends keyof ResolvedOptions>(key: K) => this.options[key],
      t: (key: string, vars?: Record<string, string | number>) => this.t(key, vars),
      style: (key: string, css: string | null) => this.styles.set(`${moduleId}:${key}`, css),
      attr: (name: string, value: string | null) => this.setAttr(name, value, moduleId),
      element: (key: string, el: Element | null) => this.setElement(`${moduleId}:${key}`, el),
      announce: (message: string, assertive = false) => this.announce(message, assertive),
      set: (id: string, value: ControlValue) => this.set(id, value),
      onDestroy: (fn: () => void) => this.cleanups.push(fn),
    };
  }

  private setAttr(name: string, value: string | null, owner: string): void {
    const attr = name.startsWith('data-') ? name : `data-a11y-${name}`;
    if (value === null) {
      this.doc.documentElement.removeAttribute(attr);
      this.touchedAttrs.delete(attr);
      return;
    }
    this.doc.documentElement.setAttribute(attr, value);
    this.touchedAttrs.set(attr, owner);
  }

  private setElement(key: string, el: Element | null): void {
    const existing = this.managedElements.get(key);
    if (el === null) {
      existing?.remove();
      this.managedElements.delete(key);
      return;
    }
    if (!this.doc.body) return; // applied again once <body> exists
    el.setAttribute('data-a11y-widget-element', key);
    if (existing) existing.replaceWith(el);
    else this.doc.body.appendChild(el);
    this.managedElements.set(key, el);
  }

  applyModule(moduleId: string): void {
    const module = this.modules.get(moduleId);
    if (!module) return;
    try {
      module.apply(this.contextFor(module));
    } catch (error) {
      this.reportError(error);
    }
  }

  /** Context object for a module, for integrators and custom UI. */
  moduleContext(moduleId: string): ModuleContext | null {
    const module = this.modules.get(moduleId);
    return module ? this.contextFor(module) : null;
  }

  applyAll(): void {
    for (const module of this.modules.values()) {
      try {
        module.apply(this.contextFor(module));
      } catch (error) {
        this.reportError(error);
      }
    }
  }

  /** Re-run every module (used after body mount and by SPA integrations). */
  refresh(): void {
    this.applyAll();
  }

  private restoreState(): void {
    const saved = this.options.restore ? this.store.load() : null;
    if (saved) {
      this.hadStoredState = true;
      for (const [id, value] of Object.entries(saved.controls)) {
        const entry = this.controls.get(id);
        if (entry) this.values.set(id, coerce(entry.spec, value));
      }
      if (saved.locale && this.options.lang === 'auto') {
        this.locale = detectLocale(this.win, saved.locale);
        this.t = createTranslator(this.locale);
      }
      if (saved.customProfiles) this.customProfiles = saved.customProfiles;
    } else if (this.options.respectSystem) {
      this.adoptSystemPreferences();
    }
    this.doc.documentElement.setAttribute('data-a11y-locale', this.locale);
  }

  private adoptSystemPreferences(): void {
    const caps = this.capabilities;
    if (caps.reducedMotion) {
      if (this.controls.has('media.pauseAnimations')) this.values.set('media.pauseAnimations', true);
      if (this.controls.has('media.reduceMotion')) this.values.set('media.reduceMotion', true);
    }
    if (caps.prefersContrastMore && this.controls.has('colour.mode')) {
      this.values.set('colour.mode', caps.prefersDark ? 'hcDark' : 'hcLight');
    }
  }

  private persist(): void {
    if (this.destroyed) return;
    if (this.saveTimer !== null) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      const state: PersistedState = {
        v: 2,
        controls: this.changedValues(),
        locale: this.locale,
        customProfiles: this.customProfiles,
      };
      this.store.save(state);
    }, 150);
  }

  private flushSave(): void {
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.store.save({
      v: 2,
      controls: this.changedValues(),
      locale: this.locale,
      customProfiles: this.customProfiles,
    });
  }

  private warn(message: string): void {
    if (this.options.debug && typeof console !== 'undefined') {
      console.warn(`[a11y-widget] ${message}`);
    }
  }

  private reportError(error: unknown): void {
    if (this.options.debug && typeof console !== 'undefined') {
      console.error('[a11y-widget]', error);
    }
    this.emit('error', error);
  }

  /** Where the trigger sits; consumed by the UI. */
  get position(): ResolvedOptions['position'] {
    return this.options.position;
  }

  get hadPreferences(): boolean {
    return this.hadStoredState;
  }

  // -------------------------------------------------------------- destroy ---

  get isDestroyed(): boolean {
    return this.destroyed;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.flushSave();
    if (this.shortcutHandler) {
      this.doc.removeEventListener('keydown', this.shortcutHandler, true);
      this.shortcutHandler = null;
    }
    this.doc.removeEventListener('DOMContentLoaded', this.readyBound);
    this.win.removeEventListener('pagehide', this.flushHandler);
    this.doc.removeEventListener('visibilitychange', this.visibilityHandler);
    for (const module of this.modules.values()) {
      try {
        module.destroy?.(this.contextFor(module));
      } catch (error) {
        this.reportError(error);
      }
    }
    for (const fn of this.cleanups.splice(0)) {
      try {
        fn();
      } catch {
        /* ignore */
      }
    }
    for (const el of this.managedElements.values()) el.remove();
    this.managedElements.clear();
    this.styles.clear();
    this.styles.clearVars();
    for (const attr of this.touchedAttrs.keys()) this.doc.documentElement.removeAttribute(attr);
    this.touchedAttrs.clear();
    this.doc.documentElement.removeAttribute('data-a11y-locale');
    this.doc.documentElement.removeAttribute('data-a11y-widget');
    this.ui?.destroy();
    this.ui = null;
    this.emitter.emit('destroy');
    this.emitter.clear();
  }
}

/** Coerce an arbitrary value into something the control spec allows. */
export function coerce(spec: ControlSpec, value: ControlValue): ControlValue {
  switch (spec.kind) {
    case 'switch':
      return Boolean(value);
    case 'range': {
      const num = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(num)) return spec.default;
      const min = spec.min ?? 0;
      const max = spec.max ?? 100;
      const step = spec.step ?? 1;
      const snapped = Math.round((num - min) / step) * step + min;
      return clamp(Number(snapped.toFixed(4)), min, max);
    }
    case 'select':
    case 'buttons': {
      const stringValue = String(value);
      return spec.options?.some((option) => option.value === stringValue)
        ? stringValue
        : spec.default;
    }
    case 'color': {
      const stringValue = String(value).trim();
      return /^(#[0-9a-f]{3,8}|rgba?\([^)]*\))$/i.test(stringValue) ? stringValue : '';
    }
    default:
      return value;
  }
}

