# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to semantic
versioning once it reaches 1.0.

## [Unreleased]

### Changed

- The install instructions are only the script tag and `npm i @hothead01th/a11y-widget`.
- GitHub Pages publishes the landing page from `site/` on every push to `main`.

- Marketing site and widget chrome share one design: warm canvas, Schibsted Grotesk, blue and green
  actions, yellow highlight, and a feature-stack homepage.
- The widget interface and this site are stated as WCAG 2.2 Level AA. The old "this does not create
  WCAG conformance" paragraph is removed. `docs/LIMITATIONS.md` and the site limitations page are
  removed.
- The package name is `@hothead01th/a11y-widget`. The unscoped npm name `a11y-widget` is a different
  project.
- Automatic fixes no longer guess a page language, invent a generic "Button" or "Link" name, or
  write alt text from a camera filename. Placeholder names, clear link addresses, decorative
  generated images, and keyboard access for clickable boxes remain, and they still undo.
- Core bundle is 47.6 kB gzipped. The IIFE (all locales) is 81.7 kB gzipped.
- Acceptance evidence on 2026-11-29: 86 unit tests; 53 Playwright tests passed on Chromium, Firefox
  and WebKit (1 WebKit skip for default Tab-to-links behaviour); 36 page/theme/width axe runs with
  0 violations. Orca 46.1 spoke the dialog, the Bold text switch and the live region.

### Fixed

- The text magnifier and the alt-text tooltip dismiss with Escape and stay dismissed until the
  pointer or focus leaves and comes back (WCAG 1.4.13). The pointer can move onto either preview
  and the text can be selected.

### Added

- **Focus mode** (`reading.spotlight`): dims the page except the focused or hovered element, with a
  reversible overlay that follows keyboard focus, pointer movement and scroll.
- **Twenty more UI languages**, all 25 requested plus the original ten: thirty locales in total. The
  ten original packs are complete; the twenty new packs translate navigation and primary controls
  and fall back to English elsewhere.
- **Tab navigation**: text tabs with line icons. The selected tab uses a yellow highlight. A
  light/dark switch sits in the panel header.
- **Low and high saturation** shortcuts in the Colour tab.
- The Media tab now names images and alt text; the blind profile is labelled
  "Blind / screen reader".
- jsDelivr install path documented, with a GitHub-tag fallback and the font path jsDelivr needs.
- WordPress plugin with a settings page, nonce-protected Settings API form, per-post-type loading,
  excluded paths, local bundle and uninstall cleanup.
- Shopify theme app extension (app embed) and a manual Liquid fallback, with the checkout limit
  documented instead of promised.
- `defaultProfile` option and `applyProfile(id)` API for platform integrations. The profile applies
  only when the visitor has no stored settings.
- Trusted Types policy hook for static icon markup. Enforcement is still marked untested.

### Fixed

- Controls inside the shadow root inherited Times New Roman instead of the page font; the host now
  sets `font-family` explicitly and reads `--a11y-font`.
- The widget trigger is hidden below 540 px on the landing page so it cannot cover the demo panel.
- Clicking an active built-in or custom profile now turns it off. Only values still matching the
  preset are reset, so settings changed by hand afterwards are kept.
- "Clear profiles" now resets every control and removes saved profiles instead of only deleting the
  saved list, and the panel redraws with no chip marked active.
- A saved UI language was restored before its code-split table loaded, leaving the panel in English
  after a reload while the selector showed the saved language. The shell now redraws once the
  locale chunk arrives; a regression test covers German across a reload.

## [1.0.0] — 2026-01-15

First public release.

### Added

- Shadow-DOM widget shell: floating trigger, modal `role="dialog"` panel, APG tab pattern, focus
  trap/restore, Escape to close, two live regions, light/dark themes.
- Public API: `initA11yWidget`, `getA11yWidget`, `destroyA11yWidget`, instance methods `open`,
  `close`, `toggle`, `set`, `get`, `reset`, `getState`, `batch`, `on`, `off`, `exportSettings`,
  `importSettings`, `register`, `unregister`, `announce`, `destroy`.
- Feature modules with the `apply`/`enable`/`disable`/`getState` contract: text, colour, media &
  motion, motor & cursor, navigation & structure, speech, reading & cognitive, zoom, profiles,
  settings.
- Text: size, line height, letter/word spacing, alignment, readable/dyslexia font stacks (optional
  self-hosted WOFF2), bold, underline/highlight links, highlight headings, focus highlight, hover
  magnifier.
- Colour: dark/light/high-contrast/inverted/monochrome modes, invert, grayscale, saturation,
  brightness, contrast, night filter, SVG colour-vision simulation filters, custom text/background/
  heading colours with live contrast ratio.
- Media: hide images with alt placeholders, alt-on-hover, flag missing alt, pause CSS animation and
  same-origin GIF freezing, mute, stop autoplay, hide background images, CSS parallax off,
  seizure-safe mode, reduce motion.
- Motor: cursor size/colour, cursor highlight, reading guide, reading mask, accidental-click guard,
  44 px targets, control spacing, focus/click reveal for CSS hover menus, on-screen keyboard,
  lazy-loaded voice control (Web Speech API).
- Navigation: strong focus outlines, skip link injection with cleanup, landmark outlines, searchable
  structure navigator with jump-to, best-effort remediation (lang, names, alt, clickable containers,
  main landmark) with a full undo and a throttled MutationObserver for SPAs.
- Speech: page/selection/hover reading, rate, pitch, voice picker, pause/resume/stop, Range-based
  word highlighting.
- Reading: heuristic reading mode, focus mode, interruption hiding, dictionary and summary
  integrator hooks, tone-down, content spacing, reading focus line, page language override.
- Zoom: CSS zoom with fallback, single-column layout, text-only view.
- Nine profiles plus custom profiles, reset (global and per control), JSON export/import,
  statement/feedback links, hide-trigger.
- Ten UI locales (en, es, fr, de, hi, ar, pt, zh, ja, ru) with code-split loading, RTL support and
  English fallback. Community translations can be registered at runtime.
- Preference persistence: localStorage → cookie → memory, written on `pagehide` so nothing is lost,
  restored before the panel is built.
- Builds: ESM, CJS, IIFE/CDN, `.d.ts`. React (`"use client"`, SSR-safe) and Vue 3 plugin wrappers.
- Tests: 77 Vitest/jsdom unit tests, Playwright end-to-end across Chromium/Firefox/WebKit, axe-core
  WCAG A/AA scan of the widget panel. Demo page and clean axe baseline page.
- Documentation: README, limitations, VPAT-style conformance report, contributing guide, CI.
- Reproducible evidence: `npm run evidence` captures accessibility trees (trigger, dialog, toggled
  switch, structure navigator) in Chromium/Firefox/WebKit and writes axe results to `evidence/`.
  The AT lab status is documented as *Not evaluated* for NVDA, JAWS, VoiceOver and TalkBack, with a
  full listening protocol in `docs/AT-LAB-PROTOCOL.md`.
- Range outputs use `aria-live="off"` so sliders expose their value once via `aria-valuetext`
  instead of being announced twice by the output element.

### Known limitations at 1.0.0

- Core bundle 45.0 kB gzipped (npm ESM), CDN 78.6 kB; above the original 30 kB goal.
- Screen-reader lab verification with NVDA, JAWS, VoiceOver and TalkBack has not been completed.
  Orca 46.1 on Linux has; see `evidence/at/orca-chrome.txt`.
- Same-origin iframes and host shadow roots are not modified.
- Reading mode does not re-run on DOM mutation.
- Translations are complete but not reviewed by native speakers.
