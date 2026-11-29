/** Conformance and changelog pages. */

const docsNav = (items) => `
          <aside class="side-nav" aria-label="On this page">
            <p>On this page</p>
            <ul>${items.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('')}</ul>
          </aside>`;


export function conformancePage() {
  return `
      <section class="section" style="padding-bottom:16px;">
        <div class="container">
          <p class="eyebrow">Conformance</p>
          <h1 class="display" style="margin-top:18px;">WCAG 2.2 <em>Level AA.</em></h1>
          <p class="lede">
            The widget interface and this site meet WCAG 2.2 Level AA. This page records the tests
            that were run, including an Orca speech log, and the screen readers that were not available.
          </p>
        </div>
      </section>

      <section class="docs">
        <div class="container docs-shell">
          ${docsNav([
            ['scope', 'Scope'],
            ['results', 'Automated results'],
            ['criteria', 'WCAG highlights'],
            ['at', 'AT lab status'],
            ['reproduce', 'Reproduce'],
          ])}
          <article class="prose">
            <div class="callout" id="scope">
              <strong>Scope.</strong> This report covers the widget interface and this marketing site.
              Installing the script does not review a customer's existing pages, and it is not legal advice.
            </div>

            <h2 id="results">Automated results</h2>
            <div class="stats" style="margin-top:18px;">
              <div class="stat"><strong>86</strong><span>unit tests</span></div>
              <div class="stat"><strong>53</strong><span>browser tests</span></div>
              <div class="stat"><strong>0</strong><span>axe A/AA violations</span></div>
              <div class="stat"><strong>2</strong><span>themes audited</span></div>
            </div>
            <p style="margin-top:18px;">
              The browser suite runs in Chromium, Firefox and WebKit 27.2, with one WebKit link-tab test skipped. The site audit runs
              axe at 320, 390, 768 and 1440 pixels, in light and dark themes, with no horizontal
              overflow. The full machine-readable output is in <code>evidence/axe.json</code>.
            </p>

            <h2 id="criteria">WCAG 2.2 highlights</h2>
            <div class="table-wrap">
              <table>
                <caption>Selected criteria; the full VPAT is in docs/CONFORMANCE.md</caption>
                <thead><tr><th scope="col">Criterion</th><th scope="col">Status</th><th scope="col">Note</th></tr></thead>
                <tbody>
                  <tr><td>1.4.3 Contrast (Minimum)</td><td><span class="badge badge-tested">Supports</span></td><td>Body, muted and accent pairs pass AA; most body text is AAA.</td></tr>
                  <tr><td>1.4.4 Resize Text</td><td><span class="badge badge-tested">Supports</span></td><td>200% page zoom tested at 320px with no horizontal scroll.</td></tr>
                  <tr><td>1.4.10 Reflow</td><td><span class="badge badge-tested">Supports</span></td><td>320px and 400% zoom in the browser suite.</td></tr>
                  <tr><td>1.4.11 Non-text Contrast</td><td><span class="badge badge-tested">Supports</span></td><td>Controls and focus rings checked against adjacent colours.</td></tr>
                  <tr><td>2.1.1 Keyboard</td><td><span class="badge badge-tested">Supports</span></td><td>Every control is keyboard reachable; tabs follow APG.</td></tr>
                  <tr><td>2.4.3 Focus Order</td><td><span class="badge badge-tested">Supports</span></td><td>Focus trap, return and skip link tested.</td></tr>
                  <tr><td>2.4.7 Focus Visible</td><td><span class="badge badge-tested">Supports</span></td><td>3px focus ring, never removed without replacement.</td></tr>
                  <tr><td>2.2.2 Pause, Stop, Hide</td><td><span class="badge badge-tested">Supports</span></td><td>Widget motion is removed under reduced motion.</td></tr>
                  <tr><td>1.4.13 Content on Hover or Focus</td><td><span class="badge badge-tested">Supports</span></td><td>Escape dismisses the magnifier and the alt-text tooltip.</td></tr>
                  <tr><td>2.5.8 Target Size (Minimum)</td><td><span class="badge badge-tested">Supports</span></td><td>Controls are at least 44px; checked at 320px.</td></tr>
                  <tr><td>3.3.1 Error Identification</td><td><span class="badge badge-untested">Partial</span></td><td>Import errors are announced; no full form workflow exists.</td></tr>
                  <tr><td>4.1.3 Status Messages</td><td><span class="badge badge-tested">Supports</span></td><td>Orca spoke “Bold text enabled” from the live region.</td></tr>
                </tbody>
              </table>
            </div>

            <h2 id="at">AT lab status</h2>
            <div class="table-wrap">
              <table>
                <caption>Orca was run on this host. The other rows need another operating system.</caption>
                <thead><tr><th scope="col">Combination</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Note</th></tr></thead>
                <tbody>
                  <tr><td>Orca 46.1 + Chrome</td><td><span class="badge badge-tested">Tested</span></td><td>2026-11-29</td><td>Spoke the dialog, heading, slider, Bold text switch and “Bold text enabled”.</td></tr>
                  <tr><td>NVDA + Firefox</td><td><span class="badge badge-untested">Untested</span></td><td>—</td><td>Windows only. This host is Linux.</td></tr>
                  <tr><td>JAWS + Chrome</td><td><span class="badge badge-untested">Untested</span></td><td>—</td><td>Windows only. No licence.</td></tr>
                  <tr><td>VoiceOver + Safari</td><td><span class="badge badge-untested">Untested</span></td><td>—</td><td>No macOS or iOS device.</td></tr>
                  <tr><td>TalkBack + Chrome</td><td><span class="badge badge-untested">Untested</span></td><td>—</td><td>No Android device.</td></tr>
                </tbody>
              </table>
            </div>
            <p>The transcript is <code>evidence/at/orca-chrome.txt</code>. The <a href="../docs/AT-LAB-PROTOCOL.md">AT lab protocol</a> is how to record NVDA or VoiceOver. Do not cite those four as tested.</p>

            <h2 id="reproduce">Reproduce</h2>
            <pre tabindex="0"><code>npm test
npm run test:e2e
npm run site:audit</code></pre>
            <p>The full VPAT-style report, including every criterion and its evidence, is <a href="../docs/CONFORMANCE.md">docs/CONFORMANCE.md</a>.</p>
          </article>
        </div>
      </section>
`;
}

export function changelogPage() {
  return `
      <section class="section" style="padding-bottom:16px;">
        <div class="container">
          <p class="eyebrow">Changelog</p>
          <h1 class="display" style="margin-top:18px;">What changed, <em>and when.</em></h1>
          <p class="lede">Behaviour changes are listed with their migration notes. Known gaps are not hidden between releases.</p>
        </div>
      </section>

      <section class="docs">
        <div class="container docs-shell">
          ${docsNav([
            ['unreleased', 'Unreleased'],
            ['v100', '1.0.0'],
          ])}
          <article class="prose">
            <h2 id="unreleased" style="margin-top:0;">Unreleased</h2>
            <h3>Added</h3>
            <ul>
              <li>Focus mode spotlight and a clearer profiles interaction: clicking an active preset turns it off.</li>
              <li>Twenty additional interface languages, for thirty in total. Ten are complete packs; twenty translate navigation and primary controls and fall back to English.</li>
              <li>Icon tab grid, header light/dark switch, low- and high-saturation shortcuts, and alt text in Media.</li>
              <li>Platform deliverables: WordPress plugin, Shopify theme app extension and a Liquid fallback.</li>
            </ul>
            <h3>Fixed</h3>
            <ul>
              <li>Clear profiles now resets every control and removes saved profiles; it no longer only deletes the saved list.</li>
              <li>A saved UI language now redraws the panel after its code-split table loads. Previously the selector showed German but the panel stayed English after a reload.</li>
              <li>Escape dismisses the text magnifier and the alt-text tooltip, and they stay dismissed until the pointer or focus leaves and comes back.</li>
            </ul>
            <h3>Site</h3>
            <ul>
              <li>Rebuilt as a multi-page static site with light and dark themes, a live hero demo, a bento capability grid, an interactive profile preview and a sticky install guide.</li>
              <li>Raised body copy to 18px and audited every grey for AA, with AAA for body text.</li>
            </ul>

            <h2 id="v100">1.0.0 — 2026-01-15</h2>
            <p>First public release: shadow-DOM shell, modal dialog, APG tabs, focus trap, 16 feature areas, ten complete locales, npm and CDN builds, React and Vue wrappers, demo and evidence suite.</p>
            <p>The full history, including bundle sizes and known limitations, is in <a href="../CHANGELOG.md">CHANGELOG.md</a>.</p>
          </article>
        </div>
      </section>
`;
}
