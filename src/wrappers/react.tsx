'use client';

import * as React from 'react';
import type { A11yWidgetOptions } from '../core/types';
import type { A11yWidget as A11yWidgetInstance } from '../core/widget';

export interface A11yWidgetProps extends A11yWidgetOptions {
  /** Open the panel as soon as the widget is created. */
  autoOpen?: boolean;
  /** Called with the instance once mounted (React 18 StrictMode safe). */
  onReady?: (widget: A11yWidgetInstance) => void;
}

/**
 * Zero-markup React / Next.js component (App Router and Pages Router).
 *
 * - `'use client'` keeps it out of server components.
 * - All browser work happens in `useEffect`, so SSR and hydration are safe.
 * - The widget is a singleton; mounting the component twice is harmless.
 */
export function A11yWidget(props: A11yWidgetProps): null {
  const { autoOpen, onReady, ...options } = props;
  const optionsRef = React.useRef(options);
  optionsRef.current = options;

  React.useEffect(() => {
    let active = true;
    void import('../index').then(({ initA11yWidget }) => {
      if (!active) return;
      const widget = initA11yWidget(optionsRef.current);
      if (autoOpen) widget?.open();
      if (widget) onReady?.(widget);
    });
    return () => {
      // Deliberately does not destroy the global widget on unmount: the
      // toolbar should survive client-side route changes. Call
      // destroyA11yWidget() yourself if you really want it gone.
      active = false;
    };
    // Intentionally runs once; pass a new `key` to re-create with new options.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

/** Access the live instance from any client component. */
export function useA11yWidget(): A11yWidgetInstance | null {
  return (typeof window !== 'undefined' ? window.a11yWidget ?? null : null) satisfies A11yWidgetInstance | null;
}

export default A11yWidget;
