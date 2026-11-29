/** Home page: a long feature stack, not a card grid. */
export function home() {
  return `
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">Open source · MIT · 30 languages</p>
            <h1 class="display">The page should fit <em>the reader.</em></h1>
            <p class="lede">
              One script adds a panel for text, colour, motion, reading and navigation.
              It stays in a shadow root, starts off, and puts every change back.
            </p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="install/">Install the widget</a>
              <button class="btn btn-green" type="button" data-open-widget>Try it live</button>
            </div>
            <p class="hero-meta">The launcher sits bottom-right. The panel stays closed until someone asks for it.</p>
          </div>

          <div class="stage-wrap">
            <div class="stage">
              <div class="stage-bar" aria-hidden="true">
                <span class="stage-dots"><i></i><i></i><i></i></span>
                <span class="stage-url">your-site.com</span>
              </div>
              <div class="stage-body">
                <picture>
                  <source srcset="assets/panel-hero@2x.avif" type="image/avif" />
                  <source srcset="assets/panel-hero@2x.webp" type="image/webp" />
                  <img
                    src="assets/panel-hero@2x.png"
                    width="800"
                    height="992"
                    alt="The accessibility panel on a warm paper background. The selected tab is marked in yellow, and profile buttons fill the body."
                  />
                </picture>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section" id="capabilities">
        <div class="container">
          <div class="section-head">
            <span class="kicker">What visitors can change</span>
            <h2 class="h2">Small controls. <em>Real relief.</em></h2>
            <p class="sub">Eight groups of settings, each reversible, each stored in this browser. Nothing is sent anywhere.</p>
          </div>

          <article class="feature">
            <div class="feature-copy">
              <h3>Text that can grow</h3>
              <p>Size from 75% to 200%, line height, letter and word spacing, a readable font and a dyslexia-friendly option. Bold text and underlined links are separate switches.</p>
            </div>
            <div class="feature-visual type-sample" aria-hidden="true">
              <span class="aa">Aa</span><span class="aa-2">Aa</span><span class="aa-3">Aa</span>
            </div>
          </article>

          <article class="feature is-flip">
            <div class="feature-copy">
              <h3>Colour you can see</h3>
              <p>High contrast, inverted colours, grayscale, saturation and colour-vision previews. The panel shows the contrast ratio as a number, not only a swatch.</p>
            </div>
            <figure class="feature-shot">
              <img src="assets/panel-colour@2x.png" width="780" height="1332" alt="The Colour tab, with contrast mode, filters and a live contrast ratio." />
            </figure>
          </article>

          <article class="feature">
            <div class="feature-copy">
              <h3>Motion that can stop</h3>
              <p>Pause CSS animation, stop autoplay, hide images and reduce motion. Script-driven animation and some cross-origin GIFs keep moving. That limit is listed below.</p>
            </div>
            <div class="feature-visual motion-demo" aria-hidden="true">
              <span class="ring"></span><span class="pause-bar">Paused</span>
            </div>
          </article>

          <article class="feature is-flip">
            <div class="feature-copy">
              <h3>A path through the page</h3>
              <p>A skip link, landmark outlines, a stronger focus ring and a searchable list of headings, links and fields. Screen-reader help is those controls, not a separate mode.</p>
            </div>
            <figure class="feature-shot">
              <img src="assets/panel-navigation@2x.png" width="780" height="1332" alt="The Navigation tab, with skip link, focus outline and a page structure list." />
            </figure>
          </article>

          <article class="feature">
            <div class="feature-copy">
              <h3>Reading, speech and motor</h3>
              <p>A reading line, larger targets, a bigger cursor, read aloud and voice control where the browser supports it. Thirty interface languages, including right-to-left layout.</p>
            </div>
            <figure class="feature-shot">
              <img src="assets/panel-vision@2x.png" width="780" height="1332" alt="The Vision tab, with text size, spacing and font controls." />
            </figure>
          </article>
        </div>
      </section>

      <section class="pullquote">
        <div class="container">
          <blockquote>
            <p>Reading should follow the eye, <em>not fight the layout.</em></p>
          </blockquote>
          <p class="quote-by">A product principle. Not a customer review.</p>
        </div>
      </section>

      <section class="section section-white" id="profiles">
        <div class="container">
          <div class="section-head">
            <span class="kicker">Profiles</span>
            <h2 class="h2">One click. <em>Then fine-tune.</em></h2>
            <p class="sub">Nine presets combine common settings. This card shows the intent. The real panel applies them and lets every switch come back off.</p>
          </div>

          <div class="profiles-grid" data-profiles>
            <div class="profile-picker" role="group" aria-label="Preview a profile">
              <button class="profile-pick" type="button" data-profile-choice="dyslexia" aria-pressed="true">
                <span class="num" aria-hidden="true">1</span> Dyslexia
              </button>
              <button class="profile-pick" type="button" data-profile-choice="low-vision" aria-pressed="false">
                <span class="num" aria-hidden="true">2</span> Low vision
              </button>
              <button class="profile-pick" type="button" data-profile-choice="adhd" aria-pressed="false">
                <span class="num" aria-hidden="true">3</span> ADHD
              </button>
              <button class="profile-pick" type="button" data-profile-choice="motor" aria-pressed="false">
                <span class="num" aria-hidden="true">4</span> Motor impairment
              </button>
              <p class="profile-note">Five more profiles — blind / screen reader, colour-blind, epilepsy-safe, cognitive and older users — are in the panel.</p>
              <button class="btn btn-secondary btn-sm" type="button" data-open-widget>Open the panel</button>
            </div>

            <div class="preview-wrap">
              <div class="preview-label"><span>Sample</span><span data-profile-name>Dyslexia</span></div>
              <div class="preview" data-profile-preview data-profile="dyslexia">
                <h3>Make the page easier to read.</h3>
                <p>This paragraph is the sample. Choosing a profile changes spacing, contrast, target size or reading focus in this card only.</p>
                <p class="pv-extra">Secondary text and a supporting sentence for comparison.</p>
                <div class="pv-row">
                  <button class="pv-btn" type="button">Primary action</button>
                  <a class="pv-link" href="#profiles">A text link</a>
                </div>
              </div>
            </div>
          </div>

          <figure class="feature-shot feature-shot-wide">
            <img src="assets/panel-profiles@2x.png" width="780" height="1520" alt="The Profiles tab, with nine presets on warm paper and the active preset marked in yellow." />
          </figure>
        </div>
      </section>

      <section class="section" id="try">
        <div class="container demo-band">
          <div>
            <span class="kicker">On this page</span>
            <h2 class="h2">Try three switches.</h2>
            <p class="sub">They call the same API a host site uses. Reset puts the page back.</p>
          </div>
          <div class="demo" data-demo>
            <div class="demo-head">
              <span class="demo-title">Live demo</span>
              <button class="demo-reset" type="button" data-demo-reset>Reset demo</button>
            </div>
            <div class="demo-switches">
              <button class="switch" type="button" role="switch" aria-checked="false" data-demo-switch="dyslexia" data-control="text.dyslexiaFont">
                <span class="switch-track" aria-hidden="true"></span>
                <span>Dyslexia-friendly font</span>
              </button>
              <button class="switch" type="button" role="switch" aria-checked="false" data-demo-switch="contrast" data-control="colour.mode">
                <span class="switch-track" aria-hidden="true"></span>
                <span>High contrast</span>
              </button>
              <button class="switch" type="button" role="switch" aria-checked="false" data-demo-switch="reading" data-control="reading.mode">
                <span class="switch-track" aria-hidden="true"></span>
                <span>Reading mode</span>
              </button>
            </div>
            <p class="demo-status" data-demo-status aria-live="polite">Changes this page with the same API visitors use.</p>
          </div>
        </div>
      </section>

      <section class="section section-white" id="install">
        <div class="container install-band">
          <div>
            <span class="kicker">Install</span>
            <h2 class="h2">One script.</h2>
            <p class="sub">Paste it before the closing body tag, or import the package. The full guide covers WordPress, Shopify, React and a strict content-security policy.</p>
            <p style="margin-top:24px;"><a class="btn btn-primary" href="install/">Read the install guide</a></p>
          </div>
          <div>
            <div class="code-card">
              <div class="code-head"><span>Before &lt;/body&gt;</span><button class="copy" type="button">Copy</button></div>
              <pre tabindex="0"><code>&lt;script
  src="https://cdn.jsdelivr.net/npm/@hothead01th/a11y-widget@1/dist/a11y-widget.iife.js"
  defer
  data-position="bottom-right"
  data-lang="auto"&gt;&lt;/script&gt;</code></pre>
            </div>
            <p class="copy-status" aria-live="polite"></p>
          </div>
        </div>
      </section>

      <section class="cta">
        <div class="container cta-inner">
          <div>
            <h2>Give every visitor a way to adjust the page.</h2>
            <p>One script. Thirty languages. No tracking.</p>
          </div>
          <div class="cta-actions">
            <a class="btn btn-primary" href="install/">Install the widget</a>
            <button class="btn btn-green" type="button" data-open-widget>Try the panel</button>
          </div>
        </div>
      </section>
`;
}