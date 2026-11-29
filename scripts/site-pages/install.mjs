import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const bundle = readFileSync('dist/a11y-widget.iife.js');
const sri = `sha384-${createHash('sha384').update(bundle).digest('base64')}`;

const shot = (name, alt, height = 1332) => `<figure class="code-card" style="background:var(--surface);border-color:var(--line);margin-top:18px;">
  <picture>
    <source srcset="assets/${name}@2x.avif" type="image/avif" />
    <source srcset="assets/${name}@2x.webp" type="image/webp" />
    <img src="assets/${name}@2x.png" width="780" height="${height}" loading="lazy" alt="${alt}" style="display:block;width:100%;border-radius:0;" />
  </picture>
</figure>`;

export function installPage() {
  return `
      <section class="section" style="padding-bottom:24px;">
        <div class="container">
          <p class="eyebrow">Install</p>
          <h1 class="display" style="margin-top:18px;">Add the toolbar <em>once.</em></h1>
          <p class="lede">
            Every route below uses the same locally bundled script. Choose a platform, follow the
            steps, and run the verification checklist. No build service, no remote code, no account.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="downloads/a11y-widget-wordpress.zip" download>Download WordPress plugin</a>
            <a class="btn btn-secondary" href="downloads/a11y-widget-shopify.zip" download>Download Shopify extension</a>
            <a class="btn btn-secondary" href="downloads/a11y-widget.liquid" download>Download Liquid snippet</a>
            <span class="hero-meta">Or pick a tab below for CDN, npm and CMS instructions.</span>
          </div>
        </div>
      </section>

      <section class="docs">
        <div class="container docs-shell">
          <aside class="side-nav" aria-label="Install guide sections">
            <p>On this page</p>
            <ul>
              <li><a href="#platforms">Platform tabs</a></li>
              <li><a href="#wordpress">WordPress</a></li>
              <li><a href="#shopify">Shopify</a></li>
              <li><a href="#frameworks">Frameworks</a></li>
              <li><a href="#cms">Other platforms</a></li>
              <li><a href="#gtm">Tag Manager</a></li>
              <li><a href="#csp">CSP and SRI</a></li>
              <li><a href="#verify">Verification</a></li>
            </ul>
          </aside>

          <article class="prose">
            <h2 id="platforms" style="margin-top:0;">Platform tabs</h2>
            <p>Pick the shortest route that matches how you publish. Each tab ends with a verification checklist.</p>

            <div data-tabs>
              <div class="tabs" role="tablist" aria-label="Install platform">
                <button class="tab" type="button" role="tab" id="itab-cdn" aria-controls="ipanel-cdn" aria-selected="true">CDN</button>
                <button class="tab" type="button" role="tab" id="itab-npm" aria-controls="ipanel-npm" aria-selected="false" tabindex="-1">npm</button>
                <button class="tab" type="button" role="tab" id="itab-wp" aria-controls="ipanel-wp" aria-selected="false" tabindex="-1">WordPress</button>
                <button class="tab" type="button" role="tab" id="itab-shopify" aria-controls="ipanel-shopify" aria-selected="false" tabindex="-1">Shopify</button>
                <button class="tab" type="button" role="tab" id="itab-cms" aria-controls="ipanel-cms" aria-selected="false" tabindex="-1">CMS</button>
                <button class="tab" type="button" role="tab" id="itab-gtm" aria-controls="ipanel-gtm" aria-selected="false" tabindex="-1">GTM</button>
              </div>

              <div class="tabpanel" role="tabpanel" id="ipanel-cdn" aria-labelledby="itab-cdn">
                <h3>Script tag or self-hosted file</h3>
                <div class="code-card">
                  <div class="code-head"><span>HTML</span><button class="copy" type="button">Copy</button></div>
                  <pre tabindex="0"><code>&lt;script
  src="https://cdn.jsdelivr.net/npm/@hothead01th/a11y-widget@1/dist/a11y-widget.iife.js"
  defer
  data-position="bottom-right"
  data-lang="auto"&gt;&lt;/script&gt;</code></pre>
                </div>
                <p class="copy-status" aria-live="polite"></p>
                <ol class="steps">
                  <li>Paste the tag before <code>&lt;/body&gt;</code>. Keep <code>defer</code> so it never blocks parsing.</li>
                  <li>For a self-hosted copy, place <code>a11y-widget.iife.js</code> and <code>fonts/atkinson-hyperlegible.woff2</code> on the same origin. The readable-font feature fetches the font only when used.</li>
                  <li>Options are read from the script's <code>data-*</code> attributes. Runtime API: <code>window.a11yWidget</code>.</li>
                </ol>
                ${shot('panel-colour', 'The Colour panel of the installed widget, showing contrast modes and a live ratio.')}
                <div class="verify">
                  <h3>Verify it works</h3>
                  <ul>
                    <li>Launcher is visible bottom-right at 1440px and 320px.</li>
                    <li>Panel opens by click and by <kbd>Alt</kbd> + <kbd>A</kbd>, closes with Escape.</li>
                    <li>Reload keeps the last settings; no console errors.</li>
                  </ul>
                </div>
              </div>

              <div class="tabpanel" role="tabpanel" id="ipanel-npm" aria-labelledby="itab-npm" hidden>
                <h3>npm package</h3>
                <div class="code-card">
                  <div class="code-head"><span>Terminal + entry</span><button class="copy" type="button">Copy</button></div>
                  <pre tabindex="0"><code>npm i @hothead01th/a11y-widget

import { initA11yWidget } from '@hothead01th/a11y-widget';

initA11yWidget({
  position: 'bottom-right',
  lang: 'auto',
  primary: '#08613f'
});</code></pre>
                </div>
                <p class="copy-status" aria-live="polite"></p>
                <ol class="steps">
                  <li>Import once in your client entry. Calling <code>initA11yWidget</code> twice reuses the singleton.</li>
                  <li>The package ships ESM, CJS, TypeScript declarations and a separate React wrapper.</li>
                  <li>For strict CSP, pass a nonce and allow the style policy; see <a href="#csp">CSP and SRI</a>.</li>
                </ol>
                <div class="verify">
                  <h3>Verify it works</h3>
                  <ul>
                    <li>Only one <code>[data-a11y-widget-host]</code> exists after client-side navigation.</li>
                    <li>TypeScript compiles with <code>strict</code>.</li>
                    <li>Settings persist after reload.</li>
                  </ul>
                </div>
              </div>

              <div class="tabpanel" role="tabpanel" id="ipanel-wp" aria-labelledby="itab-wp" hidden>
                <h3>WordPress / WooCommerce</h3>
                <ol class="steps">
                  <li>Download <a href="downloads/a11y-widget-wordpress.zip">a11y-widget-wordpress.zip</a>.</li>
                  <li>Plugins → Add New → Upload Plugin → choose the zip → Install → Activate.</li>
                  <li>Open Settings → Accessibility toolbar. Choose position, accent colour, language and a default profile (or none).</li>
                  <li>Tick the post types that should load it (posts, pages, products and any public custom type). Add excluded paths, one per line.</li>
                  <li>Save. If you run a page cache, clear it once; the script is enqueued in the footer with the <code>defer</code> strategy.</li>
                </ol>
                <div class="callout"><strong>The plugin bundles the script locally.</strong> It does not use a CDN, does not track visitors, verifies the settings nonce, sanitises every value and escapes output. <code>uninstall.php</code> removes its option.</div>
                <p style="margin-top:18px;"><a class="btn btn-primary" href="downloads/a11y-widget-wordpress.zip">Download the plugin</a></p>
                <h3>Plain snippet alternative</h3>
                <p>If you prefer code, add this to a child theme's <code>functions.php</code> and upload the bundle to <code>wp-content/uploads/a11y-widget/</code>.</p>
                <div class="code-card">
                  <div class="code-head"><span>functions.php</span><button class="copy" type="button">Copy</button></div>
                  <pre tabindex="0"><code>add_action('wp_enqueue_scripts', function () {
    wp_enqueue_script(
        'a11y-widget',
        content_url('/uploads/a11y-widget/a11y-widget.iife.js'),
        [],
        '1.0.0',
        ['in_footer' =&gt; true, 'strategy' =&gt; 'defer']
    );
});</code></pre>
                </div>
                <p class="copy-status" aria-live="polite"></p>
                <p>For data attributes, print a script tag in <code>wp_footer</code> instead of enqueueing. The plugin already does this safely.</p>
                ${shot('panel-mobile', 'The accessibility panel in its mobile full-screen layout after installing on WordPress.', 1480)}
                <div class="verify">
                  <h3>Verify it works</h3>
                  <ul>
                    <li>Launcher appears on an enabled post type and not on an excluded path.</li>
                    <li>Settings save with the nonce present; removing the nonce is rejected.</li>
                    <li>Deactivate and uninstall leave no option row behind.</li>
                  </ul>
                </div>
              </div>

              <div class="tabpanel" role="tabpanel" id="ipanel-shopify" aria-labelledby="itab-shopify" hidden>
                <h3>Shopify theme app extension (preferred)</h3>
                <ol class="steps">
                  <li>Download <a href="downloads/a11y-widget-shopify.zip">a11y-widget-shopify.zip</a>.</li>
                  <li>Copy <code>extensions/a11y-widget</code> into your Shopify app, then deploy with the Shopify CLI.</li>
                  <li>In the theme editor, open <strong>App embeds</strong>, enable <strong>Accessibility toolbar</strong> and save.</li>
                  <li>Set position, accent colour, language and default profile in the block settings. No theme code edit is required.</li>
                </ol>
                <h3>Liquid fallback</h3>
                <p>For a single store without an app, upload the bundle and <code>atkinson-hyperlegible.woff2</code> to the theme's <code>assets/</code> folder, then paste the snippet before <code>&lt;/body&gt;</code> in <code>theme.liquid</code>.</p>
                <div class="code-card">
                  <div class="code-head"><span>theme.liquid</span><button class="copy" type="button">Copy</button></div>
                  <pre tabindex="0"><code>{% comment %} a11y-widget: local asset, no remote code {% endcomment %}
&lt;script&gt;
  window.a11yWidgetOptions = {
    position: 'bottom-right',
    lang: 'auto'
  };
&lt;/script&gt;
{{ 'a11y-widget.iife.js' | asset_url | script_tag }}</code></pre>
                </div>
                <p class="copy-status" aria-live="polite"></p>
                <div class="callout warn">
                  <strong>Checkout is restricted on non-Plus stores.</strong> Theme app embeds and theme Liquid do not render in Shopify checkout. On Plus, checkout extensibility can host a UI extension, but this widget is not a checkout extension. Do not tell merchants it will appear there.
                </div>
                <p><strong>Fixed elements:</strong> chat bubbles and cookie banners often sit bottom-right. Move the widget with <code>data-position="bottom-left"</code> or raise the banner; test in the theme editor preview, not only in the admin.</p>
                ${shot('panel-profiles', 'The Profiles panel with the nine presets and a saved-profile field.', 1520)}
                <div class="verify">
                  <h3>Verify it works</h3>
                  <ul>
                    <li>Enabled in App embeds on Dawn and one paid Online Store 2.0 theme.</li>
                    <li>Launcher does not cover the chat bubble or cookie banner.</li>
                    <li>Storefront, product, collection and cart pages all load one bundle.</li>
                  </ul>
                </div>
              </div>

              <div class="tabpanel" role="tabpanel" id="ipanel-cms" aria-labelledby="itab-cms" hidden>
                <h3>Wix, Squarespace and Webflow</h3>
                <ol class="steps">
                  <li><strong>Wix:</strong> Settings → Custom Code → Add code to all pages, paste the CDN tag, apply to the site. Custom code requires a paid plan.</li>
                  <li><strong>Squarespace:</strong> Settings → Advanced → Code Injection → Footer, paste the tag. Code injection requires the Business plan or above.</li>
                  <li><strong>Webflow:</strong> Project Settings → Custom Code → Footer Code, paste the tag, publish to the staging and live domains.</li>
                  <li>For all three, add the widget's font file to the site's file manager if you self-host the bundle.</li>
                </ol>
                ${shot('panel-colour', 'The Colour panel shown after adding the script through a CMS custom-code field.')}
                <p><a class="text-link" href="#cms">Other platforms →</a></p>
              </div>

              <div class="tabpanel" role="tabpanel" id="ipanel-gtm" aria-labelledby="itab-gtm" hidden>
                <h3>Google Tag Manager</h3>
                <ol class="steps">
                  <li>Create a new tag → Custom HTML.</li>
                  <li>Paste the CDN script tag. Trigger on All Pages, or restrict it with a page-path condition.</li>
                  <li>Use Preview to check one page, then publish. GTM is a universal route when you cannot edit the theme.</li>
                </ol>
                ${shot('panel-navigation', 'The Navigation panel with the searchable outline of headings, links, fields and images.')}
                <div class="verify">
                  <h3>Verify it works</h3>
                  <ul>
                    <li>Exactly one launcher on the page, including after a client-side route change.</li>
                    <li>Tag does not fire in preview-only mode on production.</li>
                    <li>No consent bypass: if your site gates scripts, gate this one too.</li>
                  </ul>
                </div>
              </div>
            </div>

            <h2 id="wordpress">WordPress plugin reference</h2>
            <p>The plugin is a normal settings page under <strong>Settings → Accessibility toolbar</strong>. It uses the WordPress Settings API with a nonce and capability check.</p>
            <div class="table-wrap">
              <table>
                <caption>Plugin settings and behaviour</caption>
                <thead><tr><th scope="col">Setting</th><th scope="col">Values</th><th scope="col">Behaviour</th></tr></thead>
                <tbody>
                  <tr><td>Position</td><td>Bottom right, bottom left</td><td>Passed as a data attribute.</td></tr>
                  <tr><td>Accent colour</td><td>Hex colour</td><td>Validated with <code>sanitize_hex_color</code>; applied as <code>--a11y-primary</code>.</td></tr>
                  <tr><td>Language</td><td>Auto + 30 codes</td><td>Unknown values fall back to auto.</td></tr>
                  <tr><td>Default profile</td><td>None + nine presets</td><td>Applied only when the visitor has no stored settings.</td></tr>
                  <tr><td>Post types</td><td>Public types</td><td>At least one must be selected; empty means no output.</td></tr>
                  <tr><td>Excluded paths</td><td>One path per line</td><td>Prefix match against the request path, e.g. <code>/checkout</code>.</td></tr>
                </tbody>
              </table>
            </div>
            <div class="callout warn">
              Page-builder and cache testing (Gutenberg, Elementor, Divi, WP Rocket, Cloudflare Rocket Loader) is planned but <strong>not completed</strong> on this machine. The compatibility page marks it untested. Do not treat the plugin as verified on those stacks yet.
            </div>

            <h2 id="shopify">Shopify reference</h2>
            <p>The extension is an app embed block with settings for position, accent colour, language and default profile. It uses the theme extension's <code>asset_url</code>, so the bundle stays on the store's CDN and no remote script is required.</p>
            <ul>
              <li><strong>Online Store 2.0:</strong> supported by the app embed. Test on Dawn before publishing.</li>
              <li><strong>Older themes:</strong> use the Liquid snippet; there is no app embed target.</li>
              <li><strong>Checkout:</strong> not available on non-Plus. Plus requires a separate checkout UI extension.</li>
              <li><strong>Fixed elements:</strong> switch to bottom-left or adjust the chat/cookie banner offset.</li>
            </ul>

            <h2 id="frameworks">Frameworks</h2>
            <p>The npm package exports ESM, CJS and types. The snippets below are deliberately short; they assume a client-side entry and one initialisation.</p>
            <p><strong>SPA route changes:</strong> the widget mounts once on <code>document.body</code> and is not tied to a route. Client-side navigation does not remount it, so settings persist. If your framework replaces the entire body (rare), call <code>initA11yWidget()</code> again after the swap; the singleton reuses the same instance.</p>

            <h3>React</h3>
            <div class="code-card">
              <div class="code-head"><span>App.jsx</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>import { useEffect } from 'react';
import { initA11yWidget } from '@hothead01th/a11y-widget';

export default function App() {
  useEffect(() => {
    initA11yWidget({ position: 'bottom-right', lang: 'auto' });
  }, []);
  return &lt;YourRoutes /&gt;;
}</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h3>Next.js App Router</h3>
            <div class="code-card">
              <div class="code-head"><span>app/layout.tsx</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>import Script from 'next/script';

export default function RootLayout({ children }) {
  return (
    &lt;html lang="en"&gt;
      &lt;body&gt;
        {children}
        &lt;Script
          src="/a11y-widget.iife.js"
          strategy="afterInteractive"
          data-position="bottom-right"
          data-lang="auto"
        /&gt;
      &lt;/body&gt;
    &lt;/html&gt;
  );
}</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h3>Vue and Nuxt</h3>
            <div class="code-card">
              <div class="code-head"><span>App.vue</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>&lt;script setup&gt;
import { onMounted } from 'vue';
import { initA11yWidget } from '@hothead01th/a11y-widget';

onMounted(() => {
  initA11yWidget({ position: 'bottom-right', lang: 'auto' });
});
&lt;/script&gt;</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h3>Svelte and SvelteKit</h3>
            <div class="code-card">
              <div class="code-head"><span>+layout.svelte</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>&lt;script&gt;
  import { onMount } from 'svelte';
  import { initA11yWidget } from '@hothead01th/a11y-widget';
  onMount(() => initA11yWidget({ position: 'bottom-right' }));
&lt;/script&gt;</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h3>Angular</h3>
            <div class="code-card">
              <div class="code-head"><span>app.component.ts</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>import { Component, AfterViewInit } from '@angular/core';
import { initA11yWidget } from '@hothead01th/a11y-widget';

@Component({ selector: 'app-root', template: '&lt;router-outlet /&gt;' })
export class AppComponent implements AfterViewInit {
  ngAfterViewInit() {
    initA11yWidget({ position: 'bottom-right', lang: 'auto' });
  }
}</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h3>Astro</h3>
            <div class="code-card">
              <div class="code-head"><span>src/layouts/Base.astro</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>---
import '@hothead01th/a11y-widget/auto';
---
&lt;body&gt;
  &lt;slot /&gt;
&lt;/body&gt;</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h2 id="cms">Other platforms</h2>
            <div class="table-wrap">
              <table>
                <caption>Short guides, in order of least friction</caption>
                <thead><tr><th scope="col">Platform</th><th scope="col">Where the tag goes</th><th scope="col">Plan or caveat</th></tr></thead>
                <tbody>
                  <tr><td>BigCommerce</td><td>Storefront → Script Manager → Footer</td><td>Scripts are store-wide; exclude checkout if needed.</td></tr>
                  <tr><td>Magento / Adobe Commerce</td><td>Theme <code>default_head_blocks.xml</code> or a CMS block</td><td>Clear layout cache after deploy.</td></tr>
                  <tr><td>PrestaShop</td><td>Theme <code>footer.tpl</code> or a custom module</td><td>Use the local bundle to avoid remote-code rules.</td></tr>
                  <tr><td>Drupal</td><td><code>html.html.twig</code> before <code>&lt;/body&gt;</code></td><td>Attach a library or use a custom block.</td></tr>
                  <tr><td>Joomla</td><td>Template <code>index.php</code> or a custom HTML module</td><td>Disable the editor's script filtering for the tag.</td></tr>
                  <tr><td>Ghost</td><td>Code injection → Site footer</td><td>Available on all paid plans; no checkout.</td></tr>
                  <tr><td>HubSpot</td><td>Settings → Website → Pages → Footer HTML</td><td>Marketing Hub Professional or above for site-wide code.</td></tr>
                  <tr><td>Framer</td><td>Site Settings → Custom code → End of body</td><td>Publish to the production domain to test.</td></tr>
                </tbody>
              </table>
            </div>

            <h2 id="gtm">Google Tag Manager</h2>
            <p>Use a Custom HTML tag with the CDN snippet and an All Pages trigger. If your site uses consent management, gate the tag the same way you gate analytics. The widget itself sets no cookies.</p>
            <div class="code-card">
              <div class="code-head"><span>Custom HTML</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>&lt;script
  src="https://cdn.jsdelivr.net/npm/@hothead01th/a11y-widget@1/dist/a11y-widget.iife.js"
  defer
  data-position="bottom-right"
  data-lang="auto"&gt;&lt;/script&gt;</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>

            <h2 id="csp">Strict CSP, SRI and Trusted Types</h2>
            <p>The script accepts a nonce through the script element or <code>data-nonce</code>. The widget creates isolated style sheets, so a <code>style-src</code> without <code>'unsafe-inline'</code> will block the panel. Allow inline styles for the widget, or test a nonce-based style policy before shipping.</p>
            <div class="code-card">
              <div class="code-head"><span>Subresource Integrity for this build</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>${sri}</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>
            <p>Use it with a crossorigin script tag. The hash changes on every build; regenerate it after each release.</p>
            <div class="code-card">
              <div class="code-head"><span>script with nonce and SRI</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>&lt;script
  src="/assets/a11y-widget.iife.js"
  integrity="${sri}"
  crossorigin="anonymous"
  nonce="SERVER_GENERATED_NONCE"
  defer
  data-position="bottom-right"&gt;&lt;/script&gt;</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>
            <div class="callout warn">
              <strong>Trusted Types:</strong> the widget has a policy hook, but a full Trusted Types
              audit has not been run. Do not enable <code>require-trusted-types-for 'script'</code> in
              production until that test is completed. The compatibility page marks it untested.
            </div>

            <h2 id="verify">Verification checklist</h2>
            <ul>
              <li>Launcher visible bottom-right at 320px, 768px and 1440px.</li>
              <li>Click and <kbd>Alt</kbd> + <kbd>A</kbd> both open the panel; Escape closes and returns focus.</li>
              <li>Every tab is reachable with arrow keys; every control has a name and a visible value.</li>
              <li>Page zoom at 200% does not hide the panel or introduce horizontal scrolling.</li>
              <li>Settings persist after reload; Reset returns every control to its default.</li>
              <li>Excluded paths do not load the script.</li>
              <li>No requests to third-party analytics or font services in the network panel.</li>
            </ul>
            <div class="callout">
              <strong>This checklist confirms the widget loaded.</strong> Conformance for the widget interface and for this site is in the <a href="conformance/">conformance report</a>.
            </div>
          </article>
        </div>
      </section>
`;
}
