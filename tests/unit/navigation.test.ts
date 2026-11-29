import { describe, expect, it } from 'vitest';
import { attr, makeWidget, sheetText } from './utils';

describe('navigation module', () => {
  it('injects a skip link that targets the main content', () => {
    document.body.innerHTML = '<nav>Menu</nav><main id="content"><h1>Title</h1></main>';
    const widget = makeWidget();
    widget.set('nav.skipLink', true);
    const link = document.querySelector<HTMLAnchorElement>('.a11y-widget-skip-link');
    expect(link).not.toBeNull();
    expect(link?.getAttribute('href')).toBe('#content');
    expect(link?.textContent).toBeTruthy();

    widget.set('nav.skipLink', false);
    expect(document.querySelector('.a11y-widget-skip-link')).toBeNull();
  });

  it('creates a target id when the page has none, and cleans it up', () => {
    document.body.innerHTML = '<main><h1>Title</h1></main>';
    const widget = makeWidget();
    widget.set('nav.skipLink', true);
    const main = document.querySelector('main')!;
    expect(main.id).toBe('a11y-widget-main');
    widget.set('nav.skipLink', false);
    expect(main.hasAttribute('id')).toBe(false);
    expect(main.hasAttribute('tabindex')).toBe(false);
  });

  it('adds strong focus outlines and landmark outlines', () => {
    const widget = makeWidget();
    widget.set('nav.focusOutline', true);
    widget.set('nav.landmarkOutline', true);
    const css = sheetText('navigation:navigation');
    expect(css).toContain('outline:4px solid #ffbf47');
    expect(css).toContain('outline:3px dashed #1a56db');
    expect(attr('focus-outline')).toBe('true');
    expect(attr('landmarks')).toBe('true');
  });
});

describe('best-effort remediation', () => {
  it('names fields and clear filenames without inventing a page language', () => {
    document.documentElement.removeAttribute('lang');
    document.body.innerHTML = `
      <main>
        <button></button>
        <button aria-label="Author label">X</button>
        <a href="/about-us"><img src="/team-photo.jpg"></a>
        <input type="text" placeholder="Search site">
        <img src="/logo.png">
        <img src="/IMG_2048.jpg">
        <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">
      </main>`;
    const widget = makeWidget();
    widget.set('nav.autoFix', true);

    expect(document.documentElement.hasAttribute('lang')).toBe(false);
    const buttons = document.querySelectorAll('button');
    expect(buttons[1]?.getAttribute('aria-label')).toBe('Author label');
    expect(buttons[0]?.hasAttribute('aria-label')).toBe(false);
    expect(document.querySelector('a[href="/about-us"]')?.getAttribute('aria-label')).toBe('About us');
    expect(document.querySelector('input')?.getAttribute('aria-label')).toBe('Search site');
    expect(document.querySelector('img[src="/logo.png"]')?.getAttribute('alt')).toBe('logo');
    expect(document.querySelector('img[src="/team-photo.jpg"]')?.getAttribute('alt')).toBe('team photo');
    expect(document.querySelector('img[src="/IMG_2048.jpg"]')?.hasAttribute('alt')).toBe(false);
    expect(document.querySelector('img[src^="data:"]')?.getAttribute('alt')).toBe('');
    expect(document.documentElement.getAttribute('data-a11y-fixes')).toBeTruthy();
  });

  it('undoes every fix when switched off', () => {
    document.documentElement.removeAttribute('lang');
    document.body.innerHTML = '<main><img src="/logo.png"><button></button><input placeholder="Search site"></main>';
    const widget = makeWidget();
    widget.set('nav.autoFix', true);
    expect(document.documentElement.hasAttribute('lang')).toBe(false);
    expect(document.querySelector('img')?.getAttribute('alt')).toBe('logo');
    widget.set('nav.autoFix', false);
    expect(document.documentElement.hasAttribute('lang')).toBe(false);
    expect(document.querySelector('img')?.hasAttribute('alt')).toBe(false);
    expect(document.querySelector('button')?.hasAttribute('aria-label')).toBe(false);
    expect(document.querySelector('input')?.hasAttribute('aria-label')).toBe(false);
  });

  it('makes clickable divs keyboard operable', () => {
    document.body.innerHTML = '<main><div onclick="void 0" id="tile">Open</div></main>';
    const widget = makeWidget();
    widget.set('nav.autoFix', true);
    const tile = document.querySelector<HTMLElement>('#tile')!;
    expect(tile.getAttribute('role')).toBe('button');
    expect(tile.getAttribute('tabindex')).toBe('0');
    let clicks = 0;
    tile.addEventListener('click', () => {
      clicks += 1;
    });
    tile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(clicks).toBe(1);
  });
});
