# Shopify theme app extension

This folder contains a ready theme app extension and a manual Liquid fallback.

## Extension (preferred)

1. Copy `extensions/a11y-widget/` into your Shopify app repository.
2. Deploy with the Shopify CLI (`shopify app deploy`).
3. In the theme editor open **App embeds**, enable **Accessibility toolbar**, and save.
4. Set position, accent colour, language, default profile and mobile behaviour in the block settings.

The bundle and font are local extension assets. No remote script, no tracking, no cookies.

## Manual fallback

`a11y-widget.liquid` is the snippet to paste before `</body>` in `theme.liquid`.
Upload `a11y-widget.iife.js` and `atkinson-hyperlegible.woff2` to the theme's `assets/` folder first.

## Limits

- Shopify checkout does not render theme app embeds or theme Liquid. The widget cannot load there
  on non-Plus stores. Plus stores need a separate checkout UI extension, which this project does not
  ship.
- Test chat bubbles and cookie banners in the theme editor; switch to bottom-left if they overlap.
- The extension is not yet tested on a live development store. See the compatibility page.
