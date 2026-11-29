/**
 * Namespaced, removable style sheets injected into the host document.
 * Every sheet is keyed, so a module can only ever remove its own rules and
 * `.destroy()` can remove every trace of the widget's page customisations.
 */
export class StyleManager {
  private readonly doc: Document;
  private readonly nonce: string;
  private readonly sheets = new Map<string, HTMLStyleElement>();
  private readonly vars = new Map<string, string>();

  constructor(doc: Document, nonce = '') {
    this.doc = doc;
    this.nonce = nonce;
  }

  /** Create/replace (`css !== null`) or remove (`css === null`) a sheet. */
  set(key: string, css: string | null): void {
    const existing = this.sheets.get(key);
    if (css === null) {
      if (existing) existing.remove();
      this.sheets.delete(key);
      return;
    }
    if (existing) {
      if (existing.textContent !== css) existing.textContent = css;
      return;
    }
    const style = this.doc.createElement('style');
    style.setAttribute('data-a11y-widget-style', key);
    if (this.nonce) style.setAttribute('nonce', this.nonce);
    style.textContent = css;
    // `head` may not exist yet while the document is still parsing.
    const parent = this.doc.head ?? this.doc.documentElement;
    parent.appendChild(style);
    this.sheets.set(key, style);
  }

  has(key: string): boolean {
    return this.sheets.has(key);
  }

  keys(): string[] {
    return Array.from(this.sheets.keys());
  }

  /** Set a CSS custom property on <html> (inherits into the shadow root). */
  setVar(name: string, value: string | null): void {
    const root = this.doc.documentElement;
    if (!root) return;
    const cssName = name.startsWith('--') ? name : `--${name}`;
    if (value === null) {
      root.style.removeProperty(cssName);
      this.vars.delete(cssName);
    } else {
      root.style.setProperty(cssName, value);
      this.vars.set(cssName, value);
    }
  }

  removeVar(name: string): void {
    this.setVar(name, null);
  }

  clearVars(): void {
    for (const name of Array.from(this.vars.keys())) this.setVar(name, null);
  }

  /** Remove every sheet created by the widget (optionally limited to a prefix). */
  clear(prefix?: string): void {
    for (const [key, el] of Array.from(this.sheets.entries())) {
      if (prefix && !key.startsWith(prefix)) continue;
      el.remove();
      this.sheets.delete(key);
    }
  }
}
