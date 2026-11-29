# Compatibility test plan and results

Last automated run: **2026-11-27**. No live WordPress, Shopify or framework app was available on this
host, so those rows stay untested. Statuses are not inferred from code review.

## How to read a status

| Status | Meaning |
| --- | --- |
| Tested | A command in this repository ran on the date shown and passed. |
| Community-reported | Reported by someone outside the project; not reproduced by a maintainer. |
| Untested | No run, no device, no listening pass. A guide may still exist. |

## Automated results

| Check | Command | Result | Date |
| --- | --- | --- | --- |
| Unit suite | `npm test` | 84 passing | 2026-11-27 |
| Browser suite | `npm run test:e2e` | 51 tests (17 scenarios × 3 engines), 1 WebKit link-tab test skipped by Safari's default tab policy | 2026-11-27 |
| Site axe + reflow | `npm run site:audit` | 0 axe A/AA/best-practice violations, 0px overflow, 44px targets, launcher present, panel closed — 36 runs: 6 pages × 2 themes × 3 widths | 2026-11-27 |
| PHP syntax | `php-parser` | `a11y-widget.php` and `uninstall.php` parse | 2026-11-27 |

## Browsers

| Browser | Status | Date | Notes |
| --- | --- | --- | --- |
| Chromium 141 | Tested | 2026-11-27 | Playwright + axe. |
| Firefox 145 | Tested | 2026-11-27 | Playwright + axe. |
| WebKit 26 | Tested | 2026-11-27 | Playwright + axe. Not iOS hardware. |
| Safari macOS / iOS | Untested | — | No Apple hardware. |
| Samsung Internet | Untested | — | No device. |

## Frameworks

| Framework | Status | Date | Notes |
| --- | --- | --- | --- |
| Vanilla / IIFE | Tested | 2026-11-27 | Demo and browser suite. |
| React 19 | Untested | — | Wrapper compiles; no React app. |
| Next.js 15 App Router | Untested | — | `next/script` snippet only. |
| Vue 3 / Nuxt 4 | Untested | — | Wrapper compiles; no app. |
| Svelte 5 / SvelteKit | Untested | — | onMount snippet only. |
| Angular 20 | Untested | — | AfterViewInit snippet only. |
| Astro 5 | Untested | — | Client script snippet only. |

## Platforms

| Platform | Deliverable | Status | Date | Notes |
| --- | --- | --- | --- | --- |
| WordPress 6.x | `packaging/wordpress/a11y-widget` + zip | Untested | — | Settings API, nonce, sanitisation, uninstall cleanup. Needs a live install. |
| WooCommerce | Same plugin | Untested | — | Product type can be enabled; checkout not tested. |
| Gutenberg / Elementor / Divi | Page-builder compatibility | Untested | — | No builder environment. |
| WP Rocket / Cloudflare Rocket Loader | Script delay | Untested | — | May delay the launcher; exclusion steps documented. |
| Shopify OS 2.0 / Dawn | Theme app extension + zip | Untested | — | No development store connected. |
| Shopify checkout | Not supported | Untested | — | Theme embeds do not render at checkout. |
| Wix / Squarespace / Webflow | Custom-code guide | Untested | — | Plan restrictions differ. |
| BigCommerce / Magento / PrestaShop / Drupal / Joomla / Ghost / HubSpot / Framer | Script guide | Untested | — | Placement only. |

## Assistive technology

| Combination | Status | Date | Notes |
| --- | --- | --- | --- |
| NVDA + Firefox | Untested | — | Not installed. |
| JAWS + Chrome | Untested | — | No licence. |
| VoiceOver + Safari | Untested | — | No Apple hardware. |
| TalkBack + Chrome | Untested | — | No Android device. |
| Narrator + Edge | Untested | — | Outside the requested matrix. |
| Forced colours / prefers-contrast | Untested | — | No capture yet. |

Do not cite this project as screen-reader verified. The protocol is in
[AT-LAB-PROTOCOL.md](AT-LAB-PROTOCOL.md).

## Test plan for a real platform pass

### WordPress

1. Start a fresh WordPress with the default theme and WooCommerce.
2. Install `site/downloads/a11y-widget-wordpress.zip` through Plugins → Upload.
3. Enable posts and products, exclude `/checkout`, save, clear cache.
4. Check one post, one product, one excluded path, and one draft preview as a logged-out visitor.
5. Repeat with Gutenberg, Elementor and Divi; then with WP Rocket delay-JS and Rocket Loader.
6. Record status, date, versions and the network panel (no third-party requests).

### Shopify

1. Connect a development store and deploy `packaging/shopify/extensions/a11y-widget`.
2. Enable the app embed on Dawn and one paid Online Store 2.0 theme.
3. Check home, product, collection, cart, search and a 404.
4. Add a chat bubble and cookie banner; verify the launcher does not overlap.
5. Confirm checkout does **not** load the widget on a non-Plus store and document it.

### Next.js

1. Scaffold an App Router app, add the `next/script` snippet from the install page.
2. Navigate between two routes; confirm one host element and persisted settings.
3. Run a production build and check the console and network.
4. Test a strict CSP with a nonce and note the style policy result.
