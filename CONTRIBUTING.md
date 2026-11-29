# Contributing

Thanks for helping. This project is deliberately strict about honesty: features must work, and
anything that cannot work reliably must be labelled as best-effort or removed.

## Setup

```bash
npm install
npm run dev          # demo at http://localhost:4321/demo/ after `npm run demo`
npm test             # unit tests
npm run test:e2e     # build + Playwright (installs browsers separately)
npm run typecheck
npm run build        # ESM + CJS + IIFE + types
```

Playwright browsers: `npx playwright install chromium firefox webkit`.

## Ground rules

1. **No runtime dependencies.** The bundle must stay dependency-free. Dev dependencies are fine.
2. **Everything reversible.** Page customisation goes through `ctx.style`, `ctx.attr`,
   `ctx.element` or your own teardown registered with `ctx.onDestroy`. `.destroy()` must leave no
   `data-a11y-*` attribute, style sheet, element or listener behind.
3. **No author overrides.** Remediation must only fill missing attributes; never replace values the
   author set.
4. **No network calls.** User-triggered integrator hooks are the only exception (and they are the
   integrator's code, not ours).
5. **Accessibility first.** Every control uses a native element or a complete ARIA pattern, keeps
   `aria-checked`/`aria-pressed` in sync, and is reachable by keyboard.
6. **No fake claims.** If a browser cannot do it, hide the control and document the alternative.
   Update `docs/CONFORMANCE.md` when behaviour changes.
7. **Tests.** New modules need unit tests for their CSS/attribute effects and their cleanup. UI
   changes need a Playwright test if they affect focus, tabs or announcements.

## Adding a feature module

```ts
import type { FeatureModule } from '../core/types';

export class MyModule implements FeatureModule {
  id = 'my';
  group = 'vision' as const;
  titleKey = 'section.text';
  controls = [
    { id: 'my.option', group: 'vision' as const, kind: 'switch' as const, labelKey: 'control.bold', default: false },
  ];
  apply(ctx) {
    ctx.style('main', ctx.isOn('my.option') ? 'html[data-a11y-my] body { /* … */ }' : null);
    ctx.attr('my', ctx.isOn('my.option') ? 'true' : null);
  }
}
```

Register it in `src/features/index.ts`. Control ids must be prefixed with the module id. Add the
strings to `src/i18n/en.ts` and to every locale file — typechecking enforces the key set.

## Locales

Copy the structure of `src/i18n/en.ts`, translate values only, register in `src/i18n/index.ts`.
Keep placeholders like `{name}` and `{count}` intact. RTL is automatic for languages listed in
`RTL_LANGUAGES`.

## Pull requests

- One logical change per PR, with a description of user impact.
- Run `npm run typecheck && npm test && npm run build` before pushing.
- Update `CHANGELOG.md` under “Unreleased”.
- If you touch the UI, include a screenshot at 320 px and 1280 px, light and dark.
- If you change a conformance-relevant behaviour, update the VPAT table row and its evidence.

## Reporting accessibility bugs

Please include: browser and version, assistive technology and version, OS, steps, expected vs
actual, and whether `prefers-reduced-motion`/forced-colors were active. A minimal reproduction page is
worth more than a screenshot.

## Code style

- TypeScript strict, no `any` in public types, no `eval`/`Function`.
- Prefer small functions and explicit types at module boundaries.
- Comments explain *why*, not *what*.
- Keep files focused; the UI shell should not know feature internals.

## License

By contributing you agree that your work is released under the MIT license.
