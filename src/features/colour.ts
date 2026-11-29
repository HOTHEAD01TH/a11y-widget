import type { ActionSpec, ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { contrastLevel, contrastRatio, type ContrastLevel } from '../core/color';

const CB_FILTERS: Record<string, string> = {
  // Vienot/Brettel-style approximation matrices, sRGB.
  protanopia: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
  deuteranopia: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
  tritanopia: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
  achromatopsia: '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0',
};

const CB_LABELS: Record<string, string> = {
  none: 'cb.none',
  protanopia: 'cb.protanopia',
  deuteranopia: 'cb.deuteranopia',
  tritanopia: 'cb.tritanopia',
  achromatopsia: 'cb.achromatopsia',
};

export interface ContrastFeedback {
  ratio: number;
  level: ContrastLevel;
  text: string;
  background: string;
}

export class ColourModule extends BaseFeature {
  readonly id = 'colour';
  readonly group = 'colour' as const;
  readonly titleKey = 'section.colour';

  readonly actions: ActionSpec[] = [
    {
      id: 'colour.lowSaturation',
      group: 'colour',
      labelKey: 'action.lowSaturation',
      run: (ctx) => ctx.widget.set('colour.saturation', 60),
    },
    {
      id: 'colour.highSaturation',
      group: 'colour',
      labelKey: 'action.highSaturation',
      run: (ctx) => ctx.widget.set('colour.saturation', 150),
    },
  ];

  readonly controls: ControlSpec[] = [
    {
      id: 'colour.mode',
      group: 'colour',
      kind: 'select',
      labelKey: 'control.colourMode',
      default: 'default',
      options: [
        { value: 'default', labelKey: 'mode.default' },
        { value: 'dark', labelKey: 'mode.dark' },
        { value: 'light', labelKey: 'mode.light' },
        { value: 'hcDark', labelKey: 'mode.hcDark' },
        { value: 'hcLight', labelKey: 'mode.hcLight' },
        { value: 'inverted', labelKey: 'mode.inverted' },
        { value: 'monochrome', labelKey: 'mode.monochrome' },
      ],
    },
    { id: 'colour.invert', group: 'colour', kind: 'switch', labelKey: 'control.invert', default: false },
    {
      id: 'colour.grayscale',
      group: 'colour',
      kind: 'switch',
      labelKey: 'control.grayscale',
      default: false,
    },
    {
      id: 'colour.saturation',
      group: 'colour',
      kind: 'range',
      labelKey: 'control.saturation',
      default: 100,
      min: 0,
      max: 200,
      step: 10,
      unit: '%',
    },
    {
      id: 'colour.cb',
      group: 'colour',
      kind: 'select',
      labelKey: 'control.cbFilter',
      hintKey: 'hint.cbFilter',
      default: 'none',
      options: Object.entries(CB_LABELS).map(([value, labelKey]) => ({ value, labelKey })),
    },
    {
      id: 'colour.text',
      group: 'colour',
      kind: 'color',
      labelKey: 'control.textColour',
      default: '',
    },
    {
      id: 'colour.background',
      group: 'colour',
      kind: 'color',
      labelKey: 'control.backgroundColour',
      default: '',
    },
    {
      id: 'colour.headings',
      group: 'colour',
      kind: 'color',
      labelKey: 'control.headingColour',
      default: '',
    },
    {
      id: 'colour.brightness',
      group: 'colour',
      kind: 'range',
      labelKey: 'control.brightness',
      default: 100,
      min: 50,
      max: 150,
      step: 5,
      unit: '%',
    },
    {
      id: 'colour.contrast',
      group: 'colour',
      kind: 'range',
      labelKey: 'control.contrast',
      default: 100,
      min: 50,
      max: 150,
      step: 5,
      unit: '%',
    },
    { id: 'colour.night', group: 'colour', kind: 'switch', labelKey: 'control.night', default: false },
  ];

  override sync(ctx: ModuleContext): void {
    const forcedColors = ctx.capabilities.forcedColors;
    const mode = forcedColors ? 'default' : String(ctx.get('colour.mode') ?? 'default');
    const invert = !forcedColors && (ctx.isOn('colour.invert') || mode === 'inverted');
    const grayscale = !forcedColors && (ctx.isOn('colour.grayscale') || mode === 'monochrome');
    const saturation = forcedColors ? 100 : Number(ctx.get('colour.saturation') ?? 100);
    const brightness = forcedColors ? 100 : Number(ctx.get('colour.brightness') ?? 100);
    const contrast = forcedColors ? 100 : Number(ctx.get('colour.contrast') ?? 100);
    const night = !forcedColors && ctx.isOn('colour.night');
    const cb = forcedColors ? 'none' : String(ctx.get('colour.cb') ?? 'none');

    // --- filters -----------------------------------------------------------
    const parts: string[] = [];
    if (invert) parts.push('invert(1)', 'hue-rotate(180deg)');
    if (grayscale) parts.push('grayscale(1)');
    if (saturation !== 100) parts.push(`saturate(${(saturation / 100).toFixed(2)})`);
    if (night) parts.push('sepia(0.45)', 'saturate(1.15)');
    if (brightness !== 100) parts.push(`brightness(${(brightness / 100).toFixed(2)})`);
    if (contrast !== 100) parts.push(`contrast(${(contrast / 100).toFixed(2)})`);
    if (cb !== 'none' && CB_FILTERS[cb]) parts.push(`url(#a11y-cb-${cb})`);

    let css = '';
    if (parts.length > 0) {
      css += `html[data-a11y-filtered]{filter:${parts.join(' ')} !important}\n`;
      // Counter-filter the widget so the toolbar stays legible under inversion
      // and brightness changes. Grayscale/saturation cannot be undone.
      const counter: string[] = [];
      if (invert) counter.push('invert(1)', 'hue-rotate(180deg)');
      if (brightness !== 100) counter.push(`brightness(${(100 / brightness).toFixed(3)})`);
      if (counter.length > 0) {
        css += `[data-a11y-widget-host]{filter:${counter.join(' ')} !important}\n`;
      }
    }

    // --- colour modes ------------------------------------------------------
    if (mode === 'dark' || mode === 'hcDark') {
      const hc = mode === 'hcDark';
      css += `html[data-a11y-colour-mode="${mode}"]{background:#000 !important;color:#fff !important;color-scheme:dark !important}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] body{background:#000 !important;color:#fff !important}\n`;
      css +=
        `html[data-a11y-colour-mode="${mode}"] body *:not(img):not(video):not(canvas):not(svg):not(picture):not(iframe){` +
        `background-color:transparent !important;color:${hc ? '#fff' : '#eaeaea'} !important;` +
        `border-color:${hc ? '#fff' : '#6b6b6b'} !important;${hc ? 'box-shadow:none !important;text-shadow:none !important;' : ''}}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] :where(a,a *){color:#9cc4ff !important;text-decoration:underline !important}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] :where(button,input,select,textarea){background:#111 !important;color:#fff !important;border:1px solid #fff !important}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] :where(input,textarea){background:#111 !important;color:#fff !important}\n`;
    }
    if (mode === 'light' || mode === 'hcLight') {
      const hc = mode === 'hcLight';
      css += `html[data-a11y-colour-mode="${mode}"]{background:#fff !important;color:#000 !important;color-scheme:light !important}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] body{background:#fff !important;color:#000 !important}\n`;
      css +=
        `html[data-a11y-colour-mode="${mode}"] body *:not(img):not(video):not(canvas):not(svg):not(picture):not(iframe){` +
        `background-color:transparent !important;color:#000 !important;border-color:${hc ? '#000' : '#767676'} !important;` +
        `${hc ? 'box-shadow:none !important;text-shadow:none !important;' : ''}}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] :where(a,a *){color:${hc ? '#0033cc' : '#0b4fd8'} !important;text-decoration:underline !important}\n`;
      css += `html[data-a11y-colour-mode="${mode}"] :where(input,textarea){background:#fff !important;color:#000 !important;border:1px solid #000 !important}\n`;
    }

    // --- explicit user colours --------------------------------------------
    const textColour = String(ctx.get('colour.text') ?? '');
    const background = String(ctx.get('colour.background') ?? '');
    const headings = String(ctx.get('colour.headings') ?? '');
    if (textColour) {
      css += `html[data-a11y-custom-text] body, html[data-a11y-custom-text] body *:not(svg *):not(img){color:${textColour} !important}\n`;
    }
    if (background) {
      css += `html[data-a11y-custom-bg]{background:${background} !important}\n`;
      css += `html[data-a11y-custom-bg] body{background:${background} !important}\n`;
      css += `html[data-a11y-custom-bg] body > *{background-color:transparent !important}\n`;
    }
    if (headings) {
      css += `html[data-a11y-custom-headings] :where(h1,h2,h3,h4,h5,h6,[role="heading"]){color:${headings} !important}\n`;
    }

    ctx.style('colour', css || null);

    // --- SVG colour-vision filters ----------------------------------------
    if (cb !== 'none' && CB_FILTERS[cb] && !ctx.doc.querySelector('[data-a11y-cb-defs]')) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = ctx.doc.createElementNS(ns, 'svg');
      svg.setAttribute('data-a11y-cb-defs', '');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
      const defs = ctx.doc.createElementNS(ns, 'defs');
      for (const [name, matrix] of Object.entries(CB_FILTERS)) {
        const filter = ctx.doc.createElementNS(ns, 'filter');
        filter.setAttribute('id', `a11y-cb-${name}`);
        filter.setAttribute('color-interpolation-filters', 'sRGB');
        const matrixEl = ctx.doc.createElementNS(ns, 'feColorMatrix');
        matrixEl.setAttribute('type', 'matrix');
        matrixEl.setAttribute('values', matrix);
        filter.appendChild(matrixEl);
        defs.appendChild(filter);
      }
      svg.appendChild(defs);
      ctx.element('cb-defs', svg);
    } else if (cb === 'none') {
      ctx.element('cb-defs', null);
    }

    ctx.attr('filtered', parts.length > 0 ? 'true' : null);
    ctx.attr('colour-mode', mode !== 'default' ? mode : null);
    ctx.attr('custom-text', textColour ? 'true' : null);
    ctx.attr('custom-bg', background ? 'true' : null);
    ctx.attr('custom-headings', headings ? 'true' : null);
  }
}

/** Contrast feedback for the colour pickers (WCAG 2.1 formula). */
export function contrastFeedback(ctx: ModuleContext): ContrastFeedback {
  const text = String(ctx.get('colour.text') ?? '') || '#000000';
  const background = String(ctx.get('colour.background') ?? '') || '#ffffff';
  const ratio = contrastRatio(text, background);
  return { ratio, level: contrastLevel(ratio), text, background };
}
