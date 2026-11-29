/**
 * Widget styles. Rendered inside a shadow root, so no selector can leak in or
 * out. Sizes are in px (not rem) so that changing the page's text size never
 * resizes the toolbar itself; browser zoom still scales it.
 */
export const WIDGET_CSS = `
:host {
  --aw-bg: #f7f4ec;
  --aw-fg: #1c2833;
  --aw-muted: #3d4c5c;
  --aw-surface: #fffdf8;
  --aw-surface-2: #efe6d4;
  --aw-border: #ddd3c2;
  --aw-primary: #0b57c2;
  --aw-on-primary: #ffffff;
  --aw-green: #0e7a34;
  --aw-yellow: #ffe56a;
  --aw-link: #0a4a9a;
  --aw-danger: #9d2218;
  --aw-focus: #1c2833;
  --aw-radius: 14px;
  --aw-offset-x: 20px;
  --aw-offset-y: 20px;
  --aw-shadow: 0 28px 60px -28px rgba(28, 40, 51, 0.55), 0 2px 8px rgba(28, 40, 51, 0.08);
  --aw-font: "Schibsted Grotesk", "Geist", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font: 15px/1.5 var(--aw-font);
  color-scheme: light;
}
:host([data-theme="dark"]) {
  --aw-bg: #12171c;
  --aw-fg: #f4f1e8;
  --aw-muted: #c5ced6;
  --aw-surface: #1a2128;
  --aw-surface-2: #28323c;
  --aw-border: #3d4c5a;
  --aw-primary: #9ec2ff;
  --aw-on-primary: #081018;
  --aw-green: #7ddea0;
  --aw-yellow: #ffe56a;
  --aw-link: #d4e4ff;
  --aw-danger: #ffb4a8;
  --aw-focus: #ffe56a;
  --aw-shadow: 0 28px 60px -20px rgba(0, 0, 0, 0.7);
  color-scheme: dark;
}
* { box-sizing: border-box; }
button, input, select, textarea { font-family: var(--aw-font); }
button { font: inherit; }
h2, h3, h4, p, ul { margin: 0; }
ul { padding: 0; list-style: none; }

.aw-sr-only {
  position: absolute !important;
  width: 1px; height: 1px;
  padding: 0; margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* ------------------------------------------------------------- trigger --- */
.aw-trigger {
  position: absolute;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 52px;
  min-height: 52px;
  padding: 0 14px;
  border-radius: var(--aw-radius);
  border: 2px solid #ffffff;
  background: var(--aw-primary);
  color: var(--aw-on-primary);
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.55), var(--aw-shadow);
  cursor: pointer;
  pointer-events: auto;
  transition: transform 120ms ease, box-shadow 120ms ease;
}
.aw-trigger:hover { transform: translateY(-1px); }
.aw-trigger:active { transform: translateY(0); }
.aw-trigger:focus-visible,
.aw-trigger:focus {
  outline: 3px solid var(--aw-focus);
  outline-offset: 3px;
}
.aw-trigger svg { display: block; width: 26px; height: 26px; }
.aw-trigger-text {
  font-weight: 700;
  font-size: 16px;
  letter-spacing: 0.01em;
}
.aw-trigger-dot {
  position: absolute;
  top: -4px; right: -4px;
  width: 12px; height: 12px;
  border-radius: 50%;
  background: var(--aw-focus);
  border: 2px solid #000;
  display: none;
}
.aw-trigger[data-active="true"] .aw-trigger-dot { display: block; }

/* --------------------------------------------------------------- panel --- */
.aw-panel {
  position: absolute;
  display: flex;
  flex-direction: column;
  width: min(390px, calc(100vw - 24px));
  max-height: calc(100vh - var(--aw-offset-y) - 74px);
  background: var(--aw-bg);
  color: var(--aw-fg);
  border: 1px solid var(--aw-border);
  border-radius: var(--aw-radius);
  box-shadow: var(--aw-shadow);
  overflow: hidden;
  pointer-events: auto;
  overscroll-behavior: contain;
}
.aw-panel[hidden] { display: none; }

.aw-header {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--aw-border);
  background: var(--aw-surface);
}
.aw-heading { flex: 1 1 auto; min-width: 0; }
.aw-title {
  font-size: 19px;
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.01em;
}
.aw-title:focus,
.aw-title:focus-visible { outline: none; }
.aw-subtitle {
  margin-top: 2px;
  font-size: 13px;
  color: var(--aw-muted);
}
.aw-close {
  flex: 0 0 auto;
  width: 44px; height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  border: 1px solid var(--aw-border);
  background: var(--aw-bg);
  color: var(--aw-fg);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}
.aw-close:hover { background: var(--aw-surface-2); }
.aw-close:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }

/* ---------------------------------------------------------------- tabs --- */
.aw-tabbar {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 4px;
  padding: 8px 10px 0;
  background: var(--aw-bg);
  border-bottom: 1px solid var(--aw-border);
}
.aw-tab {
  flex: 0 0 auto;
  min-height: 40px;
  padding: 0 10px;
  border: 0;
  border-bottom: 3px solid transparent;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--aw-muted);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.aw-tab:hover { color: var(--aw-fg); background: var(--aw-surface); }
.aw-tab[aria-selected="true"] {
  color: var(--aw-fg);
  border-bottom-color: var(--aw-primary);
  background: var(--aw-surface);
}
.aw-tab:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: -2px; }

.aw-body {
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 14px 14px;
  scrollbar-width: thin;
}
.aw-tabpanel:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: -3px; }

.aw-section { padding: 10px 0 6px; border-bottom: 1px solid var(--aw-border); }
.aw-section:last-child { border-bottom: 0; }
.aw-section-title {
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--aw-muted);
  margin: 6px 0 2px;
}

/* -------------------------------------------------------------- rows ---- */
.aw-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 4px 0;
}
.aw-row + .aw-row { border-top: 1px solid var(--aw-border); }
.aw-label-text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.aw-row-range { flex-wrap: wrap; }
.aw-row-range .aw-label-text { flex: 1 1 60%; }
.aw-range {
  flex: 1 1 100%;
  width: 100%;
  min-height: 32px;
  margin: 0;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  cursor: pointer;
}
.aw-range::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 999px;
  background: var(--aw-surface-2);
  border: 1px solid var(--aw-border);
}
.aw-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 24px; height: 24px;
  margin-top: -10px;
  border-radius: 50%;
  background: var(--aw-primary);
  border: 2px solid var(--aw-bg);
  box-shadow: 0 0 0 1px var(--aw-border), 0 1px 3px rgba(0, 0, 0, 0.35);
}
.aw-range::-moz-range-track {
  height: 6px;
  border-radius: 999px;
  background: var(--aw-surface-2);
  border: 1px solid var(--aw-border);
}
.aw-range::-moz-range-thumb {
  width: 22px; height: 22px;
  border-radius: 50%;
  background: var(--aw-primary);
  border: 2px solid var(--aw-bg);
  box-shadow: 0 0 0 1px var(--aw-border);
}
.aw-range:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; border-radius: 4px; }
.aw-output {
  min-width: 52px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  font-size: 14px;
  color: var(--aw-fg);
}
.aw-stepper {
  display: inline-flex;
  gap: 4px;
}
.aw-step {
  width: 34px; height: 34px;
  border-radius: 8px;
  border: 1px solid var(--aw-border);
  background: var(--aw-bg);
  color: var(--aw-fg);
  font-size: 18px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
}
.aw-step:hover { background: var(--aw-surface-2); }
.aw-step:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }

/* ------------------------------------------------------------ controls -- */
.aw-switch {
  flex: 0 0 auto;
  width: 56px; height: 34px;
  padding: 3px;
  border: 1px solid var(--aw-border);
  border-radius: 999px;
  background: var(--aw-surface-2);
  cursor: pointer;
  position: relative;
}
.aw-switch .aw-track {
  display: block;
  width: 100%; height: 100%;
  border-radius: 999px;
  background: transparent;
  position: relative;
}
.aw-switch .aw-thumb {
  display: block;
  width: 26px; height: 26px;
  border-radius: 50%;
  background: #ffffff;
  border: 1px solid #5b6472;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  transform: translateX(0);
  transition: transform 140ms ease;
}
.aw-switch[aria-checked="true"] { background: var(--aw-primary); border-color: var(--aw-primary); }
.aw-switch[aria-checked="true"] .aw-thumb { transform: translateX(20px); border-color: #ffffff; }
.aw-switch:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }

.aw-select, .aw-input {
  min-height: 40px;
  min-width: 0;
  max-width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--aw-border);
  border-radius: 9px;
  background: var(--aw-bg);
  color: var(--aw-fg);
  font-size: 14px;
}
.aw-select { flex: 0 0 auto; max-width: 60%; }
.aw-select:focus-visible, .aw-input:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 1px; }
.aw-textarea { width: 100%; resize: vertical; font-family: ui-monospace, monospace; font-size: 12px; margin-top: 6px; }
.aw-file {
  font-size: 13px;
  max-width: 100%;
  color: var(--aw-fg);
}
.aw-file::file-selector-button {
  min-height: 38px;
  margin-right: 8px;
  padding: 4px 10px;
  border: 1px solid var(--aw-border);
  border-radius: 8px;
  background: var(--aw-surface);
  color: var(--aw-fg);
  font: inherit;
  cursor: pointer;
}

.aw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 6px 12px;
  border-radius: 9px;
  border: 1px solid var(--aw-primary);
  background: var(--aw-primary);
  color: var(--aw-on-primary);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  text-align: center;
}
.aw-btn:hover { filter: brightness(1.06); }
.aw-btn:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }
.aw-btn-quiet {
  background: var(--aw-bg);
  color: var(--aw-fg);
  border-color: var(--aw-border);
}
.aw-btn-quiet:hover { background: var(--aw-surface-2); filter: none; }
.aw-btn-danger {
  background: transparent;
  color: var(--aw-danger);
  border-color: var(--aw-danger);
}
.aw-btn-icon { min-width: 40px; padding: 0; font-size: 20px; }

.aw-button-row { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }

.aw-segmented {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}
.aw-seg {
  min-height: 40px;
  min-width: 40px;
  padding: 4px 10px;
  border-radius: 9px;
  border: 1px solid var(--aw-border);
  background: var(--aw-bg);
  color: var(--aw-fg);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}
.aw-seg[aria-pressed="true"] {
  border-color: var(--aw-primary);
  box-shadow: inset 0 0 0 1px var(--aw-primary);
  background: var(--aw-surface-2);
}
.aw-seg:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }

.aw-color-wrap { display: flex; align-items: center; gap: 8px; }
.aw-color {
  width: 46px; height: 40px;
  padding: 0;
  border: 1px solid var(--aw-border);
  border-radius: 9px;
  background: transparent;
  cursor: pointer;
}
.aw-color:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }
.aw-color-value {
  font: 600 13px/1 ui-monospace, monospace;
  color: var(--aw-muted);
  min-width: 62px;
}

.aw-hint { font-size: 12.5px; color: var(--aw-muted); margin: 2px 0 6px; }
.aw-status { font-size: 13px; color: var(--aw-muted); margin: 6px 0; min-height: 1em; }
.aw-result {
  margin: 8px 0;
  padding: 8px;
  border: 1px solid var(--aw-border);
  border-radius: 9px;
  background: var(--aw-surface);
  font-size: 13.5px;
  overflow-wrap: anywhere;
}

.aw-contrast {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0 2px;
  font-size: 13px;
}
.aw-badge {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 12px;
  border: 1px solid currentColor;
}
.aw-badge[data-level="AAA"], .aw-badge[data-level="AA"] { color: #0f5132; background: #d1f0dd; }
.aw-badge[data-level="AA-large"] { color: #5c3d00; background: #ffe9b8; }
.aw-badge[data-level="fail"] { color: #7a1c14; background: #ffd9d4; }
:host([data-theme="dark"]) .aw-badge[data-level="AAA"],
:host([data-theme="dark"]) .aw-badge[data-level="AA"] { color: #052e16; background: #7ee2a8; }
:host([data-theme="dark"]) .aw-badge[data-level="AA-large"] { color: #2a1e00; background: #ffd166; }
:host([data-theme="dark"]) .aw-badge[data-level="fail"] { color: #450a0a; background: #ff9c92; }

/* ----------------------------------------------------------- profiles --- */
.aw-profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 8px 0;
}
.aw-profile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 48px;
  padding: 8px 10px;
  border: 1px solid var(--aw-border);
  border-radius: 10px;
  background: var(--aw-bg);
  color: var(--aw-fg);
  font-size: 13.5px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.aw-profile:hover { background: var(--aw-surface); }
.aw-profile.is-active { border-color: var(--aw-primary); box-shadow: inset 0 0 0 1px var(--aw-primary); }
.aw-profile:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }
.aw-profile-check { font-weight: 800; color: var(--aw-primary); }
.aw-profile-custom { display: flex; gap: 6px; align-items: stretch; }
.aw-profile-custom .aw-profile { flex: 1 1 auto; }
.aw-save-profile { display: flex; gap: 8px; margin: 8px 0; flex-wrap: wrap; }
.aw-save-profile .aw-input { flex: 1 1 130px; }
.aw-save-profile .aw-btn { flex: 0 0 auto; }

/* --------------------------------------------------------- structure ---- */
.aw-structure { margin-top: 10px; }
.aw-structure .aw-input { width: 100%; margin-bottom: 6px; }
.aw-structure-list { max-height: 260px; overflow-y: auto; padding-right: 4px; }
.aw-structure-group h4 { font-size: 12.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--aw-muted); margin: 8px 0 4px; }
.aw-structure-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  width: 100%;
  min-height: 36px;
  padding: 4px 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--aw-fg);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
.aw-structure-item:hover { background: var(--aw-surface); }
.aw-structure-item:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: -2px; }
.aw-tag {
  flex: 0 0 auto;
  font: 700 10.5px/1.6 ui-monospace, monospace;
  color: var(--aw-muted);
  border: 1px solid var(--aw-border);
  border-radius: 4px;
  padding: 0 4px;
}
.aw-structure-item span:last-child { overflow-wrap: anywhere; }

/* --------------------------------------------------- settings extras ---- */
.aw-links { display: flex; flex-wrap: wrap; gap: 12px; margin: 10px 0; }
.aw-links a { color: var(--aw-link); font-weight: 600; text-underline-offset: 3px; }
.aw-details { margin: 6px 0; border-top: 1px solid var(--aw-border); padding-top: 6px; }
.aw-details summary {
  min-height: 40px;
  display: flex;
  align-items: center;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
}
.aw-details summary:focus-visible { outline: 3px solid var(--aw-focus); outline-offset: 2px; }
.aw-details p { font-size: 12.5px; color: var(--aw-muted); margin: 4px 0 8px; }
.aw-version { font-size: 11.5px; color: var(--aw-muted); margin: 10px 0 2px; }
.aw-confirm {
  margin: 8px 0;
  padding: 10px;
  border: 1px solid var(--aw-danger);
  border-radius: 10px;
  background: var(--aw-surface);
}
.aw-confirm[hidden] { display: none; }
.aw-confirm p { font-size: 13.5px; margin-bottom: 8px; }
.aw-confirm .aw-btn { margin-right: 8px; }

.aw-footer {
  flex: 0 0 auto;
  padding: 8px 14px;
  border-top: 1px solid var(--aw-border);
  background: var(--aw-surface);
  font-size: 11.5px;
  color: var(--aw-muted);
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

/* ----------------------------------------------------------- positions -- */
:host([data-position="bottom-right"]) .aw-trigger { right: var(--aw-offset-x); bottom: var(--aw-offset-y); }
:host([data-position="bottom-left"]) .aw-trigger { left: var(--aw-offset-x); bottom: var(--aw-offset-y); }
:host([data-position="top-right"]) .aw-trigger { right: var(--aw-offset-x); top: var(--aw-offset-y); }
:host([data-position="top-left"]) .aw-trigger { left: var(--aw-offset-x); top: var(--aw-offset-y); }
:host([data-position="center-right"]) .aw-trigger { right: var(--aw-offset-x); top: 50%; transform: translateY(-50%); }
:host([data-position="center-left"]) .aw-trigger { left: var(--aw-offset-x); top: 50%; transform: translateY(-50%); }

:host([data-position="bottom-right"]) .aw-panel { right: var(--aw-offset-x); bottom: calc(var(--aw-offset-y) + 64px); }
:host([data-position="bottom-left"]) .aw-panel { left: var(--aw-offset-x); bottom: calc(var(--aw-offset-y) + 64px); }
:host([data-position="top-right"]) .aw-panel { right: var(--aw-offset-x); top: calc(var(--aw-offset-y) + 64px); }
:host([data-position="top-left"]) .aw-panel { left: var(--aw-offset-x); top: calc(var(--aw-offset-y) + 64px); }
:host([data-position="center-right"]) .aw-panel { right: calc(var(--aw-offset-x) + 64px); top: 50%; transform: translateY(-50%); }
:host([data-position="center-left"]) .aw-panel { left: calc(var(--aw-offset-x) + 64px); top: 50%; transform: translateY(-50%); }


/* ----------------------------------------------------------- product ui --- */
.aw-trigger {
  min-width: 56px;
  min-height: 56px;
  padding: 0 16px;
  border: 2px solid #ffffff;
  border-radius: 999px;
  background: var(--aw-primary);
  color: var(--aw-on-primary);
  box-shadow: 0 0 0 2px #1c2833, 0 14px 30px rgba(28, 40, 51, 0.28);
  transition: transform 160ms ease, box-shadow 160ms ease;
}
.aw-trigger:hover {
  transform: translateY(-1px);
  box-shadow: 0 0 0 2px #1c2833, 0 18px 36px rgba(28, 40, 51, 0.34);
}
.aw-trigger:focus,
.aw-trigger:focus-visible {
  outline: 3px solid #1c2833;
  outline-offset: 3px;
  box-shadow: 0 0 0 3px #ffe56a, 0 14px 30px rgba(28, 40, 51, 0.28);
}
.aw-trigger-dot {
  background: var(--aw-yellow);
  border-color: #1c2833;
}

.aw-panel {
  width: min(400px, calc(100vw - 24px));
  border: 1px solid var(--aw-border);
  border-radius: 18px;
  background: var(--aw-bg);
  box-shadow: var(--aw-shadow);
}
.aw-header {
  padding: 18px 16px 14px;
  gap: 12px;
  align-items: flex-start;
  background: transparent;
  border-bottom: 0;
}
.aw-title {
  font-family: var(--aw-font);
  display: inline;
  font-size: 22px;
  line-height: 1.15;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #1c2833;
  background: var(--aw-yellow);
  padding: 0 0.16em 0.04em;
  border-radius: 0.12em;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
.aw-subtitle {
  margin-top: 6px;
  font-size: 13.5px;
  line-height: 1.45;
  max-width: 32ch;
  color: var(--aw-muted);
}
.aw-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.aw-theme {
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--aw-border);
  border-radius: 12px;
  background: var(--aw-surface);
  color: var(--aw-fg);
  cursor: pointer;
}
.aw-theme:hover {
  background: var(--aw-surface-2);
}
.aw-theme:focus-visible {
  outline: 3px solid var(--aw-focus);
  outline-offset: 2px;
}
.aw-close {
  font-family: var(--aw-font);
  width: 44px;
  height: 44px;
  min-height: 44px;
  border-radius: 12px;
  font-size: 22px;
  line-height: 1;
  border: 1px solid var(--aw-border);
  background: var(--aw-surface);
}

.aw-tabbar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 14px 14px;
  border-bottom: 1px solid var(--aw-border);
  background: transparent;
}
.aw-tab {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  min-height: 40px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-family: var(--aw-font);
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--aw-muted);
  background: transparent;
}
.aw-tab-icon {
  display: inline-flex;
  width: 16px;
  height: 16px;
  padding: 0;
  align-items: center;
  justify-content: center;
  border-radius: 0;
  background: transparent;
}
.aw-tab-icon svg {
  display: block;
  width: 16px;
  height: 16px;
}
.aw-tab-label {
  font-size: 13.5px;
  line-height: 1.2;
  letter-spacing: -0.01em;
}
.aw-tab[aria-selected="true"] .aw-tab-icon {
  background: transparent;
}
.aw-tab:hover {
  color: var(--aw-fg);
  background: var(--aw-surface-2);
}
.aw-tab[aria-selected="true"] {
  color: #1c2833;
  background: var(--aw-yellow);
  border-color: transparent;
  font-weight: 600;
}
.aw-tab:focus-visible {
  outline: 3px solid var(--aw-focus);
  outline-offset: 2px;
}

.aw-body {
  padding: 6px 16px 20px;
  -webkit-mask-image: none;
  mask-image: none;
}
.aw-section { padding: 16px 0 8px; }
.aw-section-title {
  margin: 2px 0 6px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.02em;
  text-transform: none;
  color: var(--aw-fg);
}
.aw-row { min-height: 46px; gap: 12px; }
.aw-label-text { font-size: 14.5px; font-weight: 600; }
.aw-hint { font-size: 13.5px; line-height: 1.45; }
.aw-output { font-size: 13.5px; }

.aw-range {
  --aw-fill: 0%;
}
.aw-range::-webkit-slider-runnable-track {
  height: 6px;
  border: 0;
  background: linear-gradient(
    to right,
    var(--aw-primary) 0 var(--aw-fill),
    var(--aw-surface-2) var(--aw-fill) 100%
  );
  box-shadow: inset 0 0 0 1px var(--aw-border);
}
.aw-range::-webkit-slider-thumb {
  width: 22px;
  height: 22px;
  margin-top: -10px;
  border: 2px solid var(--aw-bg);
  background: var(--aw-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
}
.aw-range::-moz-range-track {
  height: 6px;
  border: 0;
  background: var(--aw-surface-2);
  box-shadow: inset 0 0 0 1px var(--aw-border);
}
.aw-range::-moz-range-progress {
  height: 6px;
  border-radius: 999px;
  background: var(--aw-primary);
}
.aw-range::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border: 2px solid var(--aw-bg);
  background: var(--aw-primary);
  box-shadow: 0 0 0 1px var(--aw-border);
}
.aw-step {
  font-family: var(--aw-font);
  width: 44px;
  height: 44px;
  border-radius: 10px;
  font-size: 18px;
}
.aw-step:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.aw-switch {
  width: 52px;
  height: 32px;
  padding: 3px;
  border: 0;
  background: var(--aw-surface-2);
  box-shadow: inset 0 0 0 1px var(--aw-border);
}
.aw-switch .aw-thumb {
  width: 24px;
  height: 24px;
  border: 1px solid #1c2833;
  background: #fff;
  box-shadow: none;
}
.aw-switch[aria-checked="true"] {
  background: var(--aw-green);
  box-shadow: none;
}
.aw-switch[aria-checked="true"] .aw-thumb {
  transform: translateX(20px);
  border-color: #1c2833;
}
:host([data-theme="dark"]) .aw-switch[aria-checked="true"] {
  background: #0e7a34;
}
:host([data-theme="dark"]) .aw-switch[aria-checked="true"] .aw-thumb {
  background: #fff;
}

.aw-select,
.aw-input {
  min-height: 44px;
  border-radius: 10px;
  font-size: 15px;
}
.aw-btn {
  min-height: 44px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  padding: 8px 16px;
}
.aw-btn,
.aw-seg,
.aw-profile,
.aw-switch,
.aw-step,
.aw-close,
.aw-tab,
.aw-select,
.aw-input {
  font-family: var(--aw-font);
}
.aw-seg {
  min-height: 40px;
  min-width: 40px;
  border-radius: 999px;
  font-size: 14px;
}
.aw-seg[aria-pressed="true"] {
  background: var(--aw-primary);
  border-color: var(--aw-primary);
  color: var(--aw-on-primary);
  box-shadow: none;
}
.aw-profile-grid { gap: 8px; }
.aw-profile {
  min-height: 48px;
  border-radius: 12px;
  font-size: 14px;
  background: var(--aw-surface);
}
.aw-profile.is-active {
  background: var(--aw-yellow);
  color: #1c2833;
  border-color: transparent;
  box-shadow: none;
}
.aw-profile.is-active .aw-profile-check { color: #1c2833; }
.aw-profile-check { font-size: 13px; }
.aw-btn-icon { min-width: 44px; min-height: 44px; }
.aw-btn:focus-visible {
  outline: 3px solid #1c2833;
  outline-offset: 3px;
  box-shadow: 0 0 0 3px #ffe56a;
}
.aw-btn-quiet:focus-visible,
.aw-btn-danger:focus-visible,
.aw-close:focus-visible,
.aw-theme:focus-visible,
.aw-step:focus-visible,
.aw-seg:focus-visible,
.aw-profile:focus-visible,
.aw-switch:focus-visible,
.aw-input:focus-visible,
.aw-select:focus-visible {
  outline: 3px solid #1c2833;
  outline-offset: 2px;
  box-shadow: none;
}
:host([data-theme="dark"]) .aw-btn:focus-visible,
:host([data-theme="dark"]) .aw-trigger:focus,
:host([data-theme="dark"]) .aw-trigger:focus-visible,
:host([data-theme="dark"]) .aw-btn-quiet:focus-visible,
:host([data-theme="dark"]) .aw-btn-danger:focus-visible,
:host([data-theme="dark"]) .aw-close:focus-visible,
:host([data-theme="dark"]) .aw-theme:focus-visible,
:host([data-theme="dark"]) .aw-step:focus-visible,
:host([data-theme="dark"]) .aw-seg:focus-visible,
:host([data-theme="dark"]) .aw-profile:focus-visible,
:host([data-theme="dark"]) .aw-switch:focus-visible,
:host([data-theme="dark"]) .aw-tab:focus-visible,
:host([data-theme="dark"]) .aw-input:focus-visible,
:host([data-theme="dark"]) .aw-select:focus-visible {
  outline: 3px solid #ffe56a;
  outline-offset: 2px;
  box-shadow: none;
}
:host([data-theme="dark"]) .aw-tab[aria-selected="true"]:focus-visible,
:host([data-theme="dark"]) .aw-profile.is-active:focus-visible {
  outline-color: #1c2833;
}
.aw-footer {
  font-size: 13px;
  color: var(--aw-muted);
}

/* -------------------------------------------------------------- mobile -- */
@media (max-width: 600px) {
  .aw-panel {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-height: none;
    border-radius: 0;
    border: 0;
  }
  .aw-panel[hidden] { display: none; }
  .aw-header { padding-top: max(14px, env(safe-area-inset-top)); }
  .aw-trigger { min-width: 56px; min-height: 56px; }
}
@media (max-height: 520px) and (max-width: 900px) {
  .aw-panel { position: fixed; inset: 0; width: 100%; height: 100%; max-height: none; border-radius: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .aw-trigger, .aw-switch .aw-thumb { transition: none !important; }
  .aw-trigger:hover { transform: none; }
}

@media (forced-colors: active) {
  .aw-trigger, .aw-panel, .aw-switch, .aw-btn, .aw-seg, .aw-tab { border: 2px solid ButtonBorder; }
  .aw-trigger:focus, .aw-trigger:focus-visible, .aw-close:focus-visible, .aw-btn:focus-visible, .aw-tab:focus-visible, .aw-switch:focus-visible {
    outline: 3px solid Highlight;
    box-shadow: none;
  }
  .aw-switch[aria-checked="true"] { background: Highlight; }
  .aw-title { color: CanvasText; background: transparent; }
}

@media print {
  :host { display: none !important; }
}
`;
