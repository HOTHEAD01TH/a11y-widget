import type { A11yWidgetOptions } from '../core/types';
import type { A11yWidget } from '../core/widget';
import { initA11yWidget } from '../index';

/** Minimal structural type for Vue's App, so this file needs no Vue import. */
export interface VueAppLike {
  config: { globalProperties: Record<string, unknown> };
}

export interface A11yVuePlugin {
  install(app: VueAppLike): void;
  readonly widget: A11yWidget | null;
}

/**
 * Vue 3 / Nuxt plugin. No runtime dependency on Vue: anything with an
 * `install(app)` method is a valid Vue plugin.
 *
 * ```ts
 * // plugins/a11y-widget.ts (Nuxt) or main.ts (Vue)
 * import { createA11yWidgetPlugin } from 'a11y-widget/vue';
 * export default createA11yWidgetPlugin({ position: 'bottom-left' });
 * ```
 */
export function createA11yWidgetPlugin(options: A11yWidgetOptions = {}): A11yVuePlugin {
  let widget: A11yWidget | null = null;

  const start = () => {
    widget = initA11yWidget(options);
    const properties = appRef?.config.globalProperties as Record<string, unknown> | undefined;
    if (properties) properties.$a11y = widget;
  };

  let appRef: VueAppLike | null = null;

  return {
    install(app: VueAppLike) {
      appRef = app;
      if (typeof window === 'undefined') return;
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
      } else {
        start();
      }
    },
    get widget() {
      return widget;
    },
  };
}

/** Ready-made plugin with default options: `app.use(A11yWidgetPlugin)`. */
export const A11yWidgetPlugin: A11yVuePlugin = createA11yWidgetPlugin();

export default createA11yWidgetPlugin;
