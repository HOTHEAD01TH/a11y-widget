/**
 * Assembles the static marketing site from small page modules.
 * No framework, no runtime: the output is plain HTML that can be deployed to
 * Cloudflare Pages, Vercel or any static host.
 *
 * Usage: node scripts/build-site.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { home } from './site-pages/home.mjs';
import { installPage } from './site-pages/install.mjs';
import { compatibilityPage } from './site-pages/compatibility.mjs';
import { conformancePage, changelogPage } from './site-pages/docs.mjs';

const SITE = 'a11y-widget';
const DESCRIPTION =
  'An open-source accessibility toolbar. The widget interface and this site meet WCAG 2.2 Level AA. Text, colour, motion, reading and navigation controls in a shadow root.';

const mark = `<svg class="mark" width="34" height="34" viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <rect x="5.6" y="2.6" width="15.4" height="26.8" rx="3.4" stroke="currentColor" stroke-width="2.5" />
  <rect x="9.4" y="8.4" width="8.6" height="1.5" rx=".75" fill="currentColor" />
  <rect x="9.4" y="12" width="6" height="1.5" rx=".75" fill="currentColor" />
  <rect x="9.4" y="15.6" width="7.4" height="1.5" rx=".75" fill="currentColor" />
  <rect x="2.2" y="20.4" width="27.6" height="8.9" rx="3.7" fill="currentColor" />
  <rect x="6.6" y="24" width="6.4" height="1.7" rx=".85" fill="var(--bg)" />
  <circle cx="24.2" cy="24.9" r="2.5" fill="var(--bg)" />
</svg>`;

const sun = `<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
const moon = `<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>`;
const menu = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;

const NAV = [
  ['features', 'Features', 'index.html#capabilities'],
  ['install', 'Install', 'install/'],
  ['compatibility', 'Compatibility', 'compatibility/'],
  ['conformance', 'Conformance', 'conformance/'],
];

function nav(active) {
  return NAV.map(([key, label, href]) => {
    const current = active === key || (active === 'docs' && key === 'conformance');
    return `<a href="${href}"${current ? ' aria-current="page"' : ''}>${label}</a>`;
  }).join('\n          ');
}

function shell({ slug, title, description, active, body, extraHead = '' }) {
  body = body.replace(
    /<div class="table-wrap">/g,
    '<div class="table-wrap" tabindex="0">',
  );
  const isRoot = slug === '';
  const base = isRoot ? '' : '<base href="../" />';
  const fullTitle = title === SITE ? title : `${title} · ${SITE}`;
  return `<!doctype html>
<html lang="en" data-theme="light">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${fullTitle}</title>
    <meta name="description" content="${description ?? DESCRIPTION}" />
    ${base}
    <meta name="theme-color" content="#f7f4ec" />
    <link rel="icon" href="assets/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="assets/apple-touch-icon.png" />
    <link rel="preload" href="assets/fonts/schibsted-grotesk-400-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="assets/fonts/schibsted-grotesk-600-latin.woff2" as="font" type="font/woff2" crossorigin />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${fullTitle}" />
    <meta property="og:description" content="${description ?? DESCRIPTION}" />
    <meta property="og:image" content="assets/og.png" />
    <script>
      // Theme before first paint. No cookie; one localStorage key.
      (function () {
        var t;
        try {
          t = localStorage.getItem('a11y-site-theme');
          if (t !== 'light' && t !== 'dark') {
            t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          }
        } catch (e) {
          t = 'light';
        }
        document.documentElement.dataset.theme = t;
        document.documentElement.classList.add('js');
      })();
    </script>
    <link rel="stylesheet" href="styles.css" />
    <script src="assets/a11y-widget.js?v=2" defer data-position="bottom-right" data-lang="auto" data-statement-url="conformance/" data-offset="24"></script>
    <script src="site.js" defer></script>
    ${extraHead}
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>

    <header class="site-head" data-head>
      <div class="container head-inner">
        <a class="brand" href="index.html" aria-label="${SITE} home">
          ${mark}
          <span class="brand-word">a11y <i>widget</i></span>
        </a>
        <nav class="site-nav" id="site-nav" aria-label="Primary">
          ${nav(active)}
        </nav>
        <div class="head-actions">
          <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark theme" aria-pressed="false">
            ${sun}${moon}
          </button>
          <a class="btn btn-primary btn-sm" href="install/">Install</a>
          <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
            ${menu}
          </button>
        </div>
      </div>
    </header>

    <main id="main">
${body}
    </main>

    <footer class="site-foot">
      <div class="container">
        <div class="foot-grid">
          <div class="foot-brand">
            <a class="brand" href="index.html" aria-label="${SITE} home">${mark}<span class="brand-word">a11y <i>widget</i></span></a>
            <p>The widget interface and this site meet WCAG 2.2 Level AA. The report does not review a customer's existing pages.</p>
          </div>
          <div class="foot-col">
            <h3>Product</h3>
            <ul>
              <li><a href="index.html#capabilities">What changes</a></li>
              <li><a href="index.html#profiles">Profiles</a></li>
              <li><a href="install/">Install</a></li>
              <li><a href="compatibility/">Compatibility</a></li>
            </ul>
          </div>
          <div class="foot-col">
            <h3>Evidence</h3>
            <ul>
              <li><a href="conformance/">Conformance</a></li>
              <li><a href="changelog/">Changelog</a></li>
              <li><a href="../docs/AT-LAB-PROTOCOL.md">AT test protocol</a></li>
            </ul>
          </div>
          <div class="foot-col">
            <h3>Code</h3>
            <ul>
              <li><a href="install/">npm package</a></li>
              <li><a href="install/#platforms">Platform downloads</a></li>
              <li><a href="../LICENSE">MIT license</a></li>
              <li><a href="../README.md">Documentation</a></li>
            </ul>
          </div>
        </div>
        <div class="foot-bottom">
          <span>MIT © 2026 a11y-widget contributors</span>
          <span>No tracking. No cookies.</span>
        </div>
      </div>
    </footer>
  </body>
</html>
`;
}

const pages = [
  { slug: '', title: SITE, description: DESCRIPTION, active: 'features', body: home() },
  {
    slug: 'install',
    title: 'Install',
    description:
      'Install the a11y-widget toolbar on WordPress, Shopify, any CMS, Google Tag Manager, npm, React, Next.js, Vue, Svelte, Angular or Astro.',
    active: 'install',
    body: installPage(),
  },
  {
    slug: 'compatibility',
    title: 'Compatibility',
    description:
      'Tested browsers, frameworks, platforms and assistive technology for a11y-widget, with honest statuses and dates.',
    active: 'compatibility',
    body: compatibilityPage(),
  },
  {
    slug: 'conformance',
    title: 'Conformance',
    description:
      'WCAG 2.2 Level AA for the widget interface and for this site, with the tests that were actually run.',
    active: 'conformance',
    body: conformancePage(),
  },
  {
    slug: 'changelog',
    title: 'Changelog',
    description: 'Release notes for a11y-widget, including behaviour changes and known gaps.',
    active: 'docs',
    body: changelogPage(),
  },
];

for (const page of pages) {
  const dir = page.slug ? `site/${page.slug}` : 'site';
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, shell(page), 'utf8');
  console.log(`wrote ${dir}/index.html`);
}

// GitHub Pages currently publishes the repository root and lets Jekyll turn
// README.md into the homepage. This root index is the real landing page.
// The base URL keeps styles, images and the other pages in site/.
const homeHtml = readFileSync('site/index.html', 'utf8').replace(
  '<meta charset="utf-8" />',
  '<meta charset="utf-8" />\n    <base href="site/" />',
);
writeFileSync('index.html', homeHtml, 'utf8');
writeFileSync('.nojekyll', '', 'utf8');
console.log('wrote index.html and .nojekyll for GitHub Pages');
