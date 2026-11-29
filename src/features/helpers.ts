import { isVisible, setHtml } from '../core/dom';

export const TEXT_BLOCK_SELECTOR =
  'p, li, h1, h2, h3, h4, h5, h6, blockquote, figcaption, td, th, dd, dt, caption, summary';

export const CLUTTER_SELECTOR = [
  'nav',
  'aside',
  'footer',
  'header[role="banner"]',
  '[role="complementary"]',
  '[role="contentinfo"]',
  '[role="navigation"]',
  '.ad',
  '.ads',
  '[class*="advert"]',
  '[id*="advert"]',
  '[class*="sponsor"]',
  '[class*="cookie-banner"]',
  '[class*="consent"]',
  '[class*="newsletter"]',
  '[class*="popup"]',
  '[class*="modal"]',
  '[class*="chat-widget"]',
  '[class*="intercom"]',
  '[id*="intercom"]',
  '[class*="drift"]',
  '[class*="crisp"]',
  '[aria-label*="chat" i]',
  'iframe[src*="chat"]',
].join(', ');

/** Elements that carry readable prose, in document order. */
export function textBlocks(doc: Document): HTMLElement[] {
  return Array.from(doc.querySelectorAll<HTMLElement>(TEXT_BLOCK_SELECTOR)).filter(
    (el) => isVisible(el) && (el.textContent?.trim().length ?? 0) > 0,
  );
}

export function pageText(doc: Document): string {
  return textBlocks(doc)
    .map((el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    .filter(Boolean)
    .join('\n\n');
}

/** Score a candidate container by the amount of prose inside it. */
function scoreCandidate(el: Element): number {
  const paragraphs = el.querySelectorAll('p, li, h1, h2, h3, blockquote');
  let score = 0;
  paragraphs.forEach((p) => {
    const length = p.textContent?.trim().length ?? 0;
    if (length > 40) score += length;
  });
  // Penalise link-heavy containers (navigation).
  const links = el.querySelectorAll('a').length;
  return score - links * 25;
}

/**
 * Best-effort main-content extraction: explicit landmarks first, then the
 * densest prose container. This is a heuristic, not Readability.
 */
export function contentRoot(doc: Document): HTMLElement | null {
  const explicit = doc.querySelector<HTMLElement>(
    'main, [role="main"], article, .post-content, .entry-content, #content, #main',
  );
  if (explicit && (explicit.textContent?.trim().length ?? 0) > 200) return explicit;

  const candidates = Array.from(doc.querySelectorAll<HTMLElement>('div, section, article, main'));
  let best: HTMLElement | null = explicit;
  let bestScore = explicit ? scoreCandidate(explicit) : -Infinity;
  for (const candidate of candidates) {
    if (candidate.closest(CLUTTER_SELECTOR)) continue;
    const score = scoreCandidate(candidate);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return bestScore > 100 ? best : explicit;
}

/** Hide every sibling on the path from the content root to <body>. */
export function hideSiblingsOf(root: HTMLElement): HTMLElement[] {
  const hidden: HTMLElement[] = [];
  let node: HTMLElement | null = root;
  while (node && node !== node.ownerDocument.body && node.parentElement) {
    const parent: HTMLElement = node.parentElement;
    for (const sibling of Array.from(parent.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      if (sibling.tagName === 'SCRIPT' || sibling.tagName === 'STYLE' || sibling.tagName === 'LINK') continue;
      if (hidden.includes(sibling)) continue;
      hidden.push(sibling);
      sibling.setAttribute('data-a11y-reading-hidden', '');
    }
    node = parent;
  }
  return hidden;
}

export function isEditable(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return (el as HTMLElement).isContentEditable === true;
}

export function makeOverlay(doc: Document, css: string, html?: string): HTMLElement {
  const el = doc.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = css;
  if (html) setHtml(el, html);
  return el;
}

/** Cross-origin safety: never let a page's own errors break a module. */
export function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}
