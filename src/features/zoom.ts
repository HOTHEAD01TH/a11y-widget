import type { ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';

export class ZoomModule extends BaseFeature {
  readonly id = 'zoom';
  readonly group = 'vision' as const;
  readonly titleKey = 'section.zoom';

  readonly controls: ControlSpec[] = [
    {
      id: 'zoom.level',
      group: 'vision',
      kind: 'range',
      labelKey: 'control.zoom',
      default: 100,
      min: 100,
      max: 200,
      step: 10,
      unit: '%',
    },
    {
      id: 'zoom.singleColumn',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.singleColumn',
      default: false,
    },
    {
      id: 'zoom.textOnly',
      group: 'vision',
      kind: 'switch',
      labelKey: 'control.textOnly',
      default: false,
    },
  ];

  override sync(ctx: ModuleContext): void {
    const level = Number(ctx.get('zoom.level')) || 100;
    let css = '';

    if (level !== 100) {
      if (ctx.capabilities.cssZoom) {
        css += `html[data-a11y-zoom] body{zoom:${(level / 100).toFixed(2)} !important}\n`;
      } else {
        // Honest fallback: without CSS zoom we can only scale the root font.
        css += `html[data-a11y-zoom] body{font-size:${level}% !important}\n`;
      }
      css += 'html[data-a11y-zoom] body{overflow-x:auto !important}\n';
    }

    if (ctx.isOn('zoom.singleColumn')) {
      css +=
        'html[data-a11y-single-column] :where(main,article,section,div,[class*="grid"],[class*="columns"],[class*="row"])' +
        '{max-width:100% !important;float:none !important}\n';
      css +=
        'html[data-a11y-single-column] :where([class*="grid"],[class*="columns"],[style*="grid-template-columns"])' +
        '{display:block !important;grid-template-columns:1fr !important;column-count:1 !important}\n';
      css +=
        'html[data-a11y-single-column] :where([style*="display: flex"],[class*="flex-row"])' +
        '{flex-direction:column !important;flex-wrap:wrap !important}\n';
      css += 'html[data-a11y-single-column] :where(img,video,table,pre){max-width:100% !important}\n';
    }

    if (ctx.isOn('zoom.textOnly')) {
      css +=
        'html[data-a11y-text-only] :where(img,picture,video,iframe,canvas,object,embed,figure) {display:none !important}\n';
      css +=
        'html[data-a11y-text-only] :where(svg):not([data-a11y-cb-defs]){display:none !important}\n';
      css +=
        'html[data-a11y-text-only]{background:#fff !important;color:#000 !important}\n' +
        'html[data-a11y-text-only] body :where(*) {background-image:none !important;box-shadow:none !important;' +
        'color:#000 !important;font-family:Verdana,Tahoma,system-ui,sans-serif !important}\n';
      css +=
        'html[data-a11y-text-only] :where(a,a *){color:#0000ee !important;text-decoration:underline !important}\n';
    }

    ctx.style('zoom', css || null);
    ctx.attr('zoom', level !== 100 ? String(level) : null);
    ctx.attr('single-column', ctx.isOn('zoom.singleColumn') ? 'true' : null);
    ctx.attr('text-only', ctx.isOn('zoom.textOnly') ? 'true' : null);
  }
}
