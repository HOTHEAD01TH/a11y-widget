import type { ControlSpec, ControlValue, ModuleContext } from '../core/types';
import { BaseFeature } from './base';

interface ProfileDefinition {
  id: string;
  labelKey: string;
  bundle: Record<string, ControlValue>;
}

export const PROFILES: ProfileDefinition[] = [
  {
    id: 'blind',
    labelKey: 'profiles.blind',
    bundle: {
      'nav.skipLink': true,
      'nav.focusOutline': true,
      'nav.landmarkOutline': true,
      'text.highlightFocus': true,
      'media.pauseAnimations': true,
      'media.reduceMotion': true,
    },
  },
  {
    id: 'lowVision',
    labelKey: 'profiles.lowVision',
    bundle: {
      'text.size': 160,
      'text.lineHeight': 140,
      'text.letterSpacing': 6,
      'text.bold': true,
      'colour.mode': 'hcDark',
      'nav.focusOutline': true,
      'motor.cursorSize': 'medium',
      'motor.cursorHighlight': true,
    },
  },
  {
    id: 'colourBlind',
    labelKey: 'profiles.colourBlind',
    bundle: {
      'text.underlineLinks': true,
      'text.highlightLinks': true,
      'colour.saturation': 120,
      'media.pauseAnimations': false,
    },
  },
  {
    id: 'dyslexia',
    labelKey: 'profiles.dyslexia',
    bundle: {
      'text.size': 130,
      'text.lineHeight': 160,
      'text.letterSpacing': 8,
      'text.wordSpacing': 25,
      'text.dyslexiaFont': true,
      'reading.lineFocus': true,
      'media.pauseAnimations': true,
    },
  },
  {
    id: 'adhd',
    labelKey: 'profiles.adhd',
    bundle: {
      'reading.focusMode': true,
      'reading.lineFocus': true,
      'reading.contentSpacing': true,
      'media.pauseAnimations': true,
      'media.reduceMotion': true,
      'text.lineHeight': 140,
    },
  },
  {
    id: 'epilepsy',
    labelKey: 'profiles.epilepsy',
    bundle: {
      'media.seizure': true,
      'media.pauseAnimations': true,
      'media.reduceMotion': true,
      'media.stopAutoplay': true,
    },
  },
  {
    id: 'motor',
    labelKey: 'profiles.motor',
    bundle: {
      'motor.cursorSize': 'large',
      'motor.cursorHighlight': true,
      'motor.targets': true,
      'motor.spacing': true,
      'motor.clickGuard': true,
      'nav.focusOutline': true,
      'nav.skipLink': true,
    },
  },
  {
    id: 'cognitive',
    labelKey: 'profiles.cognitive',
    bundle: {
      'reading.mode': true,
      'reading.lineFocus': true,
      'reading.contentSpacing': true,
      'text.lineHeight': 150,
      'text.letterSpacing': 4,
      'media.pauseAnimations': true,
    },
  },
  {
    id: 'elderly',
    labelKey: 'profiles.elderly',
    bundle: {
      'text.size': 140,
      'text.lineHeight': 140,
      'text.underlineLinks': true,
      'nav.focusOutline': true,
      'motor.cursorSize': 'medium',
      'motor.targets': true,
    },
  },
];

export class ProfilesModule extends BaseFeature {
  readonly id = 'profiles';
  readonly group = 'profiles' as const;
  readonly titleKey = 'section.profiles';
  readonly controls: ControlSpec[] = [];

  private rerender: (() => void) | null = null;

  override sync(): void {
    this.rerender?.();
  }

  private isActive(ctx: ModuleContext, bundle: Record<string, ControlValue>): boolean {
    return Object.entries(bundle).every(([id, value]) => ctx.get(id) === value);
  }

  private applyBundle(ctx: ModuleContext, bundle: Record<string, ControlValue>, label: string): void {
    ctx.widget.batch(() => {
      for (const [id, value] of Object.entries(bundle)) ctx.widget.set(id, value);
    });
    ctx.announce(ctx.t('announce.profileApplied', { name: label }));
  }

  /**
   * Turn a profile off. Only controls that still hold the profile's value are
   * reset, so a setting the visitor changed by hand afterwards is kept.
   */
  private clearBundle(ctx: ModuleContext, bundle: Record<string, ControlValue>, label: string): void {
    ctx.widget.batch(() => {
      for (const [id, value] of Object.entries(bundle)) {
        if (ctx.get(id) === value) ctx.widget.reset(id);
      }
    });
    ctx.announce(ctx.t('announce.disabled', { name: label }));
  }

  render(container: HTMLElement, ctx: ModuleContext): void {
    const doc = ctx.doc;

    const intro = doc.createElement('p');
    intro.className = 'aw-hint';
    intro.textContent = ctx.t('profiles.intro');

    const grid = doc.createElement('div');
    grid.className = 'aw-profile-grid';

    const drawProfiles = () => {
      grid.textContent = '';
      for (const profile of PROFILES) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'aw-profile';
        const active = this.isActive(ctx, profile.bundle);
        button.setAttribute('aria-pressed', String(active));
        if (active) button.classList.add('is-active');
        const name = doc.createElement('span');
        name.textContent = ctx.t(profile.labelKey);
        const check = doc.createElement('span');
        check.className = 'aw-profile-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = active ? '✓' : '';
        button.append(name, check);
        button.addEventListener('click', () => {
          const label = ctx.t(profile.labelKey);
          if (active) this.clearBundle(ctx, profile.bundle, label);
          else this.applyBundle(ctx, profile.bundle, label);
          drawProfiles();
        });
        grid.append(button);
      }

      for (const custom of ctx.widget.getCustomProfiles()) {
        const row = doc.createElement('div');
        row.className = 'aw-profile-custom';
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'aw-profile';
        const active = this.isActive(ctx, custom.controls);
        button.setAttribute('aria-pressed', String(active));
        if (active) button.classList.add('is-active');
        const name = doc.createElement('span');
        name.textContent = custom.name;
        button.append(name);
        button.addEventListener('click', () => {
          if (active) this.clearBundle(ctx, custom.controls, custom.name);
          else this.applyBundle(ctx, custom.controls, custom.name);
          drawProfiles();
        });
        const remove = doc.createElement('button');
        remove.type = 'button';
        remove.className = 'aw-btn aw-btn-quiet aw-btn-icon';
        remove.setAttribute('aria-label', `${ctx.t('common.reset')} ${custom.name}`);
        remove.textContent = '×';
        remove.addEventListener('click', () => {
          ctx.widget.removeCustomProfile(custom.name);
          drawProfiles();
        });
        row.append(button, remove);
        grid.append(row);
      }
    };

    // Save-current-as-profile
    const saveRow = doc.createElement('div');
    saveRow.className = 'aw-save-profile';
    const nameInput = doc.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'aw-input';
    nameInput.maxLength = 60;
    nameInput.placeholder = ctx.t('profiles.namePlaceholder');
    nameInput.setAttribute('aria-label', ctx.t('profiles.namePlaceholder'));
    const saveButton = doc.createElement('button');
    saveButton.type = 'button';
    saveButton.className = 'aw-btn';
    saveButton.textContent = ctx.t('profiles.save');
    saveButton.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.focus();
        return;
      }
      ctx.widget.addCustomProfile(name, ctx.widget.getState());
      nameInput.value = '';
      drawProfiles();
      ctx.announce(ctx.t('common.saved'));
    });
    saveRow.append(nameInput, saveButton);

    const clear = doc.createElement('button');
    clear.type = 'button';
    clear.className = 'aw-btn aw-btn-quiet';
    clear.textContent = ctx.t('profiles.clear');
    clear.addEventListener('click', () => {
      // Reset every control and drop saved profiles, then redraw so no chip
      // stays marked as active.
      ctx.widget.reset();
      drawProfiles();
    });

    container.append(intro, grid, saveRow, clear);
    this.rerender = drawProfiles;
    drawProfiles();
  }

  destroy(): void {
    this.rerender = null;
  }
}
