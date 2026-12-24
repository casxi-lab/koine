// What a process that reads the repositories again and again keeps between two readings (extractor/session.ts).

/**
 * Values by key, of which those the last reading used stay: `turn` ends a reading and drops the others. A value is
 * given as it is held, so it is one nobody changes.
 */
export class Kept<V> {
  private now = new Map<string, V>();
  private before = new Map<string, V>();

  get(key: string): V | undefined {
    const held = this.now.get(key);
    if (held !== undefined) return held;
    const old = this.before.get(key);
    if (old !== undefined) this.now.set(key, old);
    return old;
  }

  set(key: string, value: V): void {
    this.now.set(key, value);
  }

  delete(key: string): void {
    this.now.delete(key);
    this.before.delete(key);
  }

  /** End a reading: what it did not use is dropped. */
  turn(): void {
    this.before = this.now;
    this.now = new Map();
  }

  clear(): void {
    this.before = new Map();
    this.now = new Map();
  }

  /** Another holder of the same values. */
  copy(): Kept<V> {
    const out = new Kept<V>();
    out.before = new Map([...this.before, ...this.now]);
    return out;
  }

  /** The values held, each once. */
  values(): V[] {
    return [...new Map([...this.before, ...this.now]).values()];
  }

  get size(): number {
    let n = this.now.size;
    for (const k of this.before.keys()) if (!this.now.has(k)) n++;
    return n;
  }
}
