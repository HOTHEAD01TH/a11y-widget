# Design rationale

## What changed

The site and the widget now share one product: a warm canvas, blue and green actions, a yellow
highlight, and Schibsted Grotesk at a tight display ratio. The homepage is a feature stack — hero,
stacked features, a principle quote, the real panel in the page — rather than a card grid.

### 1. One committed visual world

- **Palette:** warm canvas (`#f7f4ec`), ink (`#1c2833`), blue actions (`#0b57c2`), green actions
  (`#0e7a34`) and a yellow highlight (`#ffe56a`). Dark theme uses the same ink family on `#12171c`.
- **Type:** Schibsted Grotesk, self-hosted, SIL Open Font License. Display is weight 600, line-height
  1.12–1.15, letter-spacing about -0.02em. Body is 18px. Graphik is not used.
- **Depth:** one-pixel rules, a peach field behind product shots, and the panel itself in the page.
- **Motion:** a paused-motion demo and short hovers. `prefers-reduced-motion` removes animation.

### 2. A hero that shows the product once

The old hero repeated the panel twice and pushed the demo below the fold. The new hero is a true
two-column composition: the claim on the left, one real panel capture on the right, and a compact
live demo underneath it. The widget starts closed; the launcher is visible bottom-right. "Try it
live" opens the real panel.

The live demo is not a mockup. Its three switches call the same public API a host site uses:
`text.dyslexiaFont`, `colour.mode` and `reading.mode`. Reset restores the defaults. This proves the
product in the first viewport without asking anyone to install it.

### 3. Layout variety tied to meaning

- **Bento grid** for "What visitors can change": tiles vary in span because the feature groups vary
  in weight, and each tile carries a small working demonstration (type sizes, swatches, paused
  motion, a reading line, target sizes, a waveform).
- **Before/after profile preview** instead of another card row. Selecting Dyslexia, Low vision, ADHD
  or Motor changes a sample article in place. It is labelled as an illustration, not a simulation of
  the visitor's site.
- **Tabbed install** with platform-specific steps, code and a verification checklist.
- **Sticky side navigation** on install, compatibility and the docs pages, with scroll-spy state.

### 4. Accessibility as the design system, not a patch

- 18px body, 1.65 line height, AAA body contrast; every grey was audited, not eyeballed.
- 44px minimum controls, visible 3px focus rings, skip link first in the DOM, semantic landmarks.
- Light and dark themes share tokens; both are audited with axe on every page.
- No horizontal scroll at 320px; tables and code scroll inside their own focusable regions.
- No tracking, no cookies, no third-party fonts or scripts.
- The widget interface and this site are stated as WCAG 2.2 Level AA, with the tests named in the
  conformance report. Engineering limits of the page adaptations stay on their own page.

## What was intentionally not done

- No fake screenshots of WordPress or Shopify admin screens. The install pages use real captures of
  the widget and mark live platform installs as untested.
- No invented CI badge or repository URL. The evidence page links to local evidence files and states
  the AT gap.
- No accessibility overlay claim. The site says plainly that an overlay complements accessible design
  and does not replace it.
