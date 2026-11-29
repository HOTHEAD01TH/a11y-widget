# Acceptance checklist

Status on **2026-11-27**. A criterion is only marked Pass when the result was reproduced here.
Blocked items are not silently marked done.

| # | Criterion | Status | Evidence / blocker |
| --- | --- | --- | --- |
| 1 | axe-core 0 violations on every page, light and dark | **Pass** | `npm run site:audit`: 6 pages × 2 themes × 3 widths = 36 runs, all 0. Includes best-practice rules. |
| 2 | All text passes AA contrast; body AAA where intended | **Pass (automated)** | axe `color-contrast` 0 in both themes. Body pairs were chosen above 7:1; accent-on-soft pairs above 4.5:1. Manual spot checks in `docs/DESIGN-RATIONALE.md`. |
| 3 | Keyboard-only navigation end to end | **Pass (Chromium/Firefox)** | Browser suite covers skip link, tabs/arrow keys, focus trap/return and Escape. WebKit's link-tab test is skipped because Safari does not Tab to links by default; the skip link remains first in the DOM. |
| 4 | Works at 320px, 768px and 1440px | **Pass** | 36 audit runs report 0px horizontal overflow; 320px table/code regions scroll locally and are focusable. |
| 5 | Launcher visible, panel closed by default | **Pass** | Site audit checks the trigger and `panel.hidden` on every run. Hero "Try it live" opens the panel; site test covers it. |
| 6 | Live hero demo uses real widget API | **Pass** | Site test toggles `text.dyslexiaFont` and resets; manual check of contrast and reading mode. |
| 7 | WordPress plugin installs on a fresh WordPress | **Blocked** | Zip is built and PHP syntax parses, but this host has no PHP/MySQL or WordPress. Follow `docs/COMPATIBILITY.md` to record the install. |
| 8 | Shopify extension installs on a dev store | **Blocked** | Extension files and zip are built, but no Shopify development store or CLI login is available. |
| 9 | Next.js app follows the written guide | **Not verified** | Complete App Router snippet exists; no Next.js app was scaffolded in this environment. |
| 10 | Conformance claim is this widget and this site | **Pass** | `docs/CONFORMANCE.md`. The limitations page and the old non-compliance paragraph are removed. |
| 11 | No analytics, cookies or third-party runtime requests | **Pass** | No analytics scripts; widget makes no network requests except the locally served font when readable font is enabled. |
| 12 | Semantic landmarks, skip link, visible focus, 44px targets | **Pass** | axe landmarks/heading order 0; site audit 44px target check 0 failures; skip link tested. |
| 13 | Light and dark themes persist | **Pass** | Site test toggles dark, reloads, and asserts the theme survives. |
| 14 | Images have dimensions and modern formats | **Pass** | Hero and install screenshots use AVIF/WebP with PNG fallback and explicit width/height. |
| 15 | Screen-reader matrix is honest | **Pass** | All AT rows are Untested with dates and reasons; no fabricated results. |
| 16 | Lighthouse 95+ on all four categories | **Pass** | Six pages: performance 99–100, accessibility 100, best practices 100, SEO 100. Raw JSON in `evidence/lighthouse/`. |

## Commands used

```bash
npm test
npm run test:e2e
npm run site:audit
npm run build
node scripts/package-platforms.mjs
```

## Known gaps

- WordPress, WooCommerce, page builders and cache plugins: untested live.
- Shopify Dawn and paid themes: untested live.
- NVDA, JAWS, VoiceOver, TalkBack: no listening pass.
- Trusted Types enforcement: policy hook exists; not audited under enforcement.
- Strict CSP style policy: the panel injects style sheets, so a policy without
  `style-src 'unsafe-inline'` will block it. This is documented as a limitation.
