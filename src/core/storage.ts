import type { ControlValue } from './types';

export interface CustomProfile {
  name: string;
  controls: Record<string, ControlValue>;
}

export interface PersistedState {
  v: 2;
  controls: Record<string, ControlValue>;
  locale?: string;
  customProfiles?: CustomProfile[];
}

export interface StorageBackend {
  readonly kind: 'localStorage' | 'cookie' | 'memory';
  read(): string | null;
  write(value: string): void;
  clear(): void;
}

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function cookieName(key: string): string {
  return key.replace(/[^A-Za-z0-9_-]/g, '_');
}

function memoryBackend(): StorageBackend {
  let value: string | null = null;
  return {
    kind: 'memory',
    read: () => value,
    write: (v) => {
      value = v;
    },
    clear: () => {
      value = null;
    },
  };
}

function tryLocalStorage(win: Window, key: string): StorageBackend | null {
  try {
    const ls = win.localStorage;
    if (!ls) return null;
    const probe = `${key}:probe`;
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return {
      kind: 'localStorage',
      read: () => {
        try {
          return ls.getItem(key);
        } catch {
          return null;
        }
      },
      write: (v) => {
        try {
          ls.setItem(key, v);
        } catch {
          /* quota / private mode: fall through silently */
        }
      },
      clear: () => {
        try {
          ls.removeItem(key);
        } catch {
          /* ignore */
        }
      },
    };
  } catch {
    return null;
  }
}

function tryCookie(win: Window, key: string): StorageBackend | null {
  try {
    const doc = win.document;
    if (!doc || typeof doc.cookie !== 'string') return null;
    const name = cookieName(key);
    // Probe: some browsers accept writes and silently drop them.
    doc.cookie = `${name}_probe=1; path=/; SameSite=Lax`;
    if (!doc.cookie.includes(`${name}_probe=1`)) return null;
    doc.cookie = `${name}_probe=; path=/; max-age=0; SameSite=Lax`;
    return {
      kind: 'cookie',
      read: () => {
        const prefix = `${name}=`;
        for (const part of doc.cookie.split(';')) {
          const trimmed = part.trim();
          if (trimmed.startsWith(prefix)) {
            try {
              return decodeURIComponent(trimmed.slice(prefix.length));
            } catch {
              return null;
            }
          }
        }
        return null;
      },
      write: (v) => {
        try {
          doc.cookie = `${name}=${encodeURIComponent(v)}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
        } catch {
          /* ignore */
        }
      },
      clear: () => {
        try {
          doc.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
        } catch {
          /* ignore */
        }
      },
    };
  } catch {
    return null;
  }
}

/**
 * Preference storage with a graceful degradation chain:
 * localStorage -> cookie -> in-memory. Preference-only; never used for tracking.
 */
export class PreferenceStore {
  readonly backend: StorageBackend;

  constructor(win: Window, key: string) {
    this.backend =
      tryLocalStorage(win, key) ?? tryCookie(win, key) ?? memoryBackend();
  }

  load(): PersistedState | null {
    const raw = this.backend.read();
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return sanitizeState(parsed);
    } catch {
      return null;
    }
  }

  save(state: PersistedState): void {
    try {
      this.backend.write(JSON.stringify(state));
    } catch {
      /* never throw into the host page */
    }
  }

  clear(): void {
    this.backend.clear();
  }
}

/** Accept only known-shaped data; never trust storage blindly. */
export function sanitizeState(input: unknown): PersistedState | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const controls: Record<string, ControlValue> = {};
  if (obj.controls && typeof obj.controls === 'object') {
    for (const [key, value] of Object.entries(obj.controls as Record<string, unknown>)) {
      if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
        if (key.length <= 64) controls[key] = value;
      }
    }
  }
  const out: PersistedState = { v: 2, controls };
  if (typeof obj.locale === 'string' && obj.locale.length <= 16) out.locale = obj.locale;
  if (Array.isArray(obj.customProfiles)) {
    const profiles: CustomProfile[] = [];
    for (const item of obj.customProfiles.slice(0, 20)) {
      if (!item || typeof item !== 'object') continue;
      const p = item as Record<string, unknown>;
      if (typeof p.name !== 'string' || !p.controls || typeof p.controls !== 'object') continue;
      const bundle: Record<string, ControlValue> = {};
      for (const [k, v] of Object.entries(p.controls as Record<string, unknown>)) {
        if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') {
          bundle[k] = v;
        }
      }
      profiles.push({ name: p.name.slice(0, 60), controls: bundle });
    }
    out.customProfiles = profiles;
  }
  return out;
}
