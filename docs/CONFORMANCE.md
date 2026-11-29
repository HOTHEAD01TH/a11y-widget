# Accessibility Conformance Report — a11y-widget 1.0.0

VPAT®-style report (based on the ITI VPAT 2.5 / WCAG 2.2 Edition structure).
**Scope: the accessibility widget's own user interface, and this project's marketing site in `site/`.**
Installing the script does not review a customer's existing pages. This report is not legal advice.

| Item | Value |
| --- | --- |
| Product | a11y-widget 1.0.0 |
| Report date | 2026-11-29 |
| Evidence run | 2026-11-29 (86 unit tests, Playwright on Chromium, Firefox and WebKit, axe on the open panel, site audit, Orca 46.1 speech log). Accessibility-tree snapshots in `evidence/aria/` are from 2026-11-26 and were not regenerated. |
| Standards | WCAG 2.2 Levels A and AA for the widget interface and for this site |
| Evaluation methods | Manual code/DOM review against ARIA APG; Playwright end-to-end tests on Chromium, Firefox and WebKit (keyboard, focus trap, tabs, reflow, remediation undo, Escape dismissal of the magnifier and alt tip); axe-core 4.10 WCAG 2.0/2.1/2.2 A and AA scan of the open panel on a clean page; `npm run site:audit` on six pages × light/dark × 320/768/1440; contrast computation for the new palette; Orca 46.1 speech log with Chrome |
| Environments | Linux, Chromium headless shell 159 (Playwright), Playwright Firefox, WebKit 27.2 (Playwright MiniBrowser). Chrome 157 for the Orca pass. No macOS, iOS, Android or Windows desktop was available. |
| Screen readers | **Orca 46.1 + Chrome 157, Linux, 2026-11-29.** Orca spoke the dialog, heading, tabs, slider names and values, the Bold text switch, and the live region “Bold text enabled”. Transcript: `evidence/at/orca-chrome.txt`. **NVDA, JAWS, VoiceOver and TalkBack were not run** — those programs do not run on this Linux host. Do not cite them as tested. |
| Contact | accessibility@example.com (replace before publishing) |

**Rating key.** Supports · Partially Supports · Does Not Support · Not Applicable · Not Evaluated.

> A rating of “Supports” means the criterion is met by the implementation and was checked by code
> review, automated tests, and — where speech is the requirement — the Orca 46.1 speech log.
> It does **not** mean NVDA, JAWS, VoiceOver or TalkBack were used.

## AT lab status

A screen-reader pass here is the utterance Orca sent to Speech Dispatcher, copied from Orca's
speech log. This host has no speaker, so a person did not hear it. The accessibility-tree captures
in `evidence/aria/` are supporting evidence, not a substitute.

| AT + browser | Platform | Status | Detail |
| --- | --- | --- | --- |
| Orca 46.1 + Chrome 157 | Linux (this host) | **Evaluated** | Dialog, heading level 2, Vision tab, text-size slider “100%”, Bold text switch “off” then “on”, live region “Bold text enabled”, Escape “collapsed”. Transcript: `evidence/at/orca-chrome.txt`. |
| NVDA + Firefox | Windows | **Not evaluated** | NVDA is Windows-only. This host is Linux. Protocol: `docs/AT-LAB-PROTOCOL.md`. |
| JAWS + Chrome | Windows | **Not evaluated** | JAWS is Windows-only and needs a commercial licence. |
| VoiceOver + Safari | macOS | **Not evaluated** | VoiceOver is macOS-only. |
| VoiceOver + Safari | iOS | **Not evaluated** | Requires an iOS device. |
| TalkBack + Chrome | Android | **Not evaluated** | Requires an Android device. |

The same names were also checked in the browser accessibility tree: first focus
`h2#a11y-widget-title` in Chromium, Firefox and WebKit; `Bold text` exposes `switch … [checked]`
after activation; axe-core reports **0** WCAG A/AA violations in all three engines on
`/demo/clean.html`.

---

## Evidence log (automated, reproducible)

| Date | Command / artifact | What it proves | Result |
| --- | --- | --- | --- |
| 2026-11-26 | `npm run evidence` → `evidence/aria/*-trigger.yml` | Trigger is exposed as a named `button` with expanded state | Pass (3 engines) |
| 2026-11-26 | `evidence/aria/*-dialog.yml` | Dialog named “Accessibility”, heading level 2, 9 named tabs with selection, named switches/sliders/selects, live status output | Pass (3 engines) |
| 2026-11-26 | `evidence/aria/*-toggled.yml` | State propagation: `switch "Bold text" [checked]` after activation | Pass (3 engines) |
| 2026-11-26 | `evidence/aria/*-navigation.yml` | Structure navigator exposes labelled search and jump buttons | Pass (3 engines) |
| 2026-11-26 | `evidence/aria/*.yml` | Trigger, dialog, switch state and structure navigator in the accessibility tree. Not regenerated on 2026-11-29; roles and names were not restructured. | Pass (recorded 2026-11-26, three engines) |
| 2026-11-29 | `npm test` | 86 unit tests, including Escape dismissal of the magnifier and alt tip, and remediation that does not invent a page language, a generic control name, or alt text from a camera filename | Pass |
| 2026-11-29 | `npx playwright test` | 53 passed, 1 skipped (WebKit does not Tab to links by default; that skip is asserted in the site test). Chromium, Firefox and WebKit: focus trap/return, Escape, shortcut, tabs, profiles, remediation and undo, skip link, persistence, 320 px reflow, axe on the open panel, Escape dismissal of the magnifier and alt tip | Pass. WebKit 27.2 launched. |
| 2026-11-29 | axe-core 4.10 inside the Playwright widget test | WCAG 2.0/2.1/2.2 A and AA on the open panel, clean page | 0 violations (Chromium, Firefox and WebKit) |
| 2026-11-29 | Orca 46.1 + Chrome 157 | Speech log while opening the panel, tabbing, toggling Bold text, and pressing Escape | Utterances in `evidence/at/orca-chrome.txt`, including “Bold text enabled” |
| 2026-11-29 | `npm run site:audit` | 5 pages × light/dark × 320/768/1440: axe A/AA + best practice, overflow, 44 px targets, launcher closed | 0 violations, 0 overflow (30 runs) |

---

## Table 1 — WCAG 2.2 Level A

| Criterion | Rating | Remarks |
| --- | --- | --- |
| 1.1.1 Non-text Content | Supports | Icons are decorative (`aria-hidden`), interactive icons carry text labels, the trigger has an accessible name, state is exposed as text via ARIA. |
| 1.2.1–1.2.3 Audio/Video (prerecorded) | Not Applicable | The widget presents no audio or video of its own. |
| 1.3.1 Info and Relationships | Supports | Native `button`/`input`/`select`, semantic headings, `role="dialog"`, `role="tablist"`/`tab`/`tabpanel`, `role="switch"` with `aria-checked`, grouped controls with `aria-labelledby`. Confirmed by accessibility-tree snapshots in three engines. |
| 1.3.2 Meaningful Sequence | Supports | Reading order follows visual order; the panel is a single column; no CSS reordering of focusable content. |
| 1.3.3 Sensory Characteristics | Supports | Every option has a textual label and a hint where the effect is not obvious; colour-vision options are named, not shown as swatches only. |
| 1.3.4 Orientation | Supports | Both orientations supported; no orientation lock. The panel becomes a full-screen sheet on short/narrow viewports. |
| 1.3.5 Identify Input Purpose | Supports | The only text input (profile name) is a user-chosen label; import is a file/textarea, and the file input has an explicit accessible name. Autocomplete is not applicable to these values. |
| 1.4.1 Use of Colour | Supports | Toggle state is conveyed by `aria-checked`/`aria-pressed` and thumb position, not colour alone; contrast feedback states a number and a text level. |
| 1.4.2 Audio Control | Not Applicable | No audio is played automatically. |
| 1.4.3 Contrast (Minimum) | Supports | Light: `#1c2833` on `#f7f4ec` (13.6:1), muted `#3d4c5c` on `#f7f4ec` (8.0:1), white on `#0b57c2` (6.6:1), white on `#0e7a34` (5.4:1), `#1c2833` on `#ffe56a` (11.9:1). Dark: `#f4f1e8` on `#12171c` (16.0:1), muted `#c5ced6` on `#12171c` (11.3:1). |
| 1.4.4 Resize Text | Supports | Panel text is fixed in px so the page's text-size feature cannot overflow it; browser zoom scales it to 200 % without loss (verified in the 320 px reflow test and manual zoom). |
| 1.4.5 Images of Text | Supports | No images of text; the trigger glyph is inline SVG plus an accessible name. |
| 1.4.10 Reflow | Supports | At 320×640 the panel is a full-screen sheet, `scrollWidth − innerWidth ≤ 1`; covered by a Playwright test. |
| 1.4.11 Non-text Contrast | Supports | Focus ring is a 3 px `#ffbf47` outline plus a 2 px black shadow (≥3:1 against both light and dark surfaces); control borders are `#c9d0da`/`#414a57` with text labels as the primary affordance. |
| 1.4.12 Text Spacing | Supports | The widget's own layout tolerates increased text spacing (no fixed-height text containers; rows grow). Spacing overrides are not applied to the widget itself. |
| 1.4.13 Content on Hover or Focus | Supports | The text magnifier and the alt-text tooltip can be dismissed with Escape without moving the pointer or keyboard focus. They stay dismissed until the pointer or focus leaves and comes back. The pointer can move onto either preview, and the text can be selected. Covered by unit tests and a Playwright test on Chromium, Firefox and WebKit. |
| 2.1.1 Keyboard | Supports | All controls are native and keyboard operable; the dialog traps Tab deliberately, Escape closes it; arrow keys switch tabs; a configurable shortcut opens the panel. |
| 2.1.2 No Keyboard Trap | Supports | The only focus loop is the modal dialog's Tab cycle, with Escape always available; closing returns focus to the trigger. |
| 2.1.4 Character Key Shortcuts | Supports | The shortcut includes a modifier (`Alt+A`), is configurable and can be disabled; no single-character shortcut is registered. |
| 2.2.1 Timing Adjustable | Supports | No time limits in the widget. Voice recognition restarts after silence but the user can stop it at any time. |
| 2.2.2 Pause, Stop, Hide | Supports | The widget has no moving or auto-updating content beyond short transitions, which are removed under `prefers-reduced-motion`. |
| 2.3.1 Three Flashes or Below Threshold | Supports | No flashing content is produced by the widget. |
| 2.4.1 Bypass Blocks | Supports | The panel opens directly from one button; there is no repeated block of content inside it. Page-level bypass is offered as a separate skip-link feature. |
| 2.4.2 Page Titled | Not Applicable | The widget is not a page/document. |
| 2.4.3 Focus Order | Supports | Focus moves trigger → dialog title → controls → close; tab order follows the visual order; no positive `tabindex`. |
| 2.4.4 Link Purpose (In Context) | Supports | Statement/feedback links have descriptive text; structure-list items include element type and name. |
| 2.4.5 Multiple Ways | Not Applicable | Not a set of web pages. |
| 2.4.6 Headings and Labels | Supports | One `h2` dialog title, `h3` per section, labels for every control; tabs are labelled. |
| 2.4.7 Focus Visible | Supports | Custom 3 px focus ring with contrasting shadow, retained even under dark/high-contrast modes; forced-colors uses the system highlight. |
| 2.4.11 Focus Not Obscured (Minimum) | Supports | Focus moves into the panel and the panel scrolls the focused control into view; the fixed footer does not overlap focusable rows. |
| 2.4.13 Focus Appearance | Supports | Ring area ≥ 2 px perimeter with ≥3:1 contrast in both themes. |
| 2.5.1 Pointer Gestures | Supports | No multipoint or path gestures; sliders are native range inputs with −/+ alternatives. |
| 2.5.2 Pointer Cancellation | Supports | Native buttons activate on click/up; the optional click guard cancels tremor-induced drags. |
| 2.5.3 Label in Name | Supports | Visible labels are contained in accessible names; icon-only buttons use `aria-label` matching their tooltip text. |
| 2.5.4 Motion Actuation | Not Applicable | No device-motion input. |
| 2.5.7 Dragging Movements | Supports | No drag-only control. Range sliders have explicit increase/decrease buttons. |
| 2.5.8 Target Size (Minimum) | Supports | Interactive targets are 34–56 px; the smallest (range steppers and cursor-size segments) are 34×34 px, above the 24×24 minimum and spaced by ≥8 px. |
| 3.1.1 Language of Page | Supports | The host element carries `lang` equal to the widget locale, so the panel's language is exposed even when it differs from the site language. |
| 3.1.2 Language of Parts | Supports | All strings come from one locale table per panel; the language/direction selector labels are endonyms. |
| 3.2.1 On Focus | Supports | Focus never changes context. |
| 3.2.2 On Input | Supports | Options apply immediately and predictably; no automatic submission or navigation. Import applies only after an explicit button press. |
| 3.2.3 Consistent Navigation | Supports | Tab order and panel structure are identical every time it opens. |
| 3.2.4 Consistent Identification | Supports | The same control always has the same name; profiles are labelled consistently. |
| 3.2.6 Consistent Help | Not Applicable | Widget is not a page with help mechanisms. |
| 3.3.1 Error Identification | Supports | Failed import states “That file could not be read” in a visible status region and announces it. |
| 3.3.2 Labels or Instructions | Supports | Every control has a visible label; hints explain non-obvious effects (colour-vision simulation, automatic fixes, hover menus). |
| 3.3.3 Error Suggestion | Partially Supports | Import errors describe the failure but cannot suggest the exact JSON repair. Export → edit → re-import is documented. |
| 3.3.7 Redundant Entry | Not Applicable | No multi-step form. |
| 3.3.8 Accessible Authentication | Not Applicable | No authentication. |
| 4.1.2 Name, Role, Value | Supports | Native elements or complete ARIA; switch state kept in sync on every change (including preset changes); dialog name via `aria-labelledby`. Tree snapshots show names, roles and checked/selected state in all three engines. Orca spoke “Accessibility dialog”, “Accessibility heading level 2”, “Bold text switch off” and then “on”. |
| 4.1.3 Status Messages | Supports | Polite `role="status"` region for state changes, assertive `role="alert"` for errors and unsupported-browser notices; visible status text duplicates key messages. Outputs referenced by name use `aria-live="off"` so the slider value is not announced twice. Orca spoke the live region “Bold text enabled” once after the switch was turned on. |

## Table 2 — WCAG 2.2 Level AA

All Level A criteria above apply. AA-specific additions:

| Criterion | Rating | Remarks |
| --- | --- | --- |
| 1.2.4–1.2.5 Captions / Audio Description | Not Applicable | No media. Integrator hooks exist for the host site's media (`mediaHooks`). |
| 1.3.4 Orientation (AA) | Supports | See above. |
| 1.4.5 Images of Text (AA) | Supports | See above. |
| 1.4.10 Reflow (AA) | Supports | Automated 320 px test; panel switches to a full-screen sheet below 600 px and on short viewports. |
| 1.4.11 Non-text Contrast (AA) | Supports | See above. |
| 1.4.12 Text Spacing (AA) | Supports | See above. |
| 1.4.13 Content on Hover/Focus (AA) | Supports | Escape dismisses the magnifier and the alt tip. See the Level A remark. |
| 2.4.11 Focus Not Obscured (AA, 2.2) | Supports | See above. |
| 2.4.12 Focus Not Obscured (Enhanced) (AAA) | Not Evaluated | AAA not claimed. |
| 2.4.13 Focus Appearance (AAA in 2.2) | Supports | Implemented, but AAA is not claimed for the product as a whole. |
| 2.5.7 Dragging Movements (AA, 2.2) | Supports | See above. |
| 2.5.8 Target Size (AA, 2.2) | Supports | See above. |
| 3.2.6 Consistent Help (A, 2.2) | Not Applicable | Not a page. |
| 3.3.7 Redundant Entry (A, 2.2) | Not Applicable | No data collection. |
| 3.3.8 Accessible Authentication (AA, 2.2) | Not Applicable | No authentication. |
| 4.1.1 Parsing | Not Applicable | Obsolete in WCAG 2.2; markup is generated from the DOM API. |

### Additional EN 301 549 notes

- 9.2.1.1 (keyboard), 9.2.2.2 (focus), 9.2.4.3 (contrast) map to the criteria above.
- 11 (software) and 12 (documentation) are out of scope for a browser-rendered widget;
  documentation is plain HTML/Markdown.

---

## Table 3 — Functional performance criteria (VPAT section 2)

| Criterion | Rating | Remarks |
| --- | --- | --- |
| 302.1 Without Vision | Supports | Full keyboard access, programmatic names and state, live regions and structure navigation. Orca 46.1 spoke the dialog, controls and the Bold text live region (see “AT lab status”). NVDA, JAWS, VoiceOver and TalkBack were not run on this host. The built-in reader is optional and off by default. |
| 302.2 With Limited Vision | Supports | 200 % text, high-contrast themes, zoom, magnifier, strong focus; theme contrast measured. |
| 302.3 Without Perception of Colour | Supports | Colour-blind simulation is informational; state never relies on colour; underline/highlight link options. |
| 302.4 Without Hearing | Supports | No audio output required; speech reader is optional and user-triggered. |
| 302.5 With Limited Hearing | Supports | As above; no audio-only feedback. |
| 302.6 Without Speech | Supports | Voice control is optional; every action has a pointer/keyboard equivalent. |
| 302.7 With Limited Manipulation | Supports | 44 px targets option, spacing, large cursor, click guard, on-screen keyboard, no drag-only control. |
| 302.8 With Limited Reach and Strength | Supports | Fixed trigger with configurable offset; no gesture requirement. |
| 302.9 With Limited Language, Cognitive or Learning Abilities | Supports | Plain-language labels, hints, profiles, reading mode, focus mode, spacing; thirty languages; reading focus line. |
| 303.1 Assistive Technology Compatibility | Supports | Standard DOM/ARIA only, no canvas or custom-drawn controls. Orca 46.1 with Chrome spoke the widget. NVDA, JAWS, VoiceOver and TalkBack were not run on this host. |

---

## Table 4 — Success criteria not claimed

- WCAG AAA as a whole (contrast 7:1 is met in most pairs but not guaranteed for every accent
  combination a site owner may configure).
- A conformance claim for a customer's existing website. This report covers the widget interface and this site.
- Compliance with regional law (ADA, EAA, AODA, Section 508). This report is not legal advice.

## Evidence produced by this repository

- `npm test` — 86 unit tests (state, persistence, coercion, each feature's CSS/DOM effects,
  remediation undo, extraction heuristics, i18n completeness, colour maths, Escape dismissal of the
  magnifier and alt tip).
- `npm run test:e2e` — Playwright across Chromium, Firefox and WebKit: mount/open/close, focus
  return, Escape, shortcut, tab keyboard pattern, persistence after reload, profiles, remediation +
  undo, skip link, animation pause, 320 px reflow, Escape dismissal of the magnifier and alt tip,
  and an axe-core WCAG A/AA scan of the open panel on a clean page (zero violations on 2026-11-29,
  including WebKit).
- Manual: 200 % browser zoom, forced-colors emulation, `prefers-reduced-motion`, keyboard-only pass.
- `npm run evidence` — serialised accessibility trees for the trigger, open dialog, toggled switch
  and structure navigator in all three engines, plus machine-readable axe results:
  `evidence/aria/*.yml`, `evidence/axe.json`.
- Orca 46.1 + Chrome speech log: `evidence/at/orca-chrome.txt`.
- **Not performed:** listening passes with NVDA, JAWS, VoiceOver or TalkBack. Those programs do not
  run on this Linux host. `docs/AT-LAB-PROTOCOL.md` is the protocol for a Windows or Apple pass.

## Known defects / open items

1. NVDA, JAWS, VoiceOver and TalkBack have not been run. Orca 46.1 has. See “AT lab status”.
2. Fixed-position page elements can shift when colour filters are active (documented limitation of
   the page customisation, not of the widget UI).
3. Custom accent colours chosen by an integrator can fall below 4.5:1; the widget computes black or
   white foreground text for the trigger but cannot validate every combination. The colour pickers do
   show a live ratio.

## Statement of scope

This report covers the widget interface and this marketing site.

Prepared by: a11y-widget maintainers. Evidence run 2026-11-29 on Linux, Playwright 1.65.1
(Chromium, Firefox, WebKit 27.2) and Orca 46.1 with Chrome 157. A later NVDA, JAWS, VoiceOver or
TalkBack pass should replace the matching “Not evaluated” row. This report is evidence of the Orca
pass and the automated checks. It is not evidence that NVDA, JAWS, VoiceOver or TalkBack were used.
