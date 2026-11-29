import type { ActionSpec, ControlSpec, ModuleContext } from '../core/types';
import { BaseFeature } from './base';
import { accessibleNameOf, isVisible } from '../core/dom';
import { RemediationRunner } from './remediation';

const SKIP_LINK_CLASS = 'a11y-widget-skip-link';

interface JumpTarget {
  el: HTMLElement;
  label: string;
  tag: string;
}

interface StructureGroup {
  id: string;
  labelKey: string;
  items: JumpTarget[];
}

export class NavigationModule extends BaseFeature {
  readonly id = 'navigation';
  readonly group = 'navigation' as const;
  readonly titleKey = 'section.navigation';

  readonly controls: ControlSpec[] = [
    {
      id: 'nav.focusOutline',
      group: 'navigation',
      kind: 'switch',
      labelKey: 'control.focusOutline',
      default: false,
    },
    { id: 'nav.skipLink', group: 'navigation', kind: 'switch', labelKey: 'control.skipLink', default: false },
    {
      id: 'nav.landmarkOutline',
      group: 'navigation',
      kind: 'switch',
      labelKey: 'control.landmarkOutline',
      default: false,
    },
    {
      id: 'nav.autoFix',
      group: 'navigation',
      kind: 'switch',
      labelKey: 'control.autoFix',
      hintKey: 'hint.autoFix',
      default: false,
    },
  ];

  readonly actions: ActionSpec[] = [
    {
      id: 'nav.undoFixes',
      group: 'navigation',
      labelKey: 'control.undoFixes',
      run: (ctx) => {
        this.remediation.undo(ctx);
        ctx.set('nav.autoFix', false);
      },
    },
  ];

  private readonly remediation = new RemediationRunner();

  private skipLink: HTMLAnchorElement | null = null;
  private skipTarget: HTMLElement | null = null;
  private addedTargetId = false;
  private addedTabIndex = false;

  override sync(ctx: ModuleContext): void {
    let css = '';
    if (ctx.isOn('nav.focusOutline')) {
      css +=
        'html[data-a11y-focus-outline] :where(a,button,input,select,textarea,summary,[tabindex]):focus,' +
        'html[data-a11y-focus-outline] :where(a,button,input,select,textarea,summary,[tabindex]):focus-visible{' +
        'outline:4px solid #ffbf47 !important;outline-offset:3px !important;box-shadow:0 0 0 2px #000 !important}\n';
      css += `html[data-a11y-focus-outline] .${SKIP_LINK_CLASS}{position:fixed !important;top:8px !important;left:8px !important}\n`;
    }
    if (ctx.isOn('nav.landmarkOutline')) {
      css +=
        'html[data-a11y-landmarks] :where(main,[role="main"],nav,[role="navigation"],header[role="banner"],' +
        '[role="banner"],aside,[role="complementary"],footer,[role="contentinfo"],form[role="search"],[role="search"]){' +
        'outline:3px dashed #1a56db !important;outline-offset:2px !important}\n';
    }
    if (ctx.isOn('nav.skipLink')) {
      css +=
        `.${SKIP_LINK_CLASS}{position:absolute;left:8px;top:8px;z-index:2147483004;transform:translateY(-200%);` +
        'background:#101010;color:#fff;padding:.7em 1em;border-radius:8px;font:600 16px/1.2 system-ui,sans-serif;' +
        'text-decoration:none;border:2px solid #fff;transition:none}\n' +
        `.${SKIP_LINK_CLASS}:focus,.${SKIP_LINK_CLASS}:focus-visible{transform:translateY(0)}\n`;
    }
    ctx.style('navigation', css || null);

    ctx.attr('focus-outline', ctx.isOn('nav.focusOutline') ? 'true' : null);
    ctx.attr('landmarks', ctx.isOn('nav.landmarkOutline') ? 'true' : null);

    this.toggleSkipLink(ctx, ctx.isOn('nav.skipLink'));
    this.remediation.sync(ctx, ctx.isOn('nav.autoFix'));
  }

  private toggleSkipLink(ctx: ModuleContext, on: boolean): void {
    if (!on) {
      this.skipLink?.remove();
      this.skipLink = null;
      if (this.skipTarget && this.addedTargetId) this.skipTarget.removeAttribute('id');
      if (this.skipTarget && this.addedTabIndex) this.skipTarget.removeAttribute('tabindex');
      this.skipTarget = null;
      this.addedTargetId = false;
      this.addedTabIndex = false;
      return;
    }
    if (this.skipLink) return;
    const body = ctx.doc.body;
    if (!body) return;

    const target =
      ctx.doc.querySelector<HTMLElement>('main, [role="main"], #main, #content, article, h1, h2') ?? body;
    this.skipTarget = target;
    if (!target.id) {
      target.id = 'a11y-widget-main';
      this.addedTargetId = true;
    }
    if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
      target.setAttribute('tabindex', '-1');
      this.addedTabIndex = true;
    }

    const link = ctx.doc.createElement('a');
    link.className = SKIP_LINK_CLASS;
    link.href = `#${target.id}`;
    link.textContent = ctx.t('control.skipLink');
    link.addEventListener('click', (event) => {
      event.preventDefault();
      target.scrollIntoView({ block: 'start', behavior: 'auto' });
      target.focus({ preventScroll: true });
    });
    body.insertBefore(link, body.firstChild);
    this.skipLink = link;
    ctx.onDestroy(() => this.toggleSkipLink(ctx, false));
  }

  destroy(ctx: ModuleContext): void {
    this.remediation.undo(ctx);
    this.toggleSkipLink(ctx, false);
  }

  // -------------------------------------------------- structure navigator ---

  render(container: HTMLElement, ctx: ModuleContext): void {
    const doc = ctx.doc;
    const wrap = doc.createElement('div');
    wrap.className = 'aw-structure';

    const searchId = `a11y-structure-search-${Math.random().toString(36).slice(2, 8)}`;
    const label = doc.createElement('label');
    label.setAttribute('for', searchId);
    label.className = 'aw-sr-only';
    label.textContent = ctx.t('structure.search');

    const input = doc.createElement('input');
    input.type = 'search';
    input.id = searchId;
    input.className = 'aw-input';
    input.placeholder = ctx.t('structure.search');
    input.autocomplete = 'off';

    const list = doc.createElement('div');
    list.className = 'aw-structure-list';

    const status = doc.createElement('p');
    status.className = 'aw-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    const refresh = doc.createElement('button');
    refresh.type = 'button';
    refresh.className = 'aw-btn aw-btn-quiet';
    refresh.textContent = ctx.t('common.apply');

    const draw = () => {
      const query = input.value.trim().toLowerCase();
      const groups = collectStructure(doc, ctx);
      list.textContent = '';
      let shown = 0;
      for (const group of groups) {
        const items = group.items.filter((item) => !query || item.label.toLowerCase().includes(query));
        if (items.length === 0) continue;
        const section = doc.createElement('div');
        section.className = 'aw-structure-group';
        const heading = doc.createElement('h4');
        heading.textContent = `${ctx.t(group.labelKey)} (${items.length})`;
        section.append(heading);
        const ul = doc.createElement('ul');
        ul.className = 'aw-structure-items';
        for (const item of items.slice(0, 150)) {
          const li = doc.createElement('li');
          const button = doc.createElement('button');
          button.type = 'button';
          button.className = 'aw-structure-item';
          const tag = doc.createElement('span');
          tag.className = 'aw-tag';
          tag.textContent = item.tag;
          const text = doc.createElement('span');
          text.textContent = item.label;
          button.append(tag, text);
          button.title = ctx.t('structure.jump');
          button.addEventListener('click', () => jumpTo(ctx, item.el));
          li.append(button);
          ul.append(li);
          shown += 1;
        }
        section.append(ul);
        list.append(section);
      }
      if (shown === 0) {
        const empty = doc.createElement('p');
        empty.className = 'aw-status';
        empty.textContent = ctx.t('structure.noResults');
        list.append(empty);
      }
      status.textContent = `${shown} ${ctx.t('structure.count')}`;
    };

    input.addEventListener('input', draw);
    refresh.addEventListener('click', draw);
    wrap.append(label, input, status, list, refresh);
    container.append(wrap);
    draw();
  }
}

function jumpTo(ctx: ModuleContext, el: HTMLElement): void {
  if (!isVisible(el)) {
    ctx.announce(ctx.t('structure.noResults'));
    return;
  }
  el.scrollIntoView({ block: 'center', behavior: 'auto' });
  const hadTabIndex = el.hasAttribute('tabindex');
  if (!hadTabIndex) el.setAttribute('tabindex', '-1');
  try {
    el.focus({ preventScroll: true });
  } catch {
    /* ignore */
  }
  const previousOutline = el.style.outline;
  el.style.outline = '4px solid #ffbf47';
  el.style.outlineOffset = '2px';
  setTimeout(() => {
    el.style.outline = previousOutline;
    el.style.outlineOffset = '';
    if (!hadTabIndex) el.removeAttribute('tabindex');
  }, 1600);
}

function collectStructure(doc: Document, ctx: ModuleContext): StructureGroup[] {
  const headings: JumpTarget[] = Array.from(
    doc.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6,[role="heading"]'),
  )
    .filter(isVisible)
    .map((el) => ({
      el,
      tag: (el.getAttribute('aria-level') ? `h${el.getAttribute('aria-level')}` : el.tagName.toLowerCase()),
      label: el.textContent?.replace(/\s+/g, ' ').trim() || ctx.t('common.none'),
    }));

  const landmarkSelector =
    'main,[role="main"],nav,[role="navigation"],header[role="banner"],[role="banner"],aside,' +
    '[role="complementary"],footer,[role="contentinfo"],form[role="search"],[role="search"]';
  const landmarks: JumpTarget[] = Array.from(doc.querySelectorAll<HTMLElement>(landmarkSelector))
    .filter(isVisible)
    .map((el) => ({
      el,
      tag: el.getAttribute('role') ?? el.tagName.toLowerCase(),
      label:
        el.getAttribute('aria-label')?.trim() ||
        el.getAttribute('aria-labelledby')?.trim() ||
        el.tagName.toLowerCase(),
    }));

  const links: JumpTarget[] = Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href]'))
    .filter(isVisible)
    .map((el) => ({
      el,
      tag: 'a',
      label: accessibleNameOf(el) || el.getAttribute('href') || ctx.t('common.none'),
    }));

  const fields: JumpTarget[] = Array.from(
    doc.querySelectorAll<HTMLElement>('input:not([type="hidden"]),select,textarea,[contenteditable="true"]'),
  )
    .filter(isVisible)
    .map((el) => ({
      el,
      tag: el.tagName.toLowerCase(),
      label: accessibleNameOf(el) || el.getAttribute('name') || el.getAttribute('placeholder') || ctx.t('common.none'),
    }));

  const images: JumpTarget[] = Array.from(doc.querySelectorAll<HTMLImageElement>('img'))
    .filter(isVisible)
    .map((el) => ({
      el,
      tag: 'img',
      label:
        el.getAttribute('alt')?.trim() ||
        (el.src.split('/').pop() ?? '').split('?')[0] ||
        ctx.t('common.none'),
    }));

  return [
    { id: 'headings', labelKey: 'structure.headings', items: headings },
    { id: 'landmarks', labelKey: 'structure.landmarks', items: landmarks },
    { id: 'links', labelKey: 'structure.links', items: links },
    { id: 'fields', labelKey: 'structure.fields', items: fields },
    { id: 'images', labelKey: 'structure.images', items: images },
  ];
}
