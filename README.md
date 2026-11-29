# a11y-widget

A floating accessibility toolbar that any site can add in one line. Framework-agnostic, shadow-DOM
isolated, zero runtime dependencies, no tracking, no network calls.

The widget interface and this project's site meet WCAG 2.2 Level AA. See
[docs/CONFORMANCE.md](docs/CONFORMANCE.md).

---

## 1. Install

**CDN — one line, no build step** (put it in `<head>` for flash-free preference restore):

```html
<script src="https://cdn.jsdelivr.net/npm/@hothead01th/a11y-widget@1/dist/a11y-widget.iife.js" defer
        data-position="bottom-right" data-lang="auto"></script>
```

**npm**

```bash
npm i @hothead01th/a11y-widget
```

```ts
import { initA11yWidget } from '@hothead01th/a11y-widget';
initA11yWidget({ position: 'bottom-right', lang: 'auto' });
```

**React / Next.js** (App Router and Pages Router — the component carries `"use client"` and only
touches the browser inside `useEffect`):

```tsx
import { A11yWidget } from '@hothead01th/a11y-widget/react';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <A11yWidget position="bottom-right" lang="auto" />
      </body>
    </html>
  );
}
```

**Vue 3 / Nuxt**

```ts
// plugins/a11y-widget.ts
import { createA11yWidgetPlugin } from '@hothead01th/a11y-widget/vue';
export default createA11yWidgetPlugin({ lang: 'auto' });
```

**Plain HTML / WordPress / Shopify.** Add the CDN tag to the theme head. On Shopify, paste it into
`theme.liquid` before `</head>`; on WordPress, use a header/footer plugin or
`wp_enqueue_script` with `defer`. Nothing else is required.

The widget is a singleton. Including the script twice, or mounting the React component twice, is
safe and reuses the existing instance.

---

### Platform packages

Ready-made builds live in the repository and in `site/downloads/`:

- WordPress / WooCommerce plugin: `packaging/wordpress/a11y-widget/` and `site/downloads/a11y-widget-wordpress.zip`.
- Shopify theme app extension: `packaging/shopify/extensions/a11y-widget/` and `site/downloads/a11y-widget-shopify.zip`.
- Manual Shopify Liquid fallback: `packaging/shopify/a11y-widget.liquid`.

The step-by-step guides, CSP/SRI notes and verification checklists are on the `/install` page
(`site/install/index.html`). Live WordPress and Shopify installs are still untested; see
`docs/COMPATIBILITY.md`.

---

## 2. Options

| Option | Type | Default | Meaning |
| --- | --- | --- | --- |
| `position` | `bottom-right \| bottom-left \| top-right \| top-left \| center-right \| center-left` | `bottom-right` | Trigger placement. |
| `offset` | `number \| {x, y}` | `20` | Edge distance in CSS px. |
| `lang` | `'auto' \| ISO code` | `'auto'` | UI language. `auto` reads `<html lang>` then `navigator.languages`. |
| `defaultProfile` | built-in profile id | `''` | Applied only when the visitor has no saved settings (`dyslexia`, `lowVision`, `motor`, …). |
| `theme` | `'auto' \| 'light' \| 'dark'` | `'auto'` | Widget theme only (never forces the page theme). |
| `primary` | CSS colour | `#1a56db` | Accent colour (also reads `--a11y-primary` from `:root`). |
| `radius` | `string \| number` | `14px` | Corner radius (also `--a11y-radius`). |
| `icon` | SVG string or short text | accessibility glyph | Trigger icon. |
| `label` | string | translated | Accessible name for the trigger. |
| `trigger` | `HTMLElement` | `null` | Use your own element as the trigger. |
| `hideOnMobile` | boolean | `false` | Hide the floating trigger below 540 px (shortcut still opens it). |
| `features` | `string[]` | all | Allow-list of module ids (`text`, `colour`, `media`, `motor`, `navigation`, `speech`, `reading`, `zoom`, `profiles`, `settings`). |
| `excludeFeatures` | `string[]` | `[]` | Module ids to leave out. |
| `hiddenControls` | `string[]` | `[]` | Control ids to hide from the panel. |
| `shortcut` | string \| `false` | `'Alt+A'` | Open/close shortcut. |
| `zIndex` | number | `2147483000` | Widget stacking order. |
| `storageKey` | string | `a11y-widget:prefs` | localStorage key (preferences only). |
| `nonce` | string | auto from script tag | CSP nonce for injected `<style>` elements. |
| `restore` | boolean | `true` | Restore saved preferences. |
| `respectSystem` | boolean | `true` | On a first visit adopt `prefers-reduced-motion` and `prefers-contrast: more`. |
| `fontUrls` | `{readable?, dyslexia?}` | `{}` | Self-hosted WOFF2 URLs, fetched only when the font is enabled. |
| `dictionary` | `(word) => Result \| Promise<Result>` | – | Your dictionary lookup. The widget never calls the network itself. |
| `summary` | `(text) => string \| Promise<string>` | – | Your summariser hook. |
| `mediaHooks` | `{audioDescription?, captions?, transcript?}` | `{}` | Integrator callbacks for your own media. |
| `statementUrl` | string | `''` | Accessibility statement link. |
| `feedbackUrl` | string | `''` | “Report a barrier” link (URL or `mailto:`). |
| `onEvent` | `(name, detail) => void` | – | Ready/open/close/change/reset/profile/destroy/error. |
| `debug` | boolean | `false` | Console warnings for misconfiguration. |
| `prepaint` | boolean | `true` | Apply stored page preferences synchronously at script evaluation. |

All options are also readable from the CDN tag via `data-*`: `data-position`, `data-offset`,
`data-offset-y`, `data-lang`, `data-theme`, `data-primary`, `data-radius`, `data-icon`,
`data-label`, `data-profile`, `data-shortcut="false"`, `data-features="text,colour"`,
`data-exclude-features`, `data-hidden-controls`, `data-statement-url`, `data-feedback-url`,
`data-hide-on-mobile`, `data-restore`, `data-respect-system`, `data-z-index`, `data-debug`.

---

## 3. Public API

```ts
const w = initA11yWidget(options);       // null during SSR / no browser
w.open(); w.close(); w.toggle();
w.set('text.size', 150);                 // validates + clamps
w.enableFeature('text');                 // all switches on
w.disableFeature('text');                // module back to defaults
w.getFeatureState('text');               // { 'text.size': … }
w.get('text.size');                      // 150
w.applyProfile('dyslexia');              // one of the nine built-in presets
w.reset();                               // everything, including stored prefs
w.reset('text.size');                    // one control
w.reset('text');                         // one module
w.getState();                            // { 'text.size': 150, … }
w.batch(() => { w.set(…); w.set(…); });  // one apply + save pass
w.on('change', ({ id, value }) => {});
w.exportSettings(); w.importSettings(json);
w.register(customModule); w.unregister('demo');
w.announce('Saved');                     // polite live region
w.destroy();                             // removes every style, attribute and element
```

Helpers: `getA11yWidget()`, `destroyA11yWidget()`, `defaultModules()`, `contrastRatio(a, b)`.

Custom feature module (also usable for third-party plugins):

```ts
import type { FeatureModule } from '@hothead01th/a11y-widget';

const sepia: FeatureModule = {
  id: 'sepia',
  group: 'colour',
  titleKey: 'section.colour',
  controls: [
    { id: 'sepia.amount', group: 'colour', kind: 'range', labelKey: 'control.saturation',
      default: 0, min: 0, max: 100, step: 5 },
  ],
  apply(ctx) {
    const amount = ctx.get<number>('sepia.amount');
    ctx.style('filter', amount ? `html{filter:sepia(${amount / 100}) !important}` : null);
    ctx.attr('sepia', amount ? String(amount) : null);
  },
};

initA11yWidget().register(sepia);
```

Module ids must prefix their control ids (`sepia.amount`). Every effect must be removable from
`apply` so `.destroy()` and `.reset()` leave no residue.

---

## 4. Features

**Vision / text.** Size 75–200 %, line height, letter and word spacing, alignment, readable font
(bundled Atkinson Hyperlegible, 9 kB, fetched only when enabled), dyslexia font (prefers an
installed OpenDyslexic, hostable through `fontUrls`), bold text, underline/highlight links, highlight
headings, highlight focused element, hover/focus text magnifier.

**Colour & contrast.** Dark/light/high-contrast dark/high-contrast light/inverted/monochrome modes,
invert, grayscale, saturation, brightness, contrast, night filter, colour-vision **simulation**
(protanopia, deuteranopia, tritanopia, achromatopsia via SVG matrices), custom text/background/
heading colours with live WCAG contrast feedback.

**Motion, media & images.** Hide images (alt text shown as a placeholder), alt text on hover, flag
images missing alt, pause CSS animation/transition, mute media, stop autoplay, hide background
images, disable CSS parallax, seizure-safe mode (freeze + stop autoplay + hide flashing elements),
reduce motion. Same-origin animated GIFs are frozen to their current frame.

**Motor.** Large cursor (small/medium/large, black/white), cursor highlight, reading guide, reading
mask, accidental-click guard, 44 px targets, spaced controls, focus/click reveal for CSS hover
menus, on-screen keyboard, voice control (lazy-loaded).

**Navigation.** Strong focus outlines, injected skip link, landmark outlines, searchable page
structure navigator (headings, landmarks, links, fields, images) with jump-to and focus restore,
and reversible automatic fixes with a one-click undo (never overwrites author attributes).

**Speech.** Page/selection/hover reading with SpeechSynthesis, rate, pitch, voice selection,
pause/resume/stop, word-level highlight via Range rectangles (the DOM is never rewritten).
Off by default so it cannot talk over a screen reader unless asked to.

**Reading & cognitive.** Reading mode (heuristic main-content extraction), focus mode,
stop-interruptions CSS, dictionary hook, summary hook, tone-down colours, extra content spacing,
reading focus line, super focus (dims the page except the focused or hovered element), page
language/direction override.

**Zoom & layout.** Page zoom (CSS `zoom`, with a root-font fallback), single-column layout, text-only
view.

**Profiles.** Nine presets: blind / screen reader, low vision, colour-blind, dyslexia, ADHD,
epilepsy-safe, motor, cognitive, older users. Presets combine and click again to turn one off,
custom profiles can be saved,
applied and removed.

**Utility.** Per-control and global reset with inline confirmation, JSON export/import (file or
copy/paste), statement and feedback links, hide-trigger, widget light/dark theme, thirty UI languages.

Browser-dependent items are hidden when unsupported (voice control in Firefox, speech synthesis
where absent). Nothing fakes support.

---

## 5. Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Alt + A` (configurable) | Open/close the panel |
| `Tab` / `Shift + Tab` | Move inside the panel (focus is trapped while open) |
| `Escape` | Close and return focus to the trigger |
| `←` `→` `↑` `↓` `Home` `End` | Switch tabs (APG tabs pattern, automatic activation) |
| `Space` / `Enter` | Toggle switches and press buttons |

`Alt+A` can conflict with a site shortcut or a browser/AT command. Change it with
`shortcut: 'Alt+Shift+K'`, or disable it with `shortcut: false`. The widget is always reachable
through the visible trigger button.

---

## 6. Theming

Set CSS custom properties on `:root` (they inherit into the shadow root), or pass options:

```css
:root {
  --a11y-primary: #0f766e;
  --a11y-radius: 8px;
}
```

Widget-only properties (inside the shadow) include `--aw-bg`, `--aw-fg`, `--aw-muted`,
`--aw-surface`, `--aw-border`, `--aw-primary`, `--aw-on-primary`, `--aw-danger`, `--aw-focus`,
`--aw-shadow`, `--aw-font`. The light and dark palettes are defined in `src/ui/css.ts` and both
meet AA for normal text; `--aw-focus` is a 3 px ring with a contrasting outer shadow.

---

## 7. CSP

- No inline event handlers, no `eval`, no `new Function`, no remote code.
- Injected `<style>` elements receive the `nonce` option (read automatically from the script tag's
  `nonce` attribute for CDN use). Add `'nonce-…'` to `style-src`.
- Filter and cursor images use `data:` URIs → allow `img-src data:` if you use invert or a large
  cursor.
- Optional self-hosted fonts need `font-src` for their origin; no font is fetched otherwise.
- The widget makes **no** network requests of its own: no analytics, no CDN lookups, no beacons.

Recommended header for the CDN bundle:

```
Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.example.com;
  style-src 'self' 'nonce-…'; img-src 'self' data:; font-src 'self'
```

---

## 8. Translations

Thirty locales ship. Ten are complete packs: English, Spanish, French, German, Hindi, Arabic,
Portuguese, Chinese, Japanese, Russian. Twenty are core packs: Bulgarian, Croatian, Czech, Danish,
Dutch, Estonian, Finnish, Greek, Hungarian, Irish, Italian, Latvian, Lithuanian, Maltese, Norwegian,
Polish, Romanian, Slovak, Slovenian, Swedish. English is the fallback and the source of truth
(`src/i18n/en.ts`); complete packs are type-checked against it — a missing key fails
`npm run typecheck`. Core packs use `PartialMessages` and fall back key by key and the unit tests.

Add or improve a language:

1. Copy `src/i18n/en.ts` to `src/i18n/xx.ts`, translate the values, keep the keys.
2. Register it in `src/i18n/index.ts` (`LocaleCode`, `LOCALE_CODES`, `LOCALE_LABELS`, `LOADERS`).
3. Run `npm test`. Locales are code-split, so a new language costs no initial bytes.

RTL is automatic for Arabic (and any language added to the RTL list): the panel gets `dir="rtl"`
while the host page is left untouched. Integrators can also call
`registerMessages('xx', messages)` at runtime to supply a community translation without a rebuild.

---

## 9. Privacy

Preference data only. No cookies beyond the widget's own preference cookie (used only if
localStorage is unavailable), no fingerprinting, no analytics, no network calls. Preferences are
stored in the browser and can be exported or deleted by the user at any time. The optional
dictionary/summary/media/voice features only run when the user activates them, and voice
recognition is provided by the browser (audio is handled by the browser vendor under their policy,
not by this widget).

---

## 10. Size and performance

Measured with `npm run size` (esbuild minified, gzip):

| Artifact | Gzip |
| --- | --- |
| Core ESM (entry + shared chunk, all features, English) | **45.0 kB** |
| Per-locale chunk | 0.7–4.4 kB |
| Voice-control chunk (lazy) | ≈ 1.8 kB |
| CDN `a11y-widget.iife.js` (single file, all locales) | 78.6 kB |
| Bundled font (separate, on demand) | 9.4 kB |

**This misses the 30 kB core target stated in the brief.** The 30 kB goal is not achievable with
thirty bundled languages, a full panel and sixteen feature areas without dropping features. The size is
reported rather than hidden. The locale split removes ~27 kB from the npm core; a voice-only chunk
is separate. An integrator who needs a smaller payload can use `features` to load only page-effect
modules at build time via the module entry points in `src/features/`, or fork and remove modules.

Init is synchronous — 3–8 ms measured in Chromium at a 390×844 viewport on a desktop VM, not yet
profiled on a mid-range phone — and adds no layout shift (the host is a zero-size fixed overlay
containing an absolutely positioned trigger), uses passive
listeners for pointer tracking, and defers all expensive work (media scanning, text extraction,
voice) until the matching feature is enabled. The only asynchronous work on load is a lazy locale
chunk.

---

## 11. Browser support & degradation

Latest two versions of Chrome, Edge, Firefox and Safari, plus iOS Safari and Android Chrome.

- `CSS.supports` gates CSS zoom and filters; page zoom falls back to root font scaling.
- Voice control requires the Web Speech API (`SpeechRecognition`); the switch is hidden when absent.
- Speech synthesis is hidden when `speechSynthesis` is missing.
- GIF freezing needs a same-origin (or CORS-enabled) image; otherwise the image keeps animating and
  the limitation is documented.
- `forced-colors` and `prefers-reduced-motion` win over widget colour/motion options.
- Without `attachShadow` the widget does not mount (it does not fall back to leaking CSS).

---

## 12. Project layout, scripting, testing

```
src/
  core/       widget class, state, storage, style manager, i18n bridge, capabilities
  features/   one module per area (text, colour, media, motor, navigation, reading, zoom, …)
  ui/         shadow-DOM shell, dialog, tabs, controls, widget styles
  wrappers/   react.tsx, vue.ts, auto.ts (CDN entry)
  i18n/       en + 29 lazy-loaded locales
demo/         deliberately imperfect page + clean axe baseline page
site/         static marketing site: home, install, compatibility,
              conformance, changelog, downloads, panel captures, self-hosted fonts
packaging/    WordPress plugin and Shopify theme app extension sources
tests/unit/   Vitest + jsdom (84 tests)
tests/e2e/    Playwright (Chromium, Firefox, WebKit) + axe-core
```

```bash
npm install
npm run dev        # Vite dev server for /demo/
npm test           # 84 unit tests
npm run test:e2e   # build + Playwright on three engines
npm run evidence   # build + accessibility-tree and axe evidence into evidence/
npm run build      # ESM + CJS + IIFE + .d.ts
npm run size
```

**Landing page.** With the server running (`node scripts/serve.mjs` on port 4321), rebuild the
assets and check the page:

```bash
npm run build && npm run site:assets   # copy the IIFE and fonts into site/assets
npm run site:shots                     # re-capture the panel screenshots
npm run site:art                       # re-render og.png and apple-touch-icon.png
npm run site:audit                     # 5 pages × 2 themes × 3 widths: axe, overflow, targets
npm run site:build                     # assemble the static pages from scripts/site-pages
npm run site:package                   # copy bundles, rebuild zips and SRI
```

---

## 13. Conformance

The widget interface and this site are covered in
[docs/CONFORMANCE.md](docs/CONFORMANCE.md). The assistive-technology protocol is in
[docs/AT-LAB-PROTOCOL.md](docs/AT-LAB-PROTOCOL.md). Automated evidence is in `evidence/`.

## License

MIT.
