/**
 * Extra content shown beside a hovered or focused element.
 *
 * WCAG 2.2 success criterion 1.4.13 (Content on Hover or Focus):
 * - Dismissible: Escape hides it and leaves the pointer and keyboard focus
 *   where they are. It stays hidden until the pointer and focus leave that
 *   trigger and a later hover or focus asks for it again.
 * - Hoverable: the pointer can move onto the preview. A short grace period
 *   covers the gap between the trigger and the preview, and the text can be
 *   selected.
 * - Persistent: it stays up until the pointer and focus leave, the user
 *   dismisses it, or the caller hides it (for example on scroll).
 */

const HIDE_GRACE_MS = 250;

export interface HoverPreview {
  readonly el: HTMLElement;
  /** Show `text` for `trigger`. No-op while Escape has dismissed this trigger. */
  reveal(trigger: Element, text: string, place: (el: HTMLElement) => void): void;
  /**
   * The pointer or keyboard focus left `source`. `next` is the event's
   * relatedTarget. Moving onto the preview, or staying inside the trigger,
   * keeps the preview open. `kind` is `focus` when keyboard focus left.
   */
  leave(source: EventTarget | null, next: EventTarget | null, kind?: 'pointer' | 'focus'): void;
  /** Hide immediately and allow the next hover or focus to show it again. */
  hide(): void;
  destroy(): void;
}

export function createHoverPreview(doc: Document, style: string): HoverPreview {
  const el = doc.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = style;
  // The preview must accept the pointer, or the user cannot move onto it
  // or select its text (1.4.13 Hoverable).
  el.style.pointerEvents = 'auto';
  el.style.userSelect = 'text';

  let trigger: Element | null = null;
  let dismissed = false;
  let overPreview = false;
  // Escape hides the preview without a pointer movement. The browser then
  // reports mouseout/mouseover for whatever was underneath. Those are not a
  // new hover. A later mousemove means the user actually moved.
  let movedSinceDismiss = false;
  let hideTimer: number | null = null;

  const view = doc.defaultView;

  const cancelHide = () => {
    if (hideTimer !== null) {
      view?.clearTimeout(hideTimer);
      hideTimer = null;
    }
  };

  const hideNow = () => {
    el.style.display = 'none';
    el.textContent = '';
  };

  const api: HoverPreview = {
    el,
    reveal(nextTrigger, text, place) {
      if (!text) return;
      if (dismissed) {
        cancelHide();
        if (!movedSinceDismiss || nextTrigger === trigger) return;
        dismissed = false;
        movedSinceDismiss = false;
      }
      cancelHide();
      trigger = nextTrigger;
      el.textContent = text;
      el.style.display = 'block';
      place(el);
    },
    leave(source, next, kind = 'pointer') {
      if (!trigger || !(source instanceof Node)) return;
      if (el.contains(source)) return;
      const fromTrigger = source === trigger || trigger.contains(source) || source.contains(trigger);
      if (!fromTrigger) return;
      const ontoPreview = next instanceof Node && (next === el || el.contains(next));
      const stillOnTrigger = next instanceof Node && (next === trigger || trigger.contains(next));
      if (ontoPreview) {
        overPreview = true;
        cancelHide();
        return;
      }
      if (stillOnTrigger) {
        cancelHide();
        return;
      }
      if (dismissed && kind === 'pointer' && !movedSinceDismiss) return;
      // The pointer or focus left this trigger, so a later hover may show it again.
      dismissed = false;
      movedSinceDismiss = false;
      if (el.style.display === 'none') {
        trigger = null;
        return;
      }
      if (overPreview) return;
      cancelHide();
      hideTimer = view?.setTimeout(() => {
        hideTimer = null;
        if (overPreview) return;
        hideNow();
        trigger = null;
      }, HIDE_GRACE_MS) ?? null;
    },
    hide() {
      cancelHide();
      hideNow();
      dismissed = false;
      overPreview = false;
      trigger = null;
    },
    destroy() {
      cancelHide();
      doc.removeEventListener('keydown', onKey);
    doc.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseover', onPreviewOver);
      el.removeEventListener('mouseout', onPreviewOut);
      el.remove();
    },
  };

  const onKey = (event: Event) => {
    const key = (event as KeyboardEvent).key;
    if (key !== 'Escape' && key !== 'Esc') return;
    if (el.style.display === 'none' || !el.textContent) return;
    cancelHide();
    hideNow();
    // Keep `trigger` so a pointer that is still resting on it, and the
    // element uncovered when this preview disappears, do not open it again.
    dismissed = true;
    movedSinceDismiss = false;
    overPreview = false;
  };

  const onPreviewOver = () => {
    overPreview = true;
    cancelHide();
  };

  const onPreviewOut = (event: Event) => {
    const next = (event as MouseEvent).relatedTarget;
    if (next instanceof Node && el.contains(next)) return;
    overPreview = false;
    if (dismissed && !movedSinceDismiss) return;
    if (next instanceof Node && trigger && (next === trigger || trigger.contains(next))) return;
    api.hide();
  };

  const onMove = () => {
    if (dismissed) movedSinceDismiss = true;
  };

  el.addEventListener('mouseover', onPreviewOver);
  el.addEventListener('mouseout', onPreviewOut);
  doc.addEventListener('keydown', onKey);
  doc.addEventListener('mousemove', onMove);

  return api;
}
