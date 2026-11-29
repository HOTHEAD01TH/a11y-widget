import type { ControlSpec, ControlValue, FeatureModule, ModuleContext } from '../core/types';

/**
 * Shared plumbing for every feature module.
 *
 * Modules implement `sync(ctx)`, which must be idempotent and reversible.
 * `apply()` is the widget-facing hook; `enable()`, `disable()` and `getState()`
 * are the per-feature API used by integrators, profiles and tests:
 *
 *   widget.enableFeature('text');      // all switches on, ranges unchanged
 *   widget.disableFeature('text');     // every control back to its default
 *   widget.getFeatureState('text');    // { 'text.size': 100, … }
 */
export abstract class BaseFeature implements FeatureModule {
  abstract readonly id: string;
  abstract readonly group: FeatureModule['group'];
  abstract readonly titleKey: string;
  abstract readonly controls: ControlSpec[];

  /** Recompute the module's effects from the current control values. */
  abstract sync(ctx: ModuleContext): void;

  apply(ctx: ModuleContext): void {
    this.sync(ctx);
  }

  /** Turn on every switch the module owns (ranges/selects keep their values). */
  enable(ctx: ModuleContext): void {
    for (const control of this.controls) {
      if (control.kind === 'switch') ctx.set(control.id, true);
    }
    this.sync(ctx);
  }

  /** Return every control the module owns to its default. */
  disable(ctx: ModuleContext): void {
    for (const control of this.controls) {
      ctx.set(control.id, control.resetValue ?? control.default);
    }
    this.sync(ctx);
  }

  getState(ctx: ModuleContext): Record<string, ControlValue> {
    const state: Record<string, ControlValue> = {};
    for (const control of this.controls) state[control.id] = ctx.get(control.id);
    return state;
  }
}
