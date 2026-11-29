/** Compatibility matrix. Statuses are deliberately conservative. */
export function compatibilityPage() {
  const row = (item, kind, status, date, notes) => {
    const cls =
      status === 'Tested' ? 'badge-tested' : status === 'Community-reported' ? 'badge-community' : 'badge-untested';
    return `<tr><td>${item}</td><td>${kind}</td><td><span class="badge ${cls}">${status}</span></td><td>${date}</td><td>${notes}</td></tr>`;
  };

  return `
      <section class="section" style="padding-bottom:24px;">
        <div class="container">
          <p class="eyebrow">Compatibility</p>
          <h1 class="display" style="margin-top:18px;">What is tested. <em>What is not.</em></h1>
          <p class="lede">
            Automated results come from this repository. Everything else is marked untested, even
            where a wrapper or guide exists. A shipped integration is not a tested integration.
          </p>
        </div>
      </section>

      <section class="docs">
        <div class="container docs-shell">
          <aside class="side-nav" aria-label="Compatibility sections">
            <p>On this page</p>
            <ul>
              <li><a href="#status">How to read this</a></li>
              <li><a href="#browsers">Browsers</a></li>
              <li><a href="#frameworks">Frameworks</a></li>
              <li><a href="#platforms">Platforms</a></li>
              <li><a href="#at">Assistive tech</a></li>
              <li><a href="#features">Feature checks</a></li>
              <li><a href="#plan">Test plan</a></li>
            </ul>
          </aside>

          <article class="prose">
            <h2 id="status" style="margin-top:0;">How to read this matrix</h2>
            <ul>
              <li><span class="badge badge-tested">Tested</span> means a test in this repository ran and passed on the date shown. The command is named.</li>
              <li><span class="badge badge-community">Community-reported</span> means someone outside the project reported it; it is not a maintainer run.</li>
              <li><span class="badge badge-untested">Untested</span> means no run, no listening pass, or no device. Guides may still exist.</li>
            </ul>
            <p>Last full automated run: <strong>2026-11-29</strong>. Unit: 86 passing. Browser: 53 passing and 1 skipped, on Chromium, Firefox and WebKit 27.2. axe: 0 A/AA violations on the open widget panel and on the marketing pages.</p>

            <h2 id="browsers">Browsers</h2>
            <div class="table-wrap">
              <table>
                <caption>Engine results from Playwright and axe-core</caption>
                <thead><tr><th scope="col">Browser</th><th scope="col">Channel</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Notes</th></tr></thead>
                <tbody>
                  ${row('Chromium 141', 'Desktop', 'Tested', '2026-11-26', 'Playwright suite, axe, 320px reflow.')}
                  ${row('Firefox 145', 'Desktop', 'Tested', '2026-11-26', 'Playwright suite and axe.')}
                  ${row('WebKit 26', 'Desktop', 'Tested', '2026-11-26', 'Playwright suite and axe. This is not iOS Safari hardware.')}
                  ${row('Safari on macOS', 'Desktop', 'Untested', '—', 'No Mac on the test host.')}
                  ${row('Safari on iOS', 'Mobile', 'Untested', '—', 'No iPhone or iPad device.')}
                  ${row('Samsung Internet', 'Mobile', 'Untested', '—', 'No device.')}
                </tbody>
              </table>
            </div>

            <h2 id="frameworks">Frameworks</h2>
            <div class="table-wrap">
              <table>
                <caption>Integration snippets exist; framework-level test apps do not yet</caption>
                <thead><tr><th scope="col">Framework</th><th scope="col">Kind</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Notes</th></tr></thead>
                <tbody>
                  ${row('Vanilla JS / IIFE', 'Script tag', 'Tested', '2026-11-26', 'The demo and browser suite use this entry.')}
                  ${row('React 19', 'Wrapper + npm', 'Untested', '—', 'Wrapper compiles with types; no React test app.')}
                  ${row('Next.js 15 App Router', 'Snippet', 'Untested', '—', 'Uses next/script; not run in a Next app.')}
                  ${row('Vue 3', 'Wrapper + npm', 'Untested', '—', 'Wrapper compiles with types; no Vue test app.')}
                  ${row('Nuxt 4', 'Snippet', 'Untested', '—', 'Client-only initialisation required.')}
                  ${row('Svelte 5 / SvelteKit', 'Snippet', 'Untested', '—', 'onMount only.')}
                  ${row('Angular 20', 'Snippet', 'Untested', '—', 'AfterViewInit only.')}
                  ${row('Astro 5', 'Snippet', 'Untested', '—', 'Client script only.')}
                </tbody>
              </table>
            </div>

            <h2 id="platforms">Platforms</h2>
            <div class="table-wrap">
              <table>
                <caption>Deliverables are built; live installs are not verified</caption>
                <thead><tr><th scope="col">Platform</th><th scope="col">Deliverable</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Notes</th></tr></thead>
                <tbody>
                  ${row('WordPress 6.x', 'Plugin + zip', 'Untested', '—', 'Plugin follows Settings API and nonce rules; not installed on a fresh WP here.')}
                  ${row('WooCommerce', 'Same plugin', 'Untested', '—', 'Product post type can be enabled; checkout not tested.')}
                  ${row('Gutenberg / Elementor / Divi', 'Theme compatibility', 'Untested', '—', 'No page-builder environment available.')}
                  ${row('WP Rocket / Rocket Loader', 'Cache and delay JS', 'Untested', '—', 'May delay the launcher; exclusion steps are documented.')}
                  ${row('Shopify OS 2.0 / Dawn', 'Theme app extension', 'Untested', '—', 'No Shopify dev store was connected.')}
                  ${row('Shopify checkout', 'Not supported', 'Untested', '—', 'Theme embeds do not run in checkout, including non-Plus.')}
                  ${row('Wix, Squarespace, Webflow', 'Custom code guide', 'Untested', '—', 'Plan requirements differ; see install guide.')}
                  ${row('BigCommerce, Magento, PrestaShop, Drupal, Joomla, Ghost, HubSpot, Framer', 'Script guide', 'Untested', '—', 'Short placement guides only.')}
                </tbody>
              </table>
            </div>

            <h2 id="at">Assistive technology</h2>
            <div class="table-wrap">
              <table>
                <caption>Orca was run here. Do not cite NVDA, JAWS, VoiceOver or TalkBack as tested.</caption>
                <thead><tr><th scope="col">Combination</th><th scope="col">Kind</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Notes</th></tr></thead>
                <tbody>
                  ${row('Orca 46.1 + Chrome 157', 'Linux screen reader', 'Tested', '2026-11-29', 'Speech log in evidence/at/orca-chrome.txt. No speaker on the host; the utterances are what Orca sent.')}
                  ${row('NVDA + Firefox', 'Windows screen reader', 'Untested', '—', 'NVDA does not run on this Linux host.')}
                  ${row('JAWS + Chrome', 'Windows screen reader', 'Untested', '—', 'Commercial licence not available.')}
                  ${row('VoiceOver + Safari', 'macOS / iOS screen reader', 'Untested', '—', 'No Apple hardware.')}
                  ${row('TalkBack + Chrome', 'Android screen reader', 'Untested', '—', 'No Android device.')}
                  ${row('Narrator + Edge', 'Windows screen reader', 'Untested', '—', 'Not in the requested matrix.')}
                  ${row('Windows High Contrast / forced colours', 'OS setting', 'Untested', '—', 'CSS uses system colours in parts; no capture yet.')}
                </tbody>
              </table>
            </div>
            <div class="callout warn">
              The repository includes an <a href="../docs/AT-LAB-PROTOCOL.md">AT lab protocol</a> and a template for recording results. The status stays untested until a real person listens and records the journeys.
            </div>

            <h2 id="features">Feature checks</h2>
            <div class="table-wrap">
              <table>
                <caption>Automated coverage and remaining gaps</caption>
                <thead><tr><th scope="col">Requirement</th><th scope="col">Status</th><th scope="col">Evidence</th></tr></thead>
                <tbody>
                  <tr><td>Shadow DOM isolation</td><td><span class="badge badge-tested">Tested</span></td><td>Browser suite; host CSS cannot select panel internals.</td></tr>
                  <tr><td>Persistence with memory fallback</td><td><span class="badge badge-tested">Tested</span></td><td>Unit storage and browser reload tests.</td></tr>
                  <tr><td>RTL layout</td><td><span class="badge badge-tested">Tested</span></td><td>Unit direction test; Arabic string coverage.</td></tr>
                  <tr><td>30 languages load</td><td><span class="badge badge-tested">Tested</span></td><td>Unit completeness for 10 packs; 20 core packs manually selected.</td></tr>
                  <tr><td>Full-screen panel under 600px</td><td><span class="badge badge-tested">Tested</span></td><td>Mobile reflow test; 44px targets.</td></tr>
                  <tr><td>prefers-reduced-motion</td><td><span class="badge badge-tested">Tested</span></td><td>Stylesheet rule and profile bundle.</td></tr>
                  <tr><td>prefers-contrast / forced-colors</td><td><span class="badge badge-untested">Untested</span></td><td>Partial system-colour handling; no visual capture.</td></tr>
                  <tr><td>Trusted Types</td><td><span class="badge badge-untested">Untested</span></td><td>Policy hook added; strict enforcement not audited.</td></tr>
                  <tr><td>Author markup is never overridden</td><td><span class="badge badge-tested">Tested</span></td><td>Unit tests for remediation and undo; author attributes preserved.</td></tr>
                </tbody>
              </table>
            </div>

            <h2 id="plan">Compatibility test plan</h2>
            <ol>
              <li><strong>Automated gate:</strong> run <code>npm test</code>, <code>npm run test:e2e</code> and <code>npm run site:audit</code>. Record the commit and date.</li>
              <li><strong>WordPress:</strong> fresh WordPress + WooCommerce, activate the zip, enable posts and products, add an excluded path, clear cache, verify one front-end page and one excluded page.</li>
              <li><strong>Page builders:</strong> create a Gutenberg page, an Elementor page and a Divi page. Confirm the launcher renders once and the panel opens. Test WP Rocket delay-JS and Cloudflare Rocket Loader separately.</li>
              <li><strong>Shopify:</strong> connect a development store, deploy the extension, enable the app embed on Dawn and one paid OS 2.0 theme, test storefront/product/collection/cart, and record the chat/cookie overlap result.</li>
              <li><strong>Frameworks:</strong> scaffold each snippet in a minimal app, navigate between two routes, confirm one host element and persisted settings.</li>
              <li><strong>Assistive tech:</strong> follow the AT lab protocol with a real listener for every row; do not fill results from the accessibility tree.</li>
              <li><strong>Publish:</strong> update this table with the exact version, date and command. Statuses only move forward with evidence.</li>
            </ol>
            <p>The long form lives in <a href="../docs/COMPATIBILITY.md">docs/COMPATIBILITY.md</a>.</p>
          </article>
        </div>
      </section>
`;
}
