# Screen-reader lab protocol (NVDA + Firefox, VoiceOver + Safari)

Orca 46.1 + Chrome was run on Linux on 2026-11-29. The utterances Orca sent to Speech Dispatcher
are in `evidence/at/orca-chrome.txt`. This protocol is still the one to use for NVDA, JAWS,
VoiceOver and TalkBack, which the conformance report marks as **Not evaluated**.

It is written so a human tester can run it in about 45 minutes per combination and
paste the signed results into `docs/CONFORMANCE.md`.

**A pass means a human heard the expected announcement and wrote it down.** Serialised
accessibility trees (`npm run evidence`) and axe results are supporting evidence only. Do not
convert them into an AT pass.

## 1. Why this cannot be run on the current CI machine

- NVDA is Windows-only; VoiceOver ships only with macOS and iOS.
- The repository's test host is Windows 10 without NVDA or Firefox installed.
- Screen-reader output cannot be captured from Playwright; it must be listened to (or, for
  regression runs, read from NVDA's Speech Viewer and still confirmed by a person).

So the matrix is split:

| Combination | Host needed | Can CI run it? |
| --- | --- | --- |
| NVDA 2026.x + Firefox (real, not Playwright's build) | Windows 10/11 desktop | No — needs install + listener |
| VoiceOver + Safari | macOS 14+ | No — needs a Mac |
| VoiceOver + Safari (iOS) | iPhone/iPad | No |
| TalkBack + Chrome | Android device | No |

## 2. Setup

### NVDA + Firefox (Windows)

1. Install NVDA stable from <https://www.nvaccess.org/download/> (2026.3.1 was current when this
   protocol was written) and Mozilla Firefox from <https://www.mozilla.org/firefox/>.
2. Start the demo:
   ```bash
   npm install
   npm run demo        # builds, then serves http://localhost:4321/demo/
   ```
3. In NVDA: `NVDA menu → Tools → Speech Viewer` (so spoken output is visible and can be
   screenshotted) and `NVDA menu → Preferences → Settings → Speech` (leave the default voice).
4. Open Firefox at `http://localhost:4321/demo/clean.html` first, then the deliberately broken
   `http://localhost:4321/demo/`.
5. Record: NVDA version, Firefox version, Windows build, synth/voice, date, tester.

### VoiceOver + Safari (macOS)

1. Enable VoiceOver: `Cmd + F5` (or System Settings → Accessibility → VoiceOver).
2. Open Safari at the same two URLs.
3. Turn on the Caption Panel (VoiceOver Utility → Visuals → Caption Panel, or `VO + Cmd + C`) so
   speech can be captured in screenshots/screen recordings.
4. Use the standard Commander layout: `VO` = `Control + Option`.
5. Record: macOS version, Safari version, VoiceOver voice, date, tester.

## 3. Journeys and expected announcements

Run in this order on `/demo/clean.html`, then repeat J5–J8 on `/demo/` (broken page) to exercise
automatic fixes. Mark each result: **Pass** (heard the expected wording or an equivalent that
conveys the same name/role/state), **Partial** (works but the wording is confusing or order is
wrong), **Fail** (missing, wrong, or focus is lost).

| # | Action | Expected announcement (wording may differ) | Observation |
| --- | --- | --- | --- |
| J1 | Open the page, press `Tab` | The skip target/first page control is announced; widget trigger is reachable later in the tab order | |
| J2 | Tab to the floating trigger | “Accessibility options, button, collapsed” (or “button, has popup”) | |
| J3 | Press `Alt + A` | Panel opens; focus lands on “Accessibility, heading level 2”, followed by “Adapt this website to your needs” | |
| J4 | Press `Tab` repeatedly | Close button → tabs (“Vision, tab, selected, 1 of 9”) → first control. No control is skipped, no focus escapes the dialog | |
| J5 | On the Vision tab, find “Text size” | “Text size, slider, 100 percent”; the `−`/`+` buttons announce “Decrease: Text size” / “Increase: Text size” | |
| J6 | Press `+` twice | Slider value becomes “120 percent”; a polite status confirms the change once (not twice) | |
| J7 | Tab to “Bold text”, press `Space` | “Bold text, switch, off” → “on”; “Bold text enabled” announcement; page text becomes bold | |
| J8 | Switch to “Colour” tab with arrow keys | “Colour, tab, selected, 2 of 9”; panel content changes; no focus loss | |
| J9 | Open “Navigation” tab | “Page structure” region; search field “Search headings, links and fields”; headings/links/fields lists with jump buttons named by their text | |
| J10 | Activate a jump button | Target element is focused and its text announced; visual highlight appears for ~1.5 s | |
| J11 | Open “Settings”, choose “Export settings” | File downloads or copy action succeeds; status “Settings exported” announced | |
| J12 | Press `Escape` | “Accessibility options closed”; focus returns to the trigger button | |
| J13 | On `/demo/`, Settings → enable “Best-effort automatic fixes” | The number of fixes is announced once; the unlabelled search button is now announced with a name; the missing page language is set (check with a screen reader by pressing `NVDA + Ctrl + G` / `VO + U` behavior or the browser devtools) | |
| J14 | Disable the same option | Fixes are removed; the icon-only button is announced without a name again (expected) | |
| J15 | Enable “Voice control” on the Motor tab (Chromium/Edge only; NVDA users may skip) | “Voice control listening”; do not leave it running while testing NVDA — both will compete for the microphone/speech | |
| J16 | Turn on the built-in reader, then stop it | Reader speaks the page; Stop silences it immediately. Verify NVDA is **not** interrupted when the reader is off (default) | |

## 4. Capturing evidence

- **NVDA:** keep Speech Viewer open, screenshot the relevant lines for J3, J4, J7, J9, J12, J13.
  Save as `evidence/at/nvda-<journey>.png` and note the exact line in the table.
- **VoiceOver:** toggle the Caption Panel, record a short screen capture
  (`Cmd + Shift + 5`) covering J2–J7 and J12; save as `evidence/at/voiceover-<journey>.mov`.
- Record a one-line verdict per journey plus any defect with severity:
  blocker / major / minor / cosmetic.
- Do not edit the announcement text in the evidence files.

## 5. Result template (paste into `docs/CONFORMANCE.md`)

```md
### NVDA <version> + Firefox <version> — Windows <build> — <date> — tester <name>

Voice: <synth/voice>. Demo: `/demo/clean.html` + `/demo/`.

| Journey | Result | Observed announcement / defect |
| --- | --- | --- |
| J1 |  |  |
| … |  |  |

Verdict: <Pass / Pass with defects / Fail>. Defects filed: <links>.
Evidence: `evidence/at/nvda-*.png`.
```

```md
### VoiceOver + Safari <version> — macOS <version> — <date> — tester <name>

| Journey | Result | Observed announcement / defect |
| --- | --- | --- |
| J1 |  |  |
| … |  |  |

Verdict: <…>. Evidence: `evidence/at/voiceover-*.mov`.
```

Then replace the matching “Not evaluated” row in the AT lab status table and add the capture to the
evidence log. Keep the VoiceOver iOS/TalkBack rows honest until those devices are tested.

## 6. Things that are known to be hard for screen readers (watch these)

- The panel is a modal dialog: NVDA should announce “dialog” and VoiceOver “web dialog”. If the
  browser/AT does not expose `aria-modal`, tabbing may escape — record it as a defect.
- Focus is programmatically moved to the dialog heading. Some AT versions say only “heading level
  2” without the text; record whether the heading text is spoken.
- Sliders expose `aria-valuetext` (“100 percent”). If the AT reads only “100”, record the verbosity
  difference; it is not a failure of the name computation.
- `role="switch"` is announced as “switch” by current NVDA/VoiceOver. Older AT may say “toggle
  button”; note the version.
- The live region is inside a shadow root. If announcements are not spoken, this is a genuine defect
  worth filing upstream with the browser/AT versions.

## 7. When the report may change

Only after a signed pass above:

1. Change the relevant row from **Not evaluated** to **Supports** or **Partially Supports**.
2. Add the date, AT build, browser build, and evidence path to the evidence log.
3. Keep the statement that overlays do not make a host site compliant.
