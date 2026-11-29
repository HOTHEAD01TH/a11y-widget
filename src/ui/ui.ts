import { WIDGET_CSS } from './css';
import { HOST_ATTR, PANEL_ID, TITLE_ID, VERSION } from '../version';
import { bestTextOn } from '../core/color';
import { contrastFeedback } from '../features/colour';
import { focusables, h, setHtml } from '../core/dom';
import { localeDirection } from '../i18n';
import type { A11yWidget } from '../core/widget';
import type { ControlSpec, GroupId } from '../core/types';

interface GroupDefinition {
  id: GroupId;
  labelKey: string;
}

const GROUPS: GroupDefinition[] = [
  { id: 'vision', labelKey: 'tabs.vision' },
  { id: 'colour', labelKey: 'tabs.colour' },
  { id: 'media', labelKey: 'tabs.media' },
  { id: 'motor', labelKey: 'tabs.motor' },
  { id: 'navigation', labelKey: 'tabs.navigation' },
  { id: 'speech', labelKey: 'tabs.speech' },
  { id: 'reading', labelKey: 'tabs.reading' },
  { id: 'profiles', labelKey: 'tabs.profiles' },
  { id: 'settings', labelKey: 'tabs.settings' },
];

const TAB_ICONS: Record<string, string> = {
  vision:
    '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  colour:
    '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none"/>',
  media:
    '<rect x="3" y="4.5" width="18" height="14" rx="2.2"/><path d="m10 8.2 5 3.3-5 3.3Z" fill="currentColor" stroke="none"/>',
  motor: '<path d="m5 3 13 8-5.4 1.3L10 19Z"/>',
  navigation:
    '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2 5.2-2Z"/>',
  speech: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  reading:
    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22V5.5Z"/>',
  profiles:
    '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5h5M16 9h5M16 13h3"/>',
  settings:
    '<path d="M4 7h8M17 7h3M4 12h3M11 12h9M4 17h10M19 17h1"/><circle cx="14" cy="7" r="2.1"/><circle cx="9" cy="12" r="2.1"/><circle cx="17" cy="17" r="2.1"/>',
};

const iconSvg = (body: string, size = 18): string =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
  `stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const SUN_ICON =
  '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>';
const MOON_ICON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>';

/**
 * The visible widget: a floating trigger plus a non-dismissible-by-accident
 * modal dialog inside a shadow root. Owns DOM, focus management and the
 * accordion/tab shell; feature modules own the control semantics.
 */
export class A11yUi {
  private readonly widget: A11yWidget;
  private readonly doc: Document;
  private readonly win: Window;
  private readonly host: HTMLElement;
  private readonly shadow: ShadowRoot;
  private readonly styleEl: HTMLStyleElement;
  private readonly root: HTMLElement;
  private readonly livePolite: HTMLElement;
  private readonly liveAssertive: HTMLElement;
  private readonly cleanups: (() => void)[] = [];
  private readonly syncers: (() => void)[] = [];
  private readonly customTrigger: HTMLElement | null;
  private readonly hostStyle: HTMLStyleElement;

  private trigger: HTMLElement;
  private panel!: HTMLElement;
  private titleEl!: HTMLElement;
  private tabbar!: HTMLElement;
  private bodyEl!: HTMLElement;
  private activeGroup: GroupId = 'vision';
  private openState = false;
  private destroyed = false;
  private offChange: (() => void) | null = null;
  private offReset: (() => void) | null = null;

  constructor(widget: A11yWidget) {
    this.widget = widget;
    this.doc = widget.doc;
    this.win = widget.win;
    this.customTrigger = widget.options.trigger;

    this.host = this.doc.createElement('div');
    this.host.setAttribute(HOST_ATTR, '');
    // Kept in a <style> rather than an inline !important declaration, so the
    // host never trips axe's avoid-inline-spacing rule.
    this.hostStyle = this.doc.createElement('style');
    if (widget.options.nonce) this.hostStyle.setAttribute('nonce', widget.options.nonce);
    this.hostStyle.setAttribute('data-a11y-widget-style', 'core:host');
    this.hostStyle.textContent =
      `[${HOST_ATTR}]{all:initial !important;font-size:15px !important}`;
    (this.doc.head ?? this.doc.documentElement).append(this.hostStyle);
    this.host.setAttribute('data-position', widget.options.position);
    this.host.setAttribute('lang', widget.locale);
    const set = (prop: string, value: string) => this.host.style.setProperty(prop, value, 'important');
    set('position', 'fixed');
    set('top', '0');
    set('left', '0');
    set('right', '0');
    set('bottom', '0');
    set('width', '100%');
    set('height', '100%');
    set('display', 'block');
    set('overflow', 'visible');
    set('pointer-events', 'none');
    set('z-index', String(widget.options.zIndex));
    set('direction', localeDirection(widget.locale));

    const pagePrimary = this.readPageVar('--a11y-primary');
    const pageRadius = this.readPageVar('--a11y-radius');
    const pageFont = this.readPageVar('--a11y-font');
    set('--aw-primary', pagePrimary || widget.options.primary);
    set('--aw-on-primary', bestTextOn(pagePrimary || widget.options.primary));
    set('--aw-radius', pageRadius || widget.options.radius);
    if (pageFont) set('--aw-font', pageFont);
    set(
      'font-family',
      pageFont ||
        '"Schibsted Grotesk", "Geist", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    );
    set('--aw-offset-x', `${widget.options.offset.x}px`);
    set('--aw-offset-y', `${widget.options.offset.y}px`);

    this.shadow = this.host.attachShadow({ mode: 'open' });
    this.styleEl = this.doc.createElement('style');
    if (widget.options.nonce) this.styleEl.setAttribute('nonce', widget.options.nonce);
    this.styleEl.textContent = WIDGET_CSS;
    this.shadow.append(this.styleEl);

    this.livePolite = h(this.doc, 'div', {
      class: 'aw-sr-only',
      attrs: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
    });
    this.liveAssertive = h(this.doc, 'div', {
      class: 'aw-sr-only',
      attrs: { role: 'alert', 'aria-live': 'assertive', 'aria-atomic': 'true' },
    });

    this.trigger = this.customTrigger ?? this.createTrigger();
    this.root = h(this.doc, 'div', { class: 'aw-root' });
    this.root.append(this.trigger);
    this.shadow.append(this.root, this.livePolite, this.liveAssertive);

    this.build();
  }

  // ------------------------------------------------------------- lifecycle ---

  mount(): void {
    if (this.destroyed) return;
    this.doc.documentElement.append(this.host);
    this.applyTheme();
    this.updateTriggerVisibility();
    this.applyTriggerExpanded();

    this.offChange = this.widget.on('change', () => {
      this.syncAll();
      this.applyTheme();
      this.updateTriggerVisibility();
      this.updateActiveDot();
    });
    this.offReset = this.widget.on('reset', () => {
      this.syncAll();
      this.applyTheme();
    });

    const mq = this.win.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq && typeof mq.addEventListener === 'function') {
      const onChange = () => {
        this.applyTheme();
      };
      mq.addEventListener('change', onChange);
      this.cleanups.push(() => mq.removeEventListener('change', onChange));
    }
    const mobile = this.win.matchMedia?.('(max-width: 540px)');
    if (mobile && typeof mobile.addEventListener === 'function') {
      const onMobile = () => this.updateTriggerVisibility();
      mobile.addEventListener('change', onMobile);
      this.cleanups.push(() => mobile.removeEventListener('change', onMobile));
    }
    this.updateActiveDot();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.offChange?.();
    this.offReset?.();
    for (const fn of this.cleanups.splice(0)) fn();
    this.host.remove();
    this.hostStyle.remove();
    if (this.customTrigger) {
      this.customTrigger.removeAttribute('aria-expanded');
      this.customTrigger.style.removeProperty('display');
    }
  }

  // ---------------------------------------------------------------- build ---

  private createTrigger(): HTMLButtonElement {
    const button = h(this.doc, 'button', {
      class: 'aw-trigger',
      attrs: {
        type: 'button',
        'aria-controls': PANEL_ID,
        'aria-expanded': 'false',
        'aria-haspopup': 'dialog',
        'aria-label': this.widget.options.label || this.widget.t('triggerLabel'),
        title: this.widget.options.label || this.widget.t('triggerLabel'),
      },
    });
    button.setAttribute('data-a11y-trigger', '');
    button.append(this.iconNode());
    button.append(
      h(this.doc, 'span', {
        class: 'aw-trigger-dot',
        attrs: { 'aria-hidden': 'true', 'data-a11y-trigger-dot': '' },
      }),
    );
    button.addEventListener('click', () => this.widget.toggle());
    this.cleanups.push(() => button.remove());
    return button;
  }

  private iconNode(): Node {
    const icon = this.widget.options.icon;
    if (icon.trim().startsWith('<svg')) {
      try {
        const template = this.doc.createElement('template');
        setHtml(template, icon);
        const svg = template.content.querySelector('svg');
        if (svg) {
          for (const el of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
            for (const attr of Array.from(el.attributes)) {
              if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
              if (attr.name === 'href' && /javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
            }
          }
          svg.setAttribute('aria-hidden', 'true');
          svg.setAttribute('focusable', 'false');
          return svg;
        }
      } catch {
        /* fall through to text */
      }
    }
    return h(this.doc, 'span', { class: 'aw-trigger-text', text: icon });
  }

  private build(): void {
    const widget = this.widget;
    const t = (key: string, vars?: Record<string, string | number>) => widget.t(key, vars);

    // Remove everything except the trigger, style and live regions.
    for (const child of Array.from(this.root.children)) {
      if (child !== this.trigger) child.remove();
    }
    this.syncers.length = 0;

    const panel = h(this.doc, 'section', {
      class: 'aw-panel',
      attrs: {
        id: PANEL_ID,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': TITLE_ID,
        hidden: true,
        tabindex: '-1',
      },
    });

    const title = h(this.doc, 'h2', {
      class: 'aw-title',
      text: t('appTitle'),
      attrs: { id: TITLE_ID, tabindex: '-1' },
    });
    const subtitle = h(this.doc, 'p', { class: 'aw-subtitle', text: t('appSubtitle') });
    const close = h(this.doc, 'button', {
      class: 'aw-close',
      text: '\u00d7',
      attrs: { type: 'button', 'aria-label': t('closePanel'), title: t('closePanel') },
    });
    close.addEventListener('click', () => widget.close());

    const themeButton = h(this.doc, 'button', {
      class: 'aw-theme',
      attrs: { type: 'button' },
    }) as HTMLButtonElement;
    const syncThemeButton = () => {
      const dark = this.host.getAttribute('data-theme') === 'dark';
      const label = t(dark ? 'theme.toLight' : 'theme.toDark');
      setHtml(themeButton, iconSvg(dark ? SUN_ICON : MOON_ICON, 17));
      themeButton.setAttribute('aria-label', label);
      themeButton.setAttribute('title', label);
      themeButton.setAttribute('aria-pressed', String(dark));
    };
    themeButton.addEventListener('click', () => {
      const dark = this.host.getAttribute('data-theme') === 'dark';
      widget.set('settings.theme', dark ? 'light' : 'dark');
      syncThemeButton();
    });
    syncThemeButton();
    this.syncers.push(syncThemeButton);

    const header = h(this.doc, 'header', { class: 'aw-header' }, [
      h(this.doc, 'div', { class: 'aw-heading' }, [title, subtitle]),
      h(this.doc, 'div', { class: 'aw-header-actions' }, [themeButton, close]),
    ]);

    const tabbar = h(this.doc, 'div', {
      class: 'aw-tabbar',
      attrs: { role: 'tablist', 'aria-label': t('appTitle') },
    });
    const body = h(this.doc, 'div', { class: 'aw-body' });

    // Tabs + panels
    for (const group of GROUPS) {
      const tabId = `aw-tab-${group.id}`;
      const panelId = `aw-panel-${group.id}`;
      const tab = h(this.doc, 'button', {
        class: 'aw-tab',
        attrs: {
          type: 'button',
          role: 'tab',
          id: tabId,
          'aria-controls': panelId,
          'aria-selected': 'false',
          tabindex: '-1',
        },
      });
      const icon = h(this.doc, 'span', { class: 'aw-tab-icon' });
      setHtml(icon, iconSvg(TAB_ICONS[group.id] ?? '', 18));
      tab.append(icon, h(this.doc, 'span', { class: 'aw-tab-label', text: t(group.labelKey) }));
      tab.addEventListener('click', () => this.selectGroup(group.id, false));
      tab.addEventListener('keydown', (event) => this.onTabKeydown(event as KeyboardEvent, group.id));
      tabbar.append(tab);
    }

    for (const group of GROUPS) {
      const panelEl = h(this.doc, 'div', {
        class: 'aw-tabpanel',
        attrs: {
          role: 'tabpanel',
          id: `aw-panel-${group.id}`,
          'aria-labelledby': `aw-tab-${group.id}`,
          tabindex: '0',
          hidden: true,
        },
      });
      this.renderGroup(panelEl, group.id);
      body.append(panelEl);
    }

    const footer = h(this.doc, 'footer', { class: 'aw-footer' }, [
      h(this.doc, 'span', { text: `a11y-widget ${VERSION}` }),
      h(this.doc, 'span', { text: t('settings.privacy') }),
    ]);

    panel.append(header, tabbar, body, footer);
    this.root.append(panel);

    this.panel = panel;
    this.titleEl = title;
    this.tabbar = tabbar;
    this.bodyEl = body;

    // Keyboard: Escape closes; Tab is trapped inside the dialog.
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        widget.close();
        return;
      }
      if (event.key !== 'Tab') return;
      const active = this.shadow.activeElement;
      const items = focusables(panel);
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!active || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // Restore selection and open state after a rebuild.
    this.selectGroup(this.activeGroup, false, false);
    if (this.openState) {
      panel.hidden = false;
      this.applyTriggerExpanded();
    }
    this.syncAll();
    this.applyTheme();
    this.updateActiveDot();
  }

  private renderGroup(container: HTMLElement, group: GroupId): void {
    const widget = this.widget;
    const t = (key: string) => widget.t(key);
    const modules = widget.listModules().filter((module) => module.group === group);
    let rendered = false;

    for (const module of modules) {
      const ctx = widget.moduleContext(module.id);
      if (!ctx) continue;
      const section = h(this.doc, 'section', { class: 'aw-section' });
      const headingId = `a11y-section-${module.id}`;
      const heading = h(this.doc, 'h3', {
        class: 'aw-section-title',
        text: t(module.titleKey),
        attrs: { id: headingId },
      });
      section.append(heading);

      const controls = widget.controlsOf(module.id);
      for (const spec of controls) {
        for (const el of this.buildControl(spec)) section.append(el);
      }

      for (const action of module.actions ?? []) {
        if (action.hidden) continue;
        if (action.supports && !action.supports()) continue;
        const button = h(this.doc, 'button', {
          class: 'aw-btn',
          text: t(action.labelKey),
          attrs: { type: 'button' },
        });
        button.addEventListener('click', () => widget.runAction(action.id));
        if (action.hintKey) {
          const wrap = h(this.doc, 'div', { class: 'aw-button-row' }, [button]);
          section.append(wrap, h(this.doc, 'p', { class: 'aw-hint', text: t(action.hintKey) }));
        } else {
          section.append(h(this.doc, 'div', { class: 'aw-button-row' }, [button]));
        }
      }

      if (module.render) {
        try {
          module.render(section, ctx);
        } catch (error) {
          if (widget.options.debug) console.error('[a11y-widget] render error', error);
        }
      }

      // Contrast feedback for the colour section.
      if (module.id === 'colour') {
        const feedback = h(this.doc, 'div', { class: 'aw-contrast' });
        const label = h(this.doc, 'span', { text: `${t('control.contrastRatio')}: ` });
        const badge = h(this.doc, 'span', { class: 'aw-badge', attrs: { 'data-level': 'fail' } });
        feedback.append(label, badge);
        section.append(feedback);
        const update = () => {
          try {
            const info = contrastFeedback(ctx);
            badge.textContent = `${info.ratio.toFixed(2)}:1 · ${t(`contrast.${info.level === 'AA-large' ? 'aaLarge' : info.level === 'fail' ? 'fail' : info.level.toLowerCase()}`)}`;
            badge.setAttribute('data-level', info.level);
          } catch {
            /* ignore */
          }
        };
        update();
        this.syncers.push(update);
      }

      container.append(section);
      rendered = true;
    }

    if (!rendered) {
      container.append(h(this.doc, 'p', { class: 'aw-status', text: t('common.none') }));
    }
  }

  // -------------------------------------------------------------- controls ---

  private buildControl(spec: ControlSpec): HTMLElement[] {
    const doc = this.doc;
    const widget = this.widget;
    const t = (key: string) => widget.t(key);
    const safe = spec.id.replace(/[^a-z0-9]+/gi, '-');
    const labelId = `a11y-label-${safe}`;
    const inputId = `a11y-input-${safe}`;
    const out: HTMLElement[] = [];
    const hint = spec.hintKey ? h(doc, 'p', { class: 'aw-hint', text: t(spec.hintKey) }) : null;

    if (spec.kind === 'switch') {
      const row = h(doc, 'div', { class: 'aw-row' });
      const label = h(doc, 'span', { class: 'aw-label-text', text: t(spec.labelKey), attrs: { id: labelId } });
      const button = h(doc, 'button', {
        class: 'aw-switch',
        attrs: { type: 'button', role: 'switch', 'aria-labelledby': labelId, 'aria-checked': 'false' },
      });
      setHtml(button, '<span class="aw-track" aria-hidden="true"><span class="aw-thumb"></span></span>');
      const sync = () => button.setAttribute('aria-checked', String(widget.isOn(spec.id)));
      sync();
      this.syncers.push(sync);
      button.addEventListener('click', () => widget.set(spec.id, !widget.isOn(spec.id)));
      row.append(label, button);
      out.push(row);
    } else if (spec.kind === 'range') {
      const row = h(doc, 'div', { class: 'aw-row aw-row-range' });
      const label = h(doc, 'label', {
        class: 'aw-label-text',
        text: t(spec.labelKey),
        attrs: { for: inputId },
      });
      const min = spec.min ?? 0;
      const max = spec.max ?? 100;
      const step = spec.step ?? 1;
      const format = (value: number) => {
        const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
        return `${value.toFixed(decimals)}${spec.unit ? (spec.unit === '%' ? '%' : spec.unit) : ''}`;
      };
      const input = h(doc, 'input', {
        class: 'aw-range',
        attrs: {
          id: inputId,
          type: 'range',
          min: String(min),
          max: String(max),
          step: String(step),
          'aria-describedby': `${inputId}-out`,
        },
      }) as HTMLInputElement;
      const output = h(doc, 'output', {
        class: 'aw-output',
        attrs: { id: `${inputId}-out`, for: inputId, 'aria-live': 'off' },
      });
      const dec = h(doc, 'button', {
        class: 'aw-step',
        text: '\u2212',
        attrs: { type: 'button', 'aria-label': `${t('common.decrease')}: ${t(spec.labelKey)}` },
      });
      const inc = h(doc, 'button', {
        class: 'aw-step',
        text: '+',
        attrs: { type: 'button', 'aria-label': `${t('common.increase')}: ${t(spec.labelKey)}` },
      });
      const sync = () => {
        const value = Number(widget.get(spec.id));
        input.value = String(value);
        output.textContent = format(value);
        input.setAttribute('aria-valuetext', format(value));
        const pct = ((value - min) / (max - min)) * 100;
        input.style.setProperty('--aw-fill', `${Math.max(0, Math.min(100, pct))}%`);
        dec.disabled = value <= min;
        inc.disabled = value >= max;
      };
      sync();
      this.syncers.push(sync);
      input.addEventListener('input', () => widget.set(spec.id, Number(input.value)));
      dec.addEventListener('click', () => widget.set(spec.id, Number(widget.get(spec.id)) - step));
      inc.addEventListener('click', () => widget.set(spec.id, Number(widget.get(spec.id)) + step));
      row.append(label, output, h(doc, 'span', { class: 'aw-stepper' }, [dec, inc]), input);
      out.push(row);
    } else if (spec.kind === 'select') {
      const row = h(doc, 'div', { class: 'aw-row' });
      const label = h(doc, 'label', {
        class: 'aw-label-text',
        text: t(spec.labelKey),
        attrs: { for: inputId },
      });
      const select = h(doc, 'select', {
        class: 'aw-select',
        attrs: { id: inputId },
      }) as HTMLSelectElement;
      for (const option of spec.options ?? []) {
        select.append(
          h(doc, 'option', {
            text: option.label ?? t(option.labelKey),
            attrs: { value: option.value },
          }),
        );
      }
      const sync = () => {
        select.value = String(widget.get(spec.id));
      };
      sync();
      this.syncers.push(sync);
      select.addEventListener('change', () => widget.set(spec.id, select.value));
      row.append(label, select);
      out.push(row);
    } else if (spec.kind === 'buttons') {
      const row = h(doc, 'div', { class: 'aw-row' });
      const label = h(doc, 'span', {
        class: 'aw-label-text',
        text: t(spec.labelKey),
        attrs: { id: labelId },
      });
      const group = h(doc, 'div', {
        class: 'aw-segmented',
        attrs: { role: 'group', 'aria-labelledby': labelId },
      });
      const buttons: HTMLButtonElement[] = [];
      for (const option of spec.options ?? []) {
        const button = h(doc, 'button', {
          class: 'aw-seg',
          text: option.label ?? t(option.labelKey),
          attrs: { type: 'button', 'aria-pressed': 'false' },
        }) as HTMLButtonElement;
        const sync = () => {
          button.setAttribute('aria-pressed', String(widget.get(spec.id) === option.value));
        };
        sync();
        this.syncers.push(sync);
        button.addEventListener('click', () => widget.set(spec.id, option.value));
        buttons.push(button);
        group.append(button);
      }
      row.append(label, group);
      out.push(row);
    } else if (spec.kind === 'color') {
      const row = h(doc, 'div', { class: 'aw-row' });
      const label = h(doc, 'label', {
        class: 'aw-label-text',
        text: t(spec.labelKey),
        attrs: { for: inputId },
      });
      const input = h(doc, 'input', {
        class: 'aw-color',
        attrs: { id: inputId, type: 'color' },
      }) as HTMLInputElement;
      const value = h(doc, 'span', { class: 'aw-color-value' });
      const reset = h(doc, 'button', {
        class: 'aw-btn aw-btn-quiet aw-btn-icon',
        text: '\u21ba',
        attrs: { type: 'button', 'aria-label': `${t('common.reset')}: ${t(spec.labelKey)}` },
      });
      const fallback = spec.id.includes('background') ? '#ffffff' : '#000000';
      const sync = () => {
        const current = String(widget.get(spec.id) ?? '');
        input.value = /^#[0-9a-f]{6}$/i.test(current) ? current : fallback;
        value.textContent = current || t('common.default');
      };
      sync();
      this.syncers.push(sync);
      input.addEventListener('input', () => widget.set(spec.id, input.value));
      reset.addEventListener('click', () => widget.set(spec.id, ''));
      row.append(label, h(doc, 'span', { class: 'aw-color-wrap' }, [input, value, reset]));
      out.push(row);
    }

    if (hint) out.push(hint);
    return out;
  }

  // ---------------------------------------------------------------- state ---

  private syncAll(): void {
    for (const sync of this.syncers) {
      try {
        sync();
      } catch {
        /* a single broken control must not break the rest */
      }
    }
  }

  private applyTheme(): void {
    const choice = String(this.widget.get('settings.theme') ?? 'auto');
    let theme: 'light' | 'dark' = 'light';
    if (choice === 'dark') theme = 'dark';
    else if (choice === 'light') theme = 'light';
    else if (this.widget.options.theme !== 'auto') theme = this.widget.options.theme;
    else theme = this.win.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    this.host.setAttribute('data-theme', theme);
    this.host.setAttribute('dir', localeDirection(this.widget.locale));
    this.host.setAttribute('lang', this.widget.locale);
  }

  private updateTriggerVisibility(): void {
    const hiddenByUser = this.widget.isOn('settings.triggerHidden');
    const hiddenByMobile =
      this.widget.options.hideOnMobile && (this.win.innerWidth ?? 1024) < 540;
    const hidden = hiddenByUser || hiddenByMobile;
    if (this.customTrigger) {
      this.customTrigger.style.setProperty('display', hidden ? 'none' : '', 'important');
    } else {
      (this.trigger as HTMLElement).style.setProperty('display', hidden ? 'none' : '');
    }
    if (hidden && this.openState) this.widget.close();
  }

  private updateActiveDot(): void {
    const dot = this.trigger.querySelector?.('[data-a11y-trigger-dot]');
    if (!dot) return;
    const active = this.widget.listControls().some((spec) => {
      const value = this.widget.get(spec.id);
      return value !== spec.default;
    });
    this.trigger.setAttribute('data-active', String(active));
  }

  private applyTriggerExpanded(): void {
    this.trigger.setAttribute('aria-expanded', String(this.openState));
  }

  private readPageVar(name: string): string {
    try {
      return this.win.getComputedStyle(this.doc.documentElement).getPropertyValue(name).trim();
    } catch {
      return '';
    }
  }

  // ----------------------------------------------------------------- tabs ---

  private selectGroup(group: GroupId, focusTab: boolean, focusTitle = false): void {
    this.activeGroup = group;
    for (const tab of Array.from(this.tabbar.querySelectorAll<HTMLElement>('[role="tab"]'))) {
      const selected = tab.id === `aw-tab-${group}`;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) tab.focus();
    }
    for (const panelEl of Array.from(this.bodyEl.querySelectorAll<HTMLElement>('[role="tabpanel"]'))) {
      panelEl.hidden = panelEl.id !== `aw-panel-${group}`;
    }
    const activePanel = this.bodyEl.querySelector<HTMLElement>(`#aw-panel-${group}`);
    if (focusTitle && activePanel) {
      const first = activePanel.querySelector<HTMLElement>('h3');
      first?.setAttribute('tabindex', '-1');
      first?.focus();
    }
    this.bodyEl.scrollTop = 0;
  }

  private onTabKeydown(event: KeyboardEvent, current: GroupId): void {
    const index = GROUPS.findIndex((group) => group.id === current);
    let next = index;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % GROUPS.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index - 1 + GROUPS.length) % GROUPS.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = GROUPS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const target = GROUPS[next];
    if (target) this.selectGroup(target.id, true);
  }

  // ----------------------------------------------------------- open/close ---

  open(): void {
    if (this.destroyed) return;
    if (!this.host.isConnected) this.mount();
    this.openState = true;
    this.panel.hidden = false;
    this.applyTriggerExpanded();
    this.selectGroup(this.activeGroup, false);
    this.syncAll();
    this.titleEl.focus();
  }

  close(): void {
    if (this.destroyed || !this.openState) return;
    this.openState = false;
    this.panel.hidden = true;
    this.applyTriggerExpanded();
    const target = this.customTrigger ?? this.trigger;
    try {
      target.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
  }

  toggle(): void {
    if (this.openState) this.close();
    else this.open();
  }

  isOpen(): boolean {
    return this.openState;
  }

  // ------------------------------------------------- communications / i18n ---

  announce(message: string, assertive = false): void {
    if (!message) return;
    const region = assertive ? this.liveAssertive : this.livePolite;
    region.textContent = '';
    const id = this.win.setTimeout(() => {
      region.textContent = message;
    }, 40);
    this.cleanups.push(() => this.win.clearTimeout(id));
  }

  setLocale(_locale: string): void {
    this.build();
    if (this.openState) this.titleEl.focus();
  }

  rebuild(): void {
    this.build();
  }
}
