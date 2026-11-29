=== a11y widget ===
Contributors: a11y-widget
Tags: accessibility, a11y, toolbar, wcag, dyslexia
Requires at least: 6.3
Requires PHP: 7.4
Stable tag: 1.0.0
License: MIT
License URI: https://opensource.org/licenses/MIT

Adds a floating accessibility toolbar with text, colour, motion, reading, navigation and speech controls. Bundled locally, no tracking, no legal-compliance claim.

== Description ==

a11y widget gives visitors controls for:

* Text size (75–200%), line height, letter and word spacing, readable and dyslexia-friendly fonts.
* High contrast, dark, inverted, grayscale, saturation and colour-vision filters.
* Pause animations, stop autoplay, hide images and reduce motion.
* Larger cursor, cursor highlight, bigger targets and extra spacing.
* Skip link, focus outlines, landmarks and a searchable page outline.
* Reading mode, reading guide, focus mode and content spacing.
* Read aloud, optional voice control and 30 interface languages, including RTL.

The script is bundled inside the plugin. It makes no analytics, advertising or third-party requests. The only optional network request is the local font file when a visitor enables the readable font.

= What this plugin does not do =

It does not make a site WCAG, ADA, EAA or Section 508 compliant. It does not fix missing labels, broken heading order, inaccessible checkout flows or content that requires a human rewrite. It is an overlay of visitor preferences, not a compliance certificate.

== Installation ==

1. Upload the zip in Plugins → Add New → Upload Plugin, or copy the folder to `wp-content/plugins/`.
2. Activate the plugin.
3. Open Settings → A11y widget and choose position, accent colour, language, default profile, page types and excluded paths.
4. Save and clear any page cache.

== Frequently Asked Questions ==

= Does it load code from a CDN? =
No. The script and font are inside the plugin.

= Does it set cookies? =
No. Preferences use localStorage with an in-memory fallback. There are no cookies and no analytics.

= Does it work with WooCommerce? =
The product post type can be enabled. Checkout behaviour was not tested; exclude checkout paths with the settings field if needed.

= Will it appear on every page? =
Only on the selected public post types, and never on a path that matches an excluded prefix.

= Does it make my site compliant? =
No. No overlay can. The plugin adds controls; compliance still depends on the whole site and a human audit.

== Screenshots ==

1. The toolbar panel in its desktop layout.
2. The same panel on a narrow screen.

== Changelog ==

= 1.0.0 =
* First release: settings page, local bundle, nonce-protected settings, uninstall cleanup.
