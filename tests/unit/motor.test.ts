import { describe, expect, it } from 'vitest';
import { attr, makeWidget, sheetText } from './utils';

describe('motor module', () => {
  it('applies a larger cursor with the chosen colour', () => {
    const widget = makeWidget();
    widget.set('motor.cursorSize', 'large');
    widget.set('motor.cursorColour', 'white');
    expect(attr('cursor')).toBe('large-white');
    const css = sheetText('motor:motor');
    expect(css).toContain('data:image/svg+xml');
    expect(decodeURIComponent(css)).toContain('fill="#fff"');
  });

  it('draws a cursor highlight ring that follows the pointer', () => {
    const widget = makeWidget();
    widget.set('motor.cursorHighlight', true);
    const ring = document.querySelector('[data-a11y-widget-element="motor:cursor-ring"]');
    expect(ring).not.toBeNull();
    expect(attr('cursor-highlight')).toBeNull(); // no page attribute needed
    widget.set('motor.cursorHighlight', false);
    expect(document.querySelector('[data-a11y-widget-element="motor:cursor-ring"]')).toBeNull();
  });

  it('adds reading guide and mask overlays, one at a time', () => {
    const widget = makeWidget();
    widget.set('motor.readingGuide', true);
    expect(document.querySelector('[data-a11y-widget-element="motor:reading-guide"]')).not.toBeNull();
    widget.set('motor.readingMask', true);
    expect(document.querySelector('[data-a11y-widget-element="motor:reading-mask"]')).not.toBeNull();
    widget.set('motor.readingGuide', false);
    widget.set('motor.readingMask', false);
    expect(document.querySelector('[data-a11y-widget-element="motor:reading-guide"]')).toBeNull();
    expect(document.querySelector('[data-a11y-widget-element="motor:reading-mask"]')).toBeNull();
  });

  it('enlarges targets and spaces controls', () => {
    const widget = makeWidget();
    widget.set('motor.targets', true);
    widget.set('motor.spacing', true);
    const css = sheetText('motor:motor');
    expect(css).toContain('min-height:44px');
    expect(css).toContain('margin-block:.45em');
    expect(attr('targets')).toBe('true');
    expect(attr('spacing')).toBe('true');
  });

  it('ignores clicks after a tremor-sized pointer move', () => {
    const widget = makeWidget();
    widget.set('motor.clickGuard', true);
    const button = document.createElement('button');
    let clicked = 0;
    button.addEventListener('click', () => {
      clicked += 1;
    });
    document.body.append(button);
    button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 40, clientY: 30 }));
    expect(clicked).toBe(0);
  });

  it('renders an on-screen keyboard that types into the focused field', () => {
    document.body.innerHTML = '<input id="field" type="text">';
    const widget = makeWidget();
    widget.set('motor.keyboard', true);
    const field = document.querySelector<HTMLInputElement>('#field')!;
    field.focus();
    const keyboard = document.querySelector('[data-a11y-keyboard]');
    expect(keyboard).not.toBeNull();
    const keyA = Array.from(keyboard!.querySelectorAll('button')).find((b) => b.textContent === 'a');
    keyA?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(field.value).toBe('a');
    widget.set('motor.keyboard', false);
    expect(document.querySelector('[data-a11y-keyboard]')).toBeNull();
  });

  it('hides voice control when the browser has no speech recognition', () => {
    const widget = makeWidget();
    const voice = widget.listControls().find((c) => c.id === 'motor.voice');
    expect(voice).toBeUndefined();
  });
});
