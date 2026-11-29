export interface ParsedShortcut {
  key: string;
  alt: boolean;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
}

/**
 * Parse a shortcut string such as `Alt+A`, `Ctrl+Shift+K` or `Alt+Shift+7`.
 * Returns null for an unusable definition so callers can fall back safely.
 */
export function parseShortcut(input: string): ParsedShortcut | null {
  const parts = input
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  const parsed: ParsedShortcut = { key: '', alt: false, ctrl: false, meta: false, shift: false };
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'alt' || lower === 'option') parsed.alt = true;
    else if (lower === 'ctrl' || lower === 'control') parsed.ctrl = true;
    else if (lower === 'meta' || lower === 'cmd' || lower === 'command') parsed.meta = true;
    else if (lower === 'shift') parsed.shift = true;
    else parsed.key = part.length === 1 ? part.toLowerCase() : part;
  }
  if (!parsed.key) return null;
  return parsed;
}

export function matchesShortcut(event: KeyboardEvent, shortcut: ParsedShortcut): boolean {
  if (event.repeat) return false;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const targetKey = shortcut.key.length === 1 ? shortcut.key.toLowerCase() : shortcut.key;
  return (
    key === targetKey &&
    event.altKey === shortcut.alt &&
    event.ctrlKey === shortcut.ctrl &&
    event.metaKey === shortcut.meta &&
    event.shiftKey === shortcut.shift
  );
}

/** Human-readable label for the panel ("Alt + A"). */
export function shortcutLabel(shortcut: ParsedShortcut): string {
  const parts: string[] = [];
  if (shortcut.ctrl) parts.push('Ctrl');
  if (shortcut.alt) parts.push('Alt');
  if (shortcut.shift) parts.push('Shift');
  if (shortcut.meta) parts.push('Meta');
  parts.push(shortcut.key.toUpperCase());
  return parts.join(' + ');
}
