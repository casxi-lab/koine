// What a session (extractor/session.ts) remembers of the files it has read: a run reads again only what has changed.
//
// A reader is remembered only when all it reads is in sight of the memory:
// - its input (a path, a text), the key;
// - the run's tables, and what the module-level state they set gives (the table spec, the metadata rules, the document
//   rules, the keys of shared/ids.ts, the effectivity table): the fingerprint main.ts gives `open`. When it changes,
//   everything is forgotten. The code cannot change: the memory is one process's;
// - the commit read, which `LeafRun.ctx` gives it: it reads with HEAD in its place, and the result is given with the
//   commit of the run (`give`);
// - what else it asks of the repository, through the `Facts` it is given and nothing else: each question is kept with its
//   answer and asked again before the result is used. One answer that differs, and the file is read again.
// The calls of the old reading it counts (old-reading/permit.ts) are kept with the result and counted again with it.
//
// Three ways in, all of which just read when there is no memory (`npm run sync`):
// - `readLeaf`: a reader (`Leaf`) whose result later code may change: it is kept as v8 writes it, outside the heap, and
//   each run gets its own copy;
// - `remember` and `ofBlob`: a value that depends on its key alone and that nobody changes, kept as it is;
// - `parsePage`: the parsed document of a page several readers read, whose tree is not kept (`TREES`).
// Beside them the memory holds what two parts of a run keep in ways of their own: the replay (lib/replay-state.ts) and the
// shards of the bundle (lib/bundle-files.ts).
// A run also reads again some of what it uses, that compared the longest ago first, and compares (`CHECK_MS`): a result
// that is not what the file gives now is a fault of this module or of a reader, and the session starts over.

import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { deserialize, serialize } from 'node:v8';
import { BundleFiles } from './bundle-files.ts';
import type { ParseCtx } from './context.ts';
import type { DocumentRules } from './documents.ts';
import { Kept, sizeOf, type Store } from './kept.ts';
import type { MetadataRules } from './metadata.ts';
import type { KeptReplay } from './replay-state.ts';
import type { OldReading, OldReadingCount } from '../old-reading/index.ts';
import { parseMd, type MdDoc } from '../../parse/md.ts';

/** The questions a reader may ask of the repository, by name: plain arguments, a plain answer. */
export type Facts = Readonly<Record<string, (...args: string[]) => string | number | boolean | undefined>>;

/** The run's tables a reader may read; the memory's fingerprint covers them. */
export interface LeafTables {
  old: OldReading;
  rules?: MetadataRules;
  documents?: DocumentRules;
}

/** What a reader is given beside its input and its facts. */
export interface LeafRun extends LeafTables {
  /** The commit read, and the SourceRefs into it. */
  ctx: ParseCtx;
}

/** A reader that can be remembered: `read` sees the outside only through its three arguments (and the fingerprint). */
export interface Leaf<I extends object, F extends Facts, T> {
  /** The name the report counts it by; one per reader. */
  name: string;
  read(input: I, facts: F, run: LeafRun): T;
}

/** What a run did with the readers of one name. */
export interface LeafCount {
  /** Results given again. */
  reused: number;
  /** Files read, whether new, changed or with another answer. */
  read: number;
  /** Of those read, the ones whose result cannot be kept (`make`). */
  unkept: number;
  /** Milliseconds spent on them, what they read of one another included. */
  ms: number;
}

/** The run a memory is opened for (`LeafMemory.open`). */
export interface OpenRun extends LeafTables {
  /** A digest of all a reader may read that is not its input, its facts or `LeafRun.ctx`. */
  fingerprint: string;
  /** The counter of `old`, into which the calls kept with a result are counted again. */
  counter: OldReadingCount[];
  /** The run's old reading with a counter of its own. */
  oldWith(counter: OldReadingCount[]): OldReading;
}

type Asked = [name: string, args: string[], answer: string | number | boolean | undefined];

/** The result of a reader as it is kept. */
export interface KeptLeaf {
  /** The result as v8 writes it, the commit in it being `head`. */
  stored: Buffer;
  /** The offsets of the commit in `stored`. */
  heads: number[];
  head: string;
  asked: Asked[];
  counts: OldReadingCount[];
  /** The number of the run that read it, or compared it with a new reading, last. */
  checked: number;
}

interface KeptValue { value: unknown; checked: number }

/**
 * The commit a remembered reader reads at, in place of the real one: 40 hexadecimal digits no repository has as an
 * object and no text writes. Its first seven stand for it when it is looked for (a commit's short form).
 */
const HEAD = '7a1f0c9e5b3d8264e0c7915ad3f6b28c4e90a17d';
const [HEAD_BYTES, SHORT_BYTES, SHORT_WIDE] = [Buffer.from(HEAD, 'latin1'), Buffer.from(HEAD.slice(0, 7), 'latin1'), Buffer.from(HEAD.slice(0, 7), 'utf16le')];

/** How many parsed pages have their tree at a time: a reader is done with a page before it reads many others. */
const TREES = 32;

/** The time a run may spend on comparing what it remembers with a new reading. */
export const CHECK_MS = 300;

/** The offsets of `bytes` in `buffer`. */
function offsets(buffer: Buffer, bytes: Buffer): number[] {
  const out: number[] = [];
  for (let i = buffer.indexOf(bytes); i !== -1; i = buffer.indexOf(bytes, i + 1)) out.push(i);
  return out;
}

/** A text that is the same for two values only when they are written the same: the order of keys counts, as do an undefined key, a Map and a Set. */
function written(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) => (v === undefined ? '\0undefined' : v instanceof Map ? ['\0map', ...v] : v instanceof Set ? ['\0set', ...v]
    : ArrayBuffer.isView(v) ? ['\0bytes', ...(v as Uint8Array)] : v));
}

/** A digest of plain data, for `OpenRun.fingerprint`. */
export function digestOf(value: unknown): string {
  return createHash('sha256').update(written(value)).digest('hex');
}

/** Count the calls of `from` again in `into`. */
export function countAgain(into: OldReadingCount[], from: readonly OldReadingCount[]): void {
  for (const c of from) {
    const had = into.find(x => x.name === c.name && x.reason === c.reason && x.project === c.project);
    if (!had) into.push({ ...c, files: new Map(c.files) });
    else for (const [file, n] of c.files) had.files.set(file, (had.files.get(file) ?? 0) + n);
  }
}

export class LeafMemory {
  private leaves = new Kept<KeptLeaf>();
  private plain = new Kept<KeptValue>();
  private pages = new Kept<MdDoc>();
  /** The pages given last, which have their trees. */
  private trees = new Set<MdDoc>();
  /** The digests of the long texts in keys: a text read again is the same string. */
  private digests = new Kept<string>();
  /** The shards of the last bundle (extractor/write.ts). */
  files = new BundleFiles();
  /** The replay of the history as the last run left it (lib/replay-state.ts). */
  replay?: KeptReplay;
  private fingerprint?: string;
  /** The number of the run. */
  private run = 0;
  /** The run, once its tables are read. */
  opened?: OpenRun;
  /** What this run is to compare with a new reading, and the milliseconds it has left for it. */
  private due = new Set<KeptLeaf | KeptValue>();
  private left = 0;
  /** How many results the next run is to compare: what the last had the time for, or more when it had time left. */
  private take = 64;
  private counts: Record<string, LeafCount> = {};
  private compared = 0;
  /** Whether the run found the fingerprint changed, and so forgot everything. */
  forgot = false;
  /** The first result of the run that was not what its file gives now. */
  wrong?: string;

  /** Begin a run, which may spend `checkMs` on comparisons. */
  start(checkMs: number): void {
    this.run++;
    this.opened = undefined;
    this.forgot = false;
    this.wrong = undefined;
    this.counts = {};
    this.compared = 0;
    this.left = checkMs;
    const oldest = [...this.leaves.values(), ...this.plain.values()].sort((a, b) => a.checked - b.checked);
    this.due = new Set(checkMs === Infinity ? oldest : oldest.slice(0, this.take));
  }

  /** The run's tables are read: forget everything when they are not those of the last run. From here on results are kept. */
  open(run: OpenRun): void {
    if (this.fingerprint !== undefined && this.fingerprint !== run.fingerprint) {
      this.forgot = true;
      this.leaves.clear();
      this.plain.clear();
      this.replay = undefined;
      this.due.clear();
    }
    this.fingerprint = run.fingerprint;
    this.opened = run;
  }

  /** End a run that went well: what it did not use is dropped. */
  end(): void {
    this.take = this.left > 0 ? 2 * this.take : Math.max(1, this.compared);
    this.opened = undefined;
    this.due.clear();
    for (const d of this.trees) d.dropTree();
    this.trees.clear();
    for (const k of [this.leaves, this.plain, this.pages, this.digests]) k.turn();
  }

  /** What the run did, by the names of the readers, and how many results it compared. */
  report(): { leaves: Record<string, LeafCount>; compared: number } {
    return { leaves: Object.fromEntries(Object.entries(this.counts).sort(([a], [b]) => (a < b ? -1 : 1))), compared: this.compared };
  }

  /** Count for the report what is read in a way of its own: `name` gave `reused` things again and read `read`. */
  noted(name: string, reused: number, read: number): void {
    this.counts[name] = { reused, read, unkept: 0, ms: 0 };
  }

  /** Another memory of the same results, for a session that goes on from here in another direction. */
  fork(): LeafMemory {
    const out = new LeafMemory();
    out.leaves = this.leaves.copy();
    out.plain = this.plain.copy();
    out.pages = this.pages.copy();
    out.digests = this.digests.copy();
    out.files = this.files.copy();
    out.replay = this.replay;
    out.fingerprint = this.fingerprint;
    out.run = this.run;
    return out;
  }

  /** What is held: the results of the readers, the values by name, the parsed pages, the digests with their texts, the replay, the shards (`sizeOf`'s `seen`). */
  stores(seen: Set<unknown>): Record<string, Store> {
    const out: Record<string, Store> = { results: { count: this.leaves.size, bytes: this.bytes } };
    for (const [key, { value }] of this.plain.entries()) {
      const store = out[key.slice(0, key.indexOf('\0'))] ??= { count: 0, bytes: 0 };
      store.count++;
      store.bytes += key.length + 64 + sizeOf(value, seen);
    }
    out.pages = { count: this.pages.size, bytes: sizeOf(this.pages.values(), seen) };
    out.digests = { count: this.digests.size, bytes: sizeOf(this.digests.entries(), seen) };
    out.replay = { count: this.replay ? 1 : 0, bytes: this.replay?.stored.length ?? 0 };
    out.shards = { count: this.files.size, bytes: sizeOf(this.files, seen) };
    return out;
  }

  /** The values held of the name `name`. */
  valuesOf(name: string): unknown[] {
    return [...this.plain.entries()].flatMap(([key, { value }]) => (key.startsWith(`${name}\0`) ? [value] : []));
  }

  /** The results kept of the readers. */
  results(): KeptLeaf[] {
    return this.leaves.values();
  }

  /** The bytes of the results kept outside the heap. */
  get bytes(): number {
    return this.leaves.values().reduce((n, e) => n + e.stored.length, 0);
  }

  leaf<I extends object, F extends Facts, T>(leaf: Leaf<I, F, T>, input: I, facts: F, run: LeafRun): T {
    const open = this.opened;
    // Tables that are not the run's own (a reading at another commit): not of this fingerprint.
    if (!open || run.old !== open.old || (run.rules !== undefined && run.rules !== open.rules) || (run.documents !== undefined && run.documents !== open.documents)) return leaf.read(input, facts, run);
    const t = performance.now();
    const count = this.counts[leaf.name] ??= { reused: 0, read: 0, unkept: 0, ms: 0 };
    try {
      const key = `${leaf.name}\0${run.ctx.src('').repo}\0${run.rules ? 'r' : ''}${run.documents ? 'd' : ''}\0${this.keyOf(input)}`;
      const held = this.leaves.get(key);
      if (held && held.asked.every(([name, args, answer]) => facts[name](...args) === answer)) {
        this.compare(held, () => `${leaf.name} ${keyShown(input)}`, () => {
          const again = this.make(leaf, input, facts, run, open);
          return again !== undefined && written(this.give(again, run.ctx.buildHead)) === written(this.give(held, run.ctx.buildHead))
            && written(again.asked) === written(held.asked) && written(again.counts) === written(held.counts);
        });
        count.reused++;
        countAgain(open.counter, held.counts);
        return this.give(held, run.ctx.buildHead) as T;
      }
      count.read++;
      const made = this.make(leaf, input, facts, run, open);
      if (!made) {
        count.unkept++;
        return leaf.read(input, facts, run);
      }
      this.leaves.set(key, made);
      countAgain(open.counter, made.counts);
      return this.give(made, run.ctx.buildHead) as T;
    } finally {
      count.ms += performance.now() - t;
    }
  }

  value<V>(name: string, key: string | readonly string[], read: () => V, early: boolean): V {
    if (!this.opened && !early) return read();
    const t = performance.now();
    const count = this.counts[name] ??= { reused: 0, read: 0, unkept: 0, ms: 0 };
    const at = `${name}\0${this.keyOf(key)}`;
    const held = this.plain.get(at);
    try {
      if (held) {
        this.compare(held, () => `${name} ${keyShown(key)}`, () => written(read()) === written(held.value));
        count.reused++;
        return held.value as V;
      }
      count.read++;
      const value = read();
      this.plain.set(at, { value, checked: this.run });
      return value;
    } finally {
      count.ms += performance.now() - t;
    }
  }

  /** Whether `value` gives what it holds for `key` without reading. */
  holds(name: string, key: string): boolean {
    const held = this.opened && this.plain.get(`${name}\0${this.keyOf(key)}`);
    return held !== undefined && !(this.left > 0 && this.due.has(held));
  }

  /** What `key` stands for cannot be read. It could when the value held for it was: `wrong`, as a value that is not the same. */
  lost(name: string, key: string): void {
    if (this.opened && this.plain.get(`${name}\0${this.keyOf(key)}`)) this.wrong ??= `${name} ${keyShown(key)} cannot be read any more`;
  }

  page(text: string): MdDoc {
    const had = this.pages.get(text);
    if (had) {
      this.lent(had);
      return had;
    }
    const doc = parseMd(text);
    // The document is every reader's: one that changed it would change what the others read, so it fails at once.
    for (const t of doc.tables()) {
      for (const r of [...t.rows, t]) Object.freeze(r);
      for (const r of t.rows) for (const x of [r.cells, r.plain, r.links]) Object.freeze(x);
      for (const x of [t.rows, t.headers, t.headersRaw]) Object.freeze(x);
    }
    for (const x of [...doc.headings, doc.headings, doc.lines, doc.tables(), doc.sections(), doc.allSections(), doc.root.children]) Object.freeze(x);
    this.pages.set(text, doc);
    this.lent(doc);
    return doc;
  }

  /** `doc` is given to a reader: it is the last to lose its tree. */
  private lent(doc: MdDoc): void {
    this.trees.delete(doc);
    this.trees.add(doc);
    for (const oldest of this.trees) {
      if (this.trees.size <= TREES) return;
      this.trees.delete(oldest);
      oldest.dropTree();
    }
  }

  /** The key of an input: its values as JSON, a long text by its digest. */
  private keyOf(input: unknown): string {
    return JSON.stringify(input, (_k, v: unknown) => {
      if (typeof v !== 'string' || v.length <= 200) return v;
      let digest = this.digests.get(v);
      if (digest === undefined) this.digests.set(v, digest = `\0${createHash('sha256').update(v).digest('base64')}`);
      return digest;
    });
  }

  /**
   * Read a file for keeping: with HEAD for the commit, a counter of its own and its questions noted. Undefined when the
   * result cannot be kept: it is no plain data, or it holds the commit in a form `give` does not find (its short form, or
   * inside a text that is not Latin).
   */
  private make<I extends object, F extends Facts, T>(leaf: Leaf<I, F, T>, input: I, facts: F, run: LeafRun, open: OpenRun): KeptLeaf | undefined {
    const [asked, counts, seen]: [Asked[], OldReadingCount[], Set<string>] = [[], [], new Set()];
    const noted = Object.fromEntries(Object.entries(facts).map(([name, ask]) => [name, (...args: string[]) => {
      const answer = ask(...args);
      const question = `${name}\0${args.join('\0')}`;
      if (!seen.has(question)) {
        seen.add(question);
        asked.push([name, args, answer]);
      }
      return answer;
    }])) as unknown as F;
    const { buildHead } = run.ctx;
    const ctx: ParseCtx = {
      buildHead: HEAD,
      src: (...at) => {
        const src = run.ctx.src(...at);
        return src.sha === buildHead ? { ...src, sha: HEAD } : src;
      },
    };
    const value = leaf.read(input, noted, { ...run, ctx, old: open.oldWith(counts) });
    let bytes: Buffer;
    try {
      bytes = serialize(value);
    } catch {
      return undefined;
    }
    const heads = offsets(bytes, HEAD_BYTES);
    if (offsets(bytes, SHORT_BYTES).length !== heads.length || bytes.includes(SHORT_WIDE)) return undefined;
    // v8 gives a buffer larger than what it wrote.
    const stored = Buffer.allocUnsafeSlow(bytes.length);
    bytes.copy(stored);
    return { stored, heads, head: HEAD, asked, counts, checked: this.run };
  }

  /** A copy of a kept result, with `head` for the commit read. */
  private give(kept: KeptLeaf, head: string): unknown {
    if (head.length !== HEAD.length) throw new Error(`the commit ${head} has not the length of a SHA-1`);
    if (kept.head !== head) {
      for (const at of kept.heads) kept.stored.write(head, at, 'latin1');
      kept.head = head;
    }
    return deserialize(kept.stored);
  }

  /** When `held` is due and there is time left, whether it is what the file gives now (`same`). */
  private compare(held: KeptLeaf | KeptValue, what: () => string, same: () => boolean): void {
    if (this.left <= 0 || !this.due.delete(held)) return;
    const t = performance.now();
    if (same()) held.checked = this.run;
    else this.wrong ??= what();
    this.compared++;
    this.left -= performance.now() - t;
  }
}

/** An input as a message names it: its path, else the start of what it is. */
function keyShown(input: unknown): string {
  const path = (input as { path?: unknown }).path;
  return typeof path === 'string' ? path : JSON.stringify(input).slice(0, 80);
}

const current = new AsyncLocalStorage<LeafMemory>();

/** Run `fn` with `memory` as the memory of the readers. */
export function withMemory<T>(memory: LeafMemory, fn: () => T): T {
  return current.run(memory, fn);
}

/** The memory of the current run, if it has one. */
export function leafMemory(): LeafMemory | undefined {
  return current.getStore();
}

/** `leaf.read(input, facts, run)`, or the same from the run's memory. */
export function readLeaf<I extends object, F extends Facts, T>(leaf: Leaf<I, F, T>, input: I, facts: F, run: LeafRun): T {
  const memory = current.getStore();
  return memory ? memory.leaf(leaf, input, facts, run) : leaf.read(input, facts, run);
}

/**
 * `read()`, kept by `name` and `key`, on which alone it depends (and on the fingerprint); nobody may change it. `early`:
 * it does not depend on the fingerprint either, so that it may be asked for before the run's tables are read.
 */
export function remember<V>(name: string, key: string | readonly string[], read: () => V, early = false): V {
  const memory = current.getStore();
  return memory ? memory.value(name, key, read, early) : read();
}

/**
 * What `read` gives for the content of the blob `blob`, which `load` reads when it is not kept (by `name` and the SHA);
 * nobody may change it. Undefined when the blob cannot be read: a fault, when what it gave is kept (`LeafMemory.lost`).
 */
export async function ofBlob<C, V>(name: string, blob: string, load: () => Promise<C | undefined>, read: (content: C) => V): Promise<V | undefined> {
  const memory = current.getStore();
  if (memory?.holds(name, blob)) return memory.value<V>(name, blob, () => { throw new Error(`${name} ${blob} is no longer held`); }, false);
  const content = await load();
  if (content !== undefined) return remember(name, blob, () => read(content));
  memory?.lost(name, blob);
  return undefined;
}

/** The parsed document of a page (parse/md.ts parseMd), the same one for the same text in a run with a memory: nobody may change it. */
export function parsePage(text: string): MdDoc {
  const memory = current.getStore();
  return memory ? memory.page(text) : parseMd(text);
}
