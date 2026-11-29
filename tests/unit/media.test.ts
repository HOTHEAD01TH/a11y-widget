import { describe, expect, it } from 'vitest';
import { attr, makeWidget, sheetText } from './utils';

describe('media & motion module', () => {
  it('hides images and shows their alt text instead', () => {
    document.body.innerHTML = '<img src="/cat.jpg" alt="A sleeping cat"><img src="/chart-2024.png">';
    const widget = makeWidget();
    widget.set('media.hideImages', true);

    const placeholders = document.querySelectorAll('[data-a11y-alt-placeholder]');
    expect(placeholders).toHaveLength(2);
    expect(placeholders[0]?.textContent).toBe('[A sleeping cat]');
    expect(placeholders[1]?.textContent).toBe('[chart 2024]');
    expect(document.querySelector('img')?.hasAttribute('data-a11y-img-hidden')).toBe(true);

    widget.set('media.hideImages', false);
    expect(document.querySelectorAll('[data-a11y-alt-placeholder]')).toHaveLength(0);
  });

  it('flags images without alt text', () => {
    const widget = makeWidget();
    widget.set('media.flagMissingAlt', true);
    expect(sheetText('media:media')).toContain('img:not([alt])');
    expect(attr('flag-alt')).toBe('true');
  });

  it('freezes CSS animations and pauses media', () => {
    document.body.innerHTML =
      '<video autoplay muted></video><div style="animation: spin 1s infinite"></div>';
    const widget = makeWidget();
    widget.set('media.pauseAnimations', true);
    widget.set('media.stopAutoplay', true);
    const css = sheetText('media:media');
    expect(css).toContain('animation-play-state: paused');
    expect(css).toContain('transition-duration: 0.001ms');
    const video = document.querySelector('video')!;
    expect(video.autoplay).toBe(false);
    expect(attr('freeze')).toBe('true');
  });

  it('mutes media and restores the previous state', () => {
    document.body.innerHTML = '<audio></audio>';
    const widget = makeWidget();
    const audio = document.querySelector('audio')!;
    audio.muted = false;
    widget.set('media.mute', true);
    expect(audio.muted).toBe(true);
    widget.set('media.mute', false);
    expect(audio.muted).toBe(false);
  });

  it('combines seizure-safe mode into freeze, autoplay stop and flashing removal', () => {
    const widget = makeWidget();
    widget.set('media.seizure', true);
    const css = sheetText('media:media');
    expect(css).toContain('animation-play-state: paused');
    expect(css).toContain('[class*="flash"]');
    expect(attr('seizure')).toBe('true');
  });

  it('shows alt text on hover and dismisses it with Escape', () => {
    document.body.innerHTML = '<a href="#loaf"><img alt="A round loaf" src="/loaf.png"></a>';
    const widget = makeWidget();
    widget.set('media.altOnHover', true);
    const link = document.querySelector<HTMLAnchorElement>('a')!;
    const img = document.querySelector<HTMLImageElement>('img')!;
    link.focus();
    const tip = document.querySelector<HTMLElement>('[data-a11y-alt-tip]')!;
    expect(tip.textContent).toBe('A round loaf');
    expect(tip.style.display).toBe('block');
    expect(tip.style.pointerEvents).toBe('auto');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip.style.display).toBe('none');
    expect(document.activeElement).toBe(link);

    img.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(tip.style.display).toBe('none');

    document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    img.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    img.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(tip.textContent).toBe('A round loaf');

    img.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: tip }));
    expect(tip.style.display).toBe('block');
    tip.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    expect(tip.style.display).toBe('none');
    widget.set('media.altOnHover', false);
    expect(document.querySelector('[data-a11y-alt-tip]')).toBeNull();
  });

  it('hides background images and disables parallax', () => {
    const widget = makeWidget();
    widget.set('media.hideBackgrounds', true);
    widget.set('media.parallax', true);
    const css = sheetText('media:media');
    expect(css).toContain('background-image:none');
    expect(css).toContain('background-attachment:scroll');
  });
});

describe('integrator media hooks', () => {
  it('renders only configured hooks and runs them on click', () => {
    let captions = 0;
    const widget = makeWidget({ mediaHooks: { captions: () => { captions += 1; } } });
    const container = document.createElement('div');
    const ctx = widget.moduleContext('media')!;
    widget
      .listModules()
      .find((module) => module.id === 'media')!
      .render?.(container, ctx);

    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.map((button) => button.textContent)).toEqual([widget.t('control.captions')]);
    buttons[0]?.click();
    expect(captions).toBe(1);
  });

  it('renders nothing when no hooks are configured', () => {
    const widget = makeWidget();
    const container = document.createElement('div');
    const ctx = widget.moduleContext('media')!;
    widget
      .listModules()
      .find((module) => module.id === 'media')!
      .render?.(container, ctx);
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});
