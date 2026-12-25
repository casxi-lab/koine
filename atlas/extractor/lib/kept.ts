// What a process that reads the repositories again and again keeps between two readings (extractor/session.ts), and about
// how much room it takes.

/**
 * Values by key, of which those the last reading used stay: `turn` ends a reading and drops the others. A value is
 * given as it is held, so it is one nobody changes.
 */
export class Kept<V> {
  private now = new Map<string, V>();
  private before = new Map<string, V>();

  /** `most`: how many values it holds of one reading, for a kind that nothing else bounds; those that come after are not held. */
  constructor(private readonly most = Infinity) {}

  get(key: string): V | undefined {
    const held = this.now.get(key);
    if (held !== undefined) return held;
    const old = this.before.get(key);
    if (old !== undefined && this.now.size < this.most) this.now.set(key, old);
    return old;
  }

  set(key: string, value: V): void {
    if (this.now.size < this.most || this.now.has(key)) this.now.set(key, value);
    else this.before.delete(key);   // `get` would give the value it had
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
    const out = new Kept<V>(this.most);
    out.before = new Map([...this.before, ...this.now]);
    return out;
  }

  /** The values held by their keys, each once. */
  entries(): Map<string, V> {
    return new Map([...this.before, ...this.now]);
  }

  /** The values held, each once. */
  values(): V[] {
    return [...this.entries().values()];
  }

  get size(): number {
    let n = this.now.size;
    for (const k of this.before.keys()) if (!this.now.has(k)) n++;
    return n;
  }
}

/** A store of a session: how many values it holds, and about how many bytes. */
export interface Store { count: number; bytes: number }

/**
 * About how many bytes `value` takes, in the heap and outside it: what V8 gives a text, a list, an object and a map, by
 * their lengths. What is in `seen` counts for nothing and what is counted goes there, a long text by what it says.
 */
export function sizeOf(value: unknown, seen: Set<unknown>): number {
  let bytes = 0;
  const todo: unknown[] = [value];
  while (todo.length > 0) {
    const v = todo.pop();
    if (typeof v === 'string') {
      if (v.length > 40) {
        if (seen.has(v)) continue;
        seen.add(v);
      }
      bytes += 16 + v.length * (Buffer.byteLength(v, 'utf8') > v.length ? 2 : 1);
      continue;
    }
    if (typeof v !== 'object' || v === null || seen.has(v)) continue;
    seen.add(v);
    if (ArrayBuffer.isView(v)) bytes += 100 + v.byteLength;
    else if (Array.isArray(v)) {
      bytes += 32 + 8 * v.length;
      for (const x of v) todo.push(x);
    } else if (v instanceof Map || v instanceof Set) {
      bytes += 64 + 40 * v.size;
      for (const [k, x] of v.entries()) todo.push(k, x);
    } else {
      const own: unknown[] = Object.values(v);
      bytes += 24 + 8 * own.length;
      for (const x of own) todo.push(x);
    }
  }
  return bytes;
}
