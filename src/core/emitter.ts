/** Minimal, dependency-free, strongly typed event emitter. */
export type Listener<T = unknown> = (detail: T) => void;

export class Emitter<Events extends string> {
  private listeners = new Map<Events, Set<Listener<never>>>();

  on<E extends Events>(event: E, cb: Listener<never>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(cb);
    return () => this.off(event, cb);
  }

  off<E extends Events>(event: E, cb: Listener<never>): void {
    this.listeners.get(event)?.delete(cb);
  }

  emit<E extends Events>(event: E, detail?: unknown): void {
    const set = this.listeners.get(event);
    if (!set) return;
    // Copy so listeners can unsubscribe while emitting.
    for (const cb of Array.from(set)) {
      try {
        (cb as Listener<unknown>)(detail);
      } catch (error) {
        // A broken integrator callback must never break the widget.
        if (typeof console !== 'undefined') console.error('[a11y-widget] listener error', error);
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
