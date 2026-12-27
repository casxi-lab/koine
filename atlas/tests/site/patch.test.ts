// The page's half of a patch (src/data/patch.ts): from the old file parsed it makes what the new file says, byte for byte once
// it is written, for the patches the server makes (deploy/atlas_server/patch.py, which has a test of its own). Cases 26 and 27 of
// koine/0.4/A00/T03; the patches of real merges are applied by ci/incremental.ts.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface Content { value: unknown; sha256: string | undefined }
// A variable, as in bundle-session.test.ts.
const PATCH = '../../src/data/patch.ts';
const { applyPatch } = (await import(PATCH)) as { applyPatch: (bytes: Uint8Array, file: string, held: Content) => Generator<undefined, Content> };

const DEPLOY = fileURLToPath(new URL('../../deploy', import.meta.url));
const FILE = 'core.json';
const [A, B, C] = ['a', 'b', 'c'].map(c => c.repeat(40));
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/** The patches of pairs of files, null where the server sends the whole; members of more than 200 bytes count as large. */
function make(files: readonly [old: string, now: string][], pairs: [string, string][] = [[A, B]]): (Buffer | null)[] {
  const out = execFileSync('python3', ['-I', '-c', `
import base64, json, sys
sys.path.insert(0, sys.argv[1])
from atlas_server import patch
patch.BIG = 200
given = json.load(sys.stdin)
made = [patch.make("${FILE}", old.encode(), new.encode(), given["pairs"]) for old, new in given["files"]]
print(json.dumps([m and base64.b64encode(m).decode() for m in made]))
`, DEPLOY], { input: JSON.stringify({ files, pairs }), encoding: 'utf8', maxBuffer: 2 ** 28 });
  return (JSON.parse(out) as (string | null)[]).map(m => (m === null ? null : Buffer.from(m, 'base64')));
}

function apply(bytes: Uint8Array, held: Content, file = FILE): Content {
  const work = applyPatch(bytes, file, held);
  for (let step = work.next(); ; step = work.next()) if (step.done) return step.value;
}
const read = (text: string): Content => ({ value: JSON.parse(text), sha256: sha256(text) });

/** Random files and changes of them, from a seed (mulberry32). */
class Sample {
  constructor(private a: number) {}
  below(n: number): number {
    this.a = (this.a + 0x6d2b79f5) >>> 0;
    let t = this.a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * n);
  }
  one<T>(of: readonly T[]): T {
    return of[this.below(of.length)];
  }
  list<T>(n: number, make: () => T): T[] {
    return Array.from({ length: n }, make);
  }
  text = () => this.list(this.below(6), () => this.one(['plan', '状态', '"quoted"', 'back\\slash', 'line\nend', '\u2028', '\ud83d\ude00', '', A, C])).join(' ');
  key = () => `${this.one(['', 'é', 'k"', '\\', A])}key-${this.below(1e6)}`;
  value = (deep = 2): unknown => {
    const kind = deep ? this.below(3) : 0;
    if (kind === 1) return this.list(this.below(5), () => this.value(deep - 1));
    if (kind === 2) return this.object(this.below(5), () => this.value(deep - 1));
    return this.one([null, true, -this.below(1e6), this.below(1e6) * 10 ** (this.below(30) - 12), this.text(), this.text()]);
  };
  object = (n: number, make: () => unknown) => Object.fromEntries(this.list(n, () => [this.key(), make()]));
  many = () => (this.below(2) ? this.list(this.one([0, 1, 3, 30]), this.value) : this.object(this.one([0, 1, 3, 30]), this.value));
  file = (): object => (this.below(5) ? this.object(this.below(12), () => (this.below(2) ? this.many() : this.value())) : this.list(this.below(30), this.value));
  /** The same with some elements changed, added, removed and in another order. */
  change(value: object, deep = 1): object {
    const inner = (v: unknown) => (deep && typeof v === 'object' && v !== null && this.below(10) < 7 ? this.change(v, 0) : v);
    const items = Object.entries(value).map(([k, v]): [string, unknown] => [k, inner(v)]);
    for (let n = this.below(4); n > 0; n--) {
      const at = this.below(items.length), what = items.length ? this.below(5) : 0;
      if (what === 0) items.splice(at, 0, [this.key(), this.value()]);
      else if (what === 1) items.splice(at, 1);
      else if (what === 2) items[at] = [items[at][0], this.value()];
      else if (what === 3) items.push(...items.splice(at, 1));
      else items[at] = [items[at][0], this.many()]; // the member is of another kind now
    }
    return Array.isArray(value) ? items.map(([, v]) => v) : Object.fromEntries(items);
  }
}

describe('a patch applied to the parsed file', () => {
  it('case 26: gives the new file byte for byte, and leaves the old value as it was (400 random changes)', () => {
    const pad = Array.from({ length: 400 }, () => 'p'.repeat(90)); // no patch over half of its file is made
    const files = Array.from({ length: 400 }, (_, seed): [string, string] => {
      const r = new Sample(seed), old = r.file();
      const now = JSON.parse(JSON.stringify(r.change(old)).replaceAll(A, B)) as object;
      const [a, b] = [old, now].map(f => JSON.stringify(Array.isArray(f) ? [...f as unknown[], ...pad] : { ...f, pad }));
      return [a, b];
    });
    const patches = make(files);
    let made = 0;
    for (const [seed, bytes] of patches.entries()) {
      if (!bytes) continue;
      made++;
      const [old, now] = files[seed], held = read(old);
      const got = apply(bytes, held);
      expect(JSON.stringify(got.value) === now, `seed ${seed}`).toBe(true);
      expect(got.sha256).toBe(sha256(now));
      expect(JSON.stringify(held.value) === old, `old value of seed ${seed}`).toBe(true);
    }
    expect(made).toBeGreaterThan(300);
  });

  it('case 26: keys like integers, `__proto__` and keys written twice have no patch', () => {
    const plain = `{"a":1,"pad":"${'p'.repeat(3000)}"}`;
    const odd = ['{"0":1,', '{"17":1,', '{"__proto__":1,', '{"a":2,'].map(start => start + plain.slice(1));
    expect(make([...odd.map((o): [string, string] => [o, plain]), ...odd.map((o): [string, string] => [plain, o])])).toEqual(odd.flatMap(() => [null, null]));
    // Where they are not counted, in a small member, they come out as they were, in the elements that are brought too.
    const pad = `"pad":"${'p'.repeat(3000)}"`;
    const old = `{"in":{"0":"${A}","__proto__":"${A}","${A}":0},${pad}}`, now = `{"in":{"0":"${B}","__proto__":"${B}","${B}":0},"b":{"__proto__":1},${pad}}`;
    const [bytes] = make([[old, now]]);
    expect(JSON.stringify(apply(bytes!, read(old)).value)).toBe(now);
  });

  it('keeps the objects of the elements that did not change', () => {
    const pad = 'p'.repeat(300), entities = Array.from({ length: 40 }, (_, n) => ({ id: `e${n}`, ...(n === 3 ? { sha: A } : {}), pad }));
    const old = JSON.stringify({ at: 1, entities }), now = JSON.stringify({ at: 2, entities: entities.map(e => ('sha' in e ? { ...e, sha: B } : e)) });
    const held = read(old), was = (held.value as { entities: object[] }).entities;
    const is = (apply(make([[old, now]])[0]!, held).value as { entities: object[] }).entities;
    expect(is.map((e, n) => e === was[n]).flatMap((same, n) => (same ? [] : [n]))).toEqual([3]);
  });

  it('case 27: is an error when it does not fit, and changes nothing', () => {
    const big = Array.from({ length: 10 }, (_, n) => `element ${n} ${'m'.repeat(90)}`);
    const old = JSON.stringify({ a: 1, big }), now = JSON.stringify({ a: 2, big: [...big.slice(1), 'new', 'newer'] });
    const held = read(old), bytes = make([[old, now]])[0]!;
    expect(JSON.stringify(apply(bytes, held).value)).toBe(now);
    const cut = bytes.indexOf(10), text = bytes.subarray(cut + 1);
    type Level = { count: number; parts: (number | string)[][] };
    interface Head { v: number; old: [number, string]; swap: string[][]; body: Omit<Level, 'parts'> & { parts: [(number | string)[], Level & { key: string; from: number | null }] } }
    const changed = (change: (head: Head) => void, body: Uint8Array = text) => {
      const head = JSON.parse(bytes.subarray(0, cut).toString()) as Head;
      change(head);
      return Buffer.concat([Buffer.from(`${JSON.stringify(head)}\n`), body]);
    };
    const none = () => {};
    const wrong: Record<string, Uint8Array> = {
      'no head': text,
      'an HTML page': Buffer.from('<!doctype html>\n<html></html>'),
      'another format': changed(h => (h.v = 2)),
      'of another old file': changed(h => (h.old[1] = sha256(now))),
      'swaps what is no commit': changed(h => (h.swap = [['.*', B]])),
      'copies past the end': changed(h => (h.body.parts[1].parts[0][2] = 99)),
      'copies from before the start': changed(h => (h.body.parts[1].parts[0][1] = -1)),
      'one element fewer': changed(h => (h.body.parts[1].parts[0][2] = 8)),
      'one member fewer': changed(h => (h.body.count = 3)),
      'a member twice': changed(h => (h.body.parts[1].key = 'a')),
      'from another member': changed(h => (h.body.parts[1].from = 0)),
      'from a member there is not': changed(h => (h.body.parts[1].from = 7)),
      'another number of new elements': changed(h => (h.body.parts[1].parts.at(-1)![2] = 1)),
      'new elements out of order': changed(h => (h.body.parts[1].parts.at(-1)![1] = 0)),
      'less text': changed(none, text.subarray(0, -1)),
      'more text': changed(none, Buffer.concat([text, Buffer.from('1')])),
      'text that is not UTF-8': changed(none, Buffer.concat([text.subarray(0, -2), Buffer.from([0xff, 0x22])])),
    };
    for (const [what, patch] of Object.entries(wrong)) expect(() => apply(patch, held), what).toThrow();
    expect(() => apply(bytes, held, 'timeline.json')).toThrow('not one of this timeline.json');
    expect(JSON.stringify(held.value)).toBe(old);
  });
});
