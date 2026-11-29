import type { ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { copyText, downloadText, setHtml } from '../core/dom';
import { LOCALE_CODES, LOCALE_LABELS } from '../i18n';
import { VERSION } from '../version';

export class SettingsModule extends BaseFeature {
  readonly id = 'settings';
  readonly group = 'settings' as const;
  readonly titleKey = 'section.settings';

  readonly controls: ControlSpec[] = [
    {
      id: 'settings.theme',
      group: 'settings',
      kind: 'select',
      labelKey: 'settings.theme',
      default: 'auto',
      options: [
        { value: 'auto', labelKey: 'settings.themeAuto' },
        { value: 'light', labelKey: 'settings.themeLight' },
        { value: 'dark', labelKey: 'settings.themeDark' },
      ],
      hidden: true,
    },
    {
      id: 'settings.triggerHidden',
      group: 'settings',
      kind: 'switch',
      labelKey: 'settings.hideButton',
      default: false,
      hidden: true,
    },
  ];

  override sync(): void {
    // State only; the UI subscribes to these two controls.
  }

  render(container: HTMLElement, ctx: ModuleContext): void {
    const doc = ctx.doc;

    const row = (labelText: string, control: HTMLElement, labelFor?: string): HTMLElement => {
      const wrap = doc.createElement('div');
      wrap.className = 'aw-row';
      const label = doc.createElement('label');
      label.className = 'aw-label-text';
      label.textContent = labelText;
      if (labelFor) label.htmlFor = labelFor;
      wrap.append(label, control);
      return wrap;
    };

    // Language
    const langSelect = doc.createElement('select');
    langSelect.className = 'aw-select';
    langSelect.id = 'a11y-settings-language';
    const auto = doc.createElement('option');
    auto.value = 'auto';
    auto.textContent = ctx.t('settings.langAuto');
    langSelect.append(auto);
    for (const code of LOCALE_CODES) {
      const option = doc.createElement('option');
      option.value = code;
      option.textContent = LOCALE_LABELS[code];
      langSelect.append(option);
    }
    langSelect.value = ctx.widget.locale;
    langSelect.addEventListener('change', () => {
      ctx.widget.setLocale(langSelect.value);
    });
    container.append(row(ctx.t('settings.language'), langSelect, langSelect.id));

    // Widget theme
    const themeSelect = doc.createElement('select');
    themeSelect.className = 'aw-select';
    themeSelect.id = 'a11y-settings-theme';
    for (const [value, key] of [
      ['auto', 'settings.themeAuto'],
      ['light', 'settings.themeLight'],
      ['dark', 'settings.themeDark'],
    ] as const) {
      const option = doc.createElement('option');
      option.value = value;
      option.textContent = ctx.t(key);
      themeSelect.append(option);
    }
    themeSelect.value = String(ctx.widget.get('settings.theme') ?? 'auto');
    themeSelect.addEventListener('change', () => ctx.widget.set('settings.theme', themeSelect.value));
    container.append(row(ctx.t('settings.theme'), themeSelect, themeSelect.id));

    // Shortcut hint (informational)
    if (ctx.widget.option('shortcut')) {
      const info = doc.createElement('p');
      info.className = 'aw-hint';
      info.textContent = `${ctx.t('settings.shortcut')}: ${shortcutText(ctx)}`;
      container.append(info);
    }

    // Export / import
    const exportButton = doc.createElement('button');
    exportButton.type = 'button';
    exportButton.className = 'aw-btn';
    exportButton.textContent = ctx.t('settings.export');
    const copyButton = doc.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'aw-btn aw-btn-quiet';
    copyButton.textContent = ctx.t('common.copy');
    const status = doc.createElement('p');
    status.className = 'aw-status';
    status.setAttribute('role', 'status');

    exportButton.addEventListener('click', () => {
      downloadText(doc, 'a11y-widget-settings.json', ctx.widget.exportSettings());
      status.textContent = ctx.t('announce.exported');
    });
    copyButton.addEventListener('click', () => {
      void copyText(doc, ctx.widget.exportSettings()).then((ok) => {
        status.textContent = ok ? ctx.t('common.copied') : ctx.t('announce.importFailed');
      });
    });

    const exportRow = doc.createElement('div');
    exportRow.className = 'aw-button-row';
    exportRow.append(exportButton, copyButton);

    const importArea = doc.createElement('textarea');
    importArea.className = 'aw-input aw-textarea';
    importArea.rows = 3;
    importArea.id = 'a11y-settings-import';
    importArea.placeholder = ctx.t('settings.importHint');
    importArea.setAttribute('aria-label', ctx.t('settings.importHint'));

    const importButton = doc.createElement('button');
    importButton.type = 'button';
    importButton.className = 'aw-btn';
    importButton.textContent = ctx.t('settings.import');
    importButton.addEventListener('click', () => {
      const ok = ctx.widget.importSettings(importArea.value);
      status.textContent = ok ? ctx.t('announce.imported') : ctx.t('announce.importFailed');
      if (ok) {
        importArea.value = '';
        themeSelect.value = String(ctx.widget.get('settings.theme') ?? 'auto');
        langSelect.value = ctx.widget.locale;
      }
    });

    const fileInput = doc.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/json,.json';
    fileInput.className = 'aw-file';
    fileInput.id = 'a11y-settings-file';
    fileInput.setAttribute('aria-label', ctx.t('settings.import'));
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importArea.value = String(reader.result ?? '');
        importButton.click();
      };
      reader.onerror = () => {
        status.textContent = ctx.t('announce.importFailed');
      };
      reader.readAsText(file);
    });

    const importRow = doc.createElement('div');
    importRow.className = 'aw-button-row';
    importRow.append(importButton, fileInput);

    // Hide / show the floating trigger. A switch (not a one-way button) so the
    // trigger can be restored from the panel opened with the keyboard shortcut.
    const hideRow = doc.createElement('div');
    hideRow.className = 'aw-row';
    const hideLabel = doc.createElement('span');
    hideLabel.className = 'aw-label-text';
    hideLabel.id = 'a11y-hide-trigger-label';
    hideLabel.textContent = ctx.t('settings.hideButton');
    const hideSwitch = doc.createElement('button');
    hideSwitch.type = 'button';
    hideSwitch.className = 'aw-switch';
    hideSwitch.setAttribute('role', 'switch');
    hideSwitch.setAttribute('aria-labelledby', hideLabel.id);
    const hideChecked = ctx.widget.get('settings.triggerHidden') === true;
    hideSwitch.setAttribute('aria-checked', String(hideChecked));
    setHtml(hideSwitch, '<span class="aw-track" aria-hidden="true"><span class="aw-thumb"></span></span>');
    hideSwitch.addEventListener('click', () => {
      const next = ctx.widget.get('settings.triggerHidden') !== true;
      ctx.widget.set('settings.triggerHidden', next);
      hideSwitch.setAttribute('aria-checked', String(next));
    });
    hideRow.append(hideLabel, hideSwitch);

    // Reset with an inline confirmation (no window.confirm).
    const resetButton = doc.createElement('button');
    resetButton.type = 'button';
    resetButton.className = 'aw-btn aw-btn-danger';
    resetButton.textContent = ctx.t('settings.resetAll');
    const confirmBox = doc.createElement('div');
    confirmBox.className = 'aw-confirm';
    confirmBox.hidden = true;
    const confirmText = doc.createElement('p');
    confirmText.textContent = ctx.t('settings.resetConfirm');
    const confirmYes = doc.createElement('button');
    confirmYes.type = 'button';
    confirmYes.className = 'aw-btn aw-btn-danger';
    confirmYes.textContent = ctx.t('common.confirm');
    const confirmNo = doc.createElement('button');
    confirmNo.type = 'button';
    confirmNo.className = 'aw-btn aw-btn-quiet';
    confirmNo.textContent = ctx.t('common.cancel');
    confirmBox.append(confirmText, confirmYes, confirmNo);
    resetButton.addEventListener('click', () => {
      confirmBox.hidden = false;
      confirmYes.focus();
    });
    confirmNo.addEventListener('click', () => {
      confirmBox.hidden = true;
      resetButton.focus();
    });
    confirmYes.addEventListener('click', () => {
      ctx.widget.reset();
      confirmBox.hidden = true;
      themeSelect.value = String(ctx.widget.get('settings.theme') ?? 'auto');
      langSelect.value = ctx.widget.locale;
    });

    container.append(
      exportRow,
      importArea,
      importRow,
      hideRow,
      doc.createElement('hr'),
      resetButton,
      confirmBox,
      status,
    );

    // Statement and feedback links
    const links = doc.createElement('div');
    links.className = 'aw-links';
    const statement = ctx.widget.option('statementUrl');
    const feedback = ctx.widget.option('feedbackUrl');
    if (statement) {
      const a = doc.createElement('a');
      a.href = statement;
      a.textContent = ctx.t('settings.statement');
      a.rel = 'noopener';
      a.target = '_blank';
      links.append(a);
    }
    if (feedback) {
      const a = doc.createElement('a');
      a.href = feedback;
      a.textContent = ctx.t('settings.feedback');
      a.rel = 'noopener';
      links.append(a);
    }
    if (links.childElementCount > 0) container.append(links);

    const details = doc.createElement('details');
    details.className = 'aw-details';
    const summary = doc.createElement('summary');
    summary.textContent = ctx.t('settings.privacy');
    const p = doc.createElement('p');
    p.textContent = ctx.t('settings.privacyText');
    details.append(summary, p);
    container.append(details);

    const version = doc.createElement('p');
    version.className = 'aw-version';
    version.textContent = `${ctx.t('settings.about')} · a11y-widget ${VERSION}`;
    container.append(version);
  }
}

function shortcutText(ctx: ModuleContext): string {
  const shortcut = ctx.widget.option('shortcut');
  if (!shortcut) return '';
  return String(shortcut).replace(/\+/g, ' + ').toUpperCase();
}
