// What a session remembers of the files it has read (extractor/lib/memory.ts), with readers made up for the tests: a
// result is given again, as a copy, with the commit of the run and the calls of the old reading, until its text, an answer
// it was read with or the run's tables change; what cannot be kept is read; and the comparison with a new reading finds a
// reader that asks something past its facts, and a stored result that is not what was read.

import { afterEach, describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { digestOf, LeafMemory, ofBlob, parsePage, readLeaf, remember, withMemory, type Leaf, type LeafRun } from '../../extractor/lib/memory.ts';
import { OldReading, type OldReadingCount } from '../../extractor/old-reading/index.ts';
import { parseMd } from '../../parse/md.ts';
import type { SourceRef } from '../../shared/model.ts';

const [FIRST, SECOND] = ['a'.repeat(40), 'b'.repeat(40)];
const FILE = { path: 'docs/a.md', text: 'see b.md and c.md' };

type Paths = { hasPath(path: string): boolean };
/** The files the reader below has read, and what it reads past its facts. */
let readings: string[] = [], outside = '';
/** The Markdown files a text names that are there; it calls the old reading once. */
const NAMES: Leaf<{ path: string; text: string }, Paths, { src: SourceRef; names: string[]; outside: string }> = {
  name: 'names',
  read({ path, text }, facts, { ctx, old }) {
    readings.push(path);
    old.permit({ kind: 'reference', file: path })?.count('pageRefs');
    return { src: ctx.src(path, 1), names: text.split(' ').filter(w => w.endsWith('.md') && facts.hasPath(w)), outside };
  },
};
const there = (...paths: string[]): Paths => ({ hasPath: p => paths.includes(p) });

afterEach(() => {
  readings = [];
  outside = '';
});

/** One run at the commit `head`: `fn` with `memory`, opened with `fingerprint`; what it gave and what the memory says of it. */
function run<T>(memory: LeafMemory, head: string, fn: (run: LeafRun) => T, { fingerprint = 'tables', checkMs = 0 } = {}) {
  const counter: OldReadingCount[] = [], old = new OldReading([], counter);
  memory.start(checkMs);
  memory.open({ fingerprint, old, counter, oldWith: own => new OldReading([], own) });
  const out = withMemory(memory, () => fn({ ctx: parseCtx(head), old }));
  const { leaves, compared } = memory.report();
  memory.end();
  return {
    out, compared, wrong: memory.wrong, forgot: memory.forgot,
    counts: Object.fromEntries(Object.entries(leaves).map(([name, c]) => [name, [c.reused, c.read, c.unkept]])),
    calls: counter.map(c => [c.name, c.reason, ...c.files]),
  };
}
const names = (facts: Paths, file = FILE) => (r: LeafRun) => readLeaf(NAMES, file, facts, r);

describe('a reader', () => {
  it('gives its result again: a copy, at the commit of the run, with its calls of the old reading', () => {
    const memory = new LeafMemory();
    const one = run(memory, FIRST, names(there('b.md')));
    expect(one.out).toEqual({ src: parseCtx(FIRST).src('docs/a.md', 1), names: ['b.md'], outside: '' });
    expect(one.counts).toEqual({ names: [0, 1, 0] });
    one.out.names.push('changed by the caller');
    const two = run(memory, SECOND, names(there('b.md')));
    expect(two.out).toEqual({ src: parseCtx(SECOND).src('docs/a.md', 1), names: ['b.md'], outside: '' });
    expect(two.counts).toEqual({ names: [1, 0, 0] });
    expect(two.calls).toEqual([['pageRefs', 'before-switch', ['docs/a.md', 1]]]);
    expect(two.calls).toEqual(one.calls);
    expect(readings).toHaveLength(1);
  });

  it('counts the calls of every use in one run', () => {
    const memory = new LeafMemory();
    const twice = (r: LeafRun) => [names(there())(r), names(there())(r)];
    expect(run(memory, FIRST, twice).calls).toEqual([['pageRefs', 'before-switch', ['docs/a.md', 2]]]);
    expect(readings).toHaveLength(1);
  });

  it('reads again when an answer it was read with differs, and only then', () => {
    const memory = new LeafMemory();
    run(memory, FIRST, names(there('b.md')));
    expect(run(memory, FIRST, names(there('b.md', 'other.md'))).counts).toEqual({ names: [1, 0, 0] });
    const gone = run(memory, FIRST, names(there('other.md')));
    expect([gone.counts, gone.out.names]).toEqual([{ names: [0, 1, 0] }, []]);
    const come = run(memory, FIRST, names(there('b.md', 'c.md')));
    expect([come.counts, come.out.names]).toEqual([{ names: [0, 1, 0] }, ['b.md', 'c.md']]);
  });

  it('reads another text or path, and everything when the tables change', () => {
    const memory = new LeafMemory();
    run(memory, FIRST, names(there('b.md')));
    expect(run(memory, FIRST, names(there('b.md'), { ...FILE, text: 'see b.md' })).counts).toEqual({ names: [0, 1, 0] });
    expect(run(memory, FIRST, names(there('b.md'), { path: 'docs/z.md', text: 'see b.md' })).counts).toEqual({ names: [0, 1, 0] });
    // A long text is told by its digest.
    const long = (end: string) => ({ path: 'docs/l.md', text: `${'x '.repeat(200)}${end}` });
    run(memory, FIRST, names(there('b.md'), long('b.md')));
    expect(run(memory, FIRST, names(there('b.md'), long('b.md'))).counts).toEqual({ names: [1, 0, 0] });
    expect(run(memory, FIRST, names(there('b.md'), long('c.md'))).counts).toEqual({ names: [0, 1, 0] });
    const again = run(memory, FIRST, names(there('b.md'), long('c.md')), { fingerprint: 'other tables' });
    expect([again.counts, again.forgot]).toEqual([{ names: [0, 1, 0] }, true]);
  });

  it('is not remembered with tables that are not the run\'s', () => {
    const memory = new LeafMemory();
    const other = (r: LeafRun) => readLeaf(NAMES, FILE, there(), { ...r, old: new OldReading() });
    expect(run(memory, FIRST, other).counts).toEqual({});
    run(memory, FIRST, other);
    expect(readings).toHaveLength(2);
  });

  it('is not remembered when the commit cannot be put into its result, or the result cannot be written', () => {
    const memory = new LeafMemory();
    const of = (name: string, read: (head: string) => unknown): Leaf<object, Record<string, never>, unknown> => ({ name, read: (_input, _facts, { ctx }) => read(ctx.buildHead) });
    const leaves = [of('short', h => `main@${h.slice(0, 7)}`), of('wide', h => `在 ${h}`), of('function', () => () => 1), of('kept', h => `main@${h}`)];
    const all = (r: LeafRun) => leaves.map(l => readLeaf(l, {}, {}, r));
    run(memory, FIRST, all);
    const two = run(memory, SECOND, all);
    expect(two.out).toEqual(['main@bbbbbbb', `在 ${SECOND}`, expect.any(Function), `main@${SECOND}`]);
    expect(two.counts).toEqual({ function: [0, 1, 1], kept: [1, 0, 0], short: [0, 1, 1], wide: [0, 1, 1] });
  });

  it('is forgotten when a run does not use it; a fork goes on apart', () => {
    const memory = new LeafMemory();
    run(memory, FIRST, names(there('b.md')));
    const fork = memory.fork();
    run(memory, FIRST, () => undefined);
    expect(run(memory, FIRST, names(there('b.md'))).counts).toEqual({ names: [0, 1, 0] });
    expect(run(fork, SECOND, names(there('b.md')))).toMatchObject({ counts: { names: [1, 0, 0] }, out: { src: { sha: SECOND } } });
  });
});

describe('the comparison with a new reading', () => {
  it('finds a reader that reads past its facts; without time for it, it does not', () => {
    const memory = new LeafMemory();
    run(memory, FIRST, names(there()));
    expect(run(memory, FIRST, names(there()), { checkMs: Infinity })).toMatchObject({ compared: 1, wrong: undefined });
    outside = 'changed';
    expect(run(memory, FIRST, names(there()))).toMatchObject({ compared: 0, wrong: undefined, out: { outside: '' } });
    expect(run(memory, FIRST, names(there()), { checkMs: Infinity })).toMatchObject({ compared: 1, wrong: 'names docs/a.md' });
  });

  it('finds a stored result that is not what was read', () => {
    const memory = new LeafMemory();
    run(memory, FIRST, names(there('b.md')));
    const [{ stored }] = memory.results();
    stored.write('X', stored.indexOf('b.md'), 'latin1');
    expect(run(memory, FIRST, names(there('b.md')), { checkMs: Infinity }).wrong).toBe('names docs/a.md');
  });

  it('takes the results compared the longest ago first, so that every one has its turn', () => {
    const memory = new LeafMemory();
    const files = Array.from({ length: 6 }, (_, i) => ({ path: `docs/${i}.md`, text: `${i}` }));
    const all = (r: LeafRun) => files.map(f => readLeaf(NAMES, f, there(), r));
    run(memory, FIRST, all);
    // A time so short that one comparison uses it up.
    for (let i = 0; i < 2 * files.length; i++) expect(run(memory, FIRST, all, { checkMs: 1e-9 }).compared).toBe(1);
    const paths = files.map(f => f.path);
    expect(readings).toEqual([...paths, ...paths, ...paths]);
  });
});

describe('a value kept by its key', () => {
  it('is read once, and again when the comparison takes it up', () => {
    const memory = new LeafMemory();
    let reads = 0;
    const value = () => remember('value', ['a', 'b'], () => ({ n: ++reads, of: 'a b' }));
    const one = run(memory, FIRST, value), two = run(memory, SECOND, value);
    expect(two.out).toBe(one.out);
    expect([one.counts, two.counts]).toEqual([{ value: [0, 1, 0] }, { value: [1, 0, 0] }]);
    // The reading that counts itself is none that depends on its key alone.
    expect(run(memory, SECOND, value, { checkMs: Infinity }).wrong).toBe('value ["a","b"]');
    expect(run(memory, SECOND, () => remember('value', ['a b'], () => 1)).counts).toEqual({ value: [0, 1, 0] });
  });

  it('is kept before the run\'s tables are read only when it says that it does not depend on them', () => {
    const memory = new LeafMemory();
    let reads = 0;
    const early = () => withMemory(memory, () => [remember('early', 'k', () => ++reads, true), remember('late', 'k', () => ++reads)]);
    memory.start(0);
    expect(early()).toEqual([1, 2]);
    expect(run(memory, FIRST, early).out).toEqual([1, 3]);
    // Tables that have changed forget it with the rest.
    expect(run(memory, FIRST, early, { fingerprint: 'other tables' }).out).toEqual([4, 5]);
  });

  it('is asked of a blob without loading it again; a blob that is missing is asked again', async () => {
    const memory = new LeafMemory();
    const loaded: string[] = [];
    const blob = (sha: string, text: string | undefined) => () => ofBlob('blob', sha, () => {
      loaded.push(sha);
      return Promise.resolve(text);
    }, t => t.length);
    // `run` ends before the promise does, so each is awaited in the run that asks it.
    const ask = async (sha: string, text: string | undefined, checkMs = 0) => {
      const old = new OldReading();
      memory.start(checkMs);
      memory.open({ fingerprint: 'tables', old, counter: [], oldWith: own => new OldReading([], own) });
      const out = await withMemory(memory, blob(sha, text));
      memory.end();
      return [out, memory.wrong];
    };
    expect([await ask('1', 'four'), await ask('1', 'four'), loaded]).toEqual([[4, undefined], [4, undefined], ['1']]);
    expect(await ask('1', 'four', Infinity)).toEqual([4, undefined]);
    expect(loaded).toEqual(['1', '1']);
    expect([await ask('2', undefined), await ask('2', 'x')]).toEqual([[undefined, undefined], [1, undefined]]);
    // It could be read when what is held was read of it: when it cannot be now, whoever reads it is at fault.
    expect(await ask('2', undefined)).toEqual([1, undefined]);
    expect(await ask('2', undefined, Infinity)).toEqual([undefined, 'blob "2" cannot be read any more']);
  });
});

describe('a parsed page', () => {
  it('is one document for one text in a session, which nobody can change', () => {
    const memory = new LeafMemory();
    const text = '# A\n\n| x | y |\n| --- | --- |\n| 1 | 2 |\n';
    const [a, b] = run(memory, FIRST, () => [parsePage(text), parsePage(text)]).out;
    expect(b).toBe(a);
    expect(run(memory, SECOND, () => parsePage(text)).out).toBe(a);
    expect(a.tables()[0].rows[0].cells).toEqual(['1', '2']);
    expect(() => a.tables()[0].rows[0].cells.push('3')).toThrow(TypeError);
    expect(() => a.headings.pop()).toThrow(TypeError);
  });

  it('is held without its tree after the run, and gives the same when it is asked for more', () => {
    const memory = new LeafMemory();
    const text = '---\nkind: x\n---\n\n# A\n\n见 [b](b.md)。\n\n| x |\n| --- |\n| 1 |\n';
    const fresh = parseMd(text), doc = run(memory, FIRST, () => parsePage(text)).out;
    const held = memory.stores(new Set()).pages.bytes;
    expect(doc.root).toEqual(fresh.root);
    const said = (d: typeof doc) => [d.destinations(), d.frontMatter, d.sections().map(s => s.title), d.tables().map(t => [t.headers, t.rows.map(r => [r.line, r.cells, r.plain])])];
    expect(said(doc)).toEqual(said(fresh));
    expect(memory.stores(new Set()).pages).toEqual({ count: 1, bytes: expect.any(Number) });
    // The tree is the larger part, and the run after drops it again.
    expect(memory.stores(new Set()).pages.bytes).toBeGreaterThan(2 * held);
    run(memory, FIRST, () => parsePage(text));
    expect(memory.stores(new Set()).pages.bytes).toBeLessThan(2 * held);
  });
});

describe('what a memory holds', () => {
  it('is counted by store, what two of them hold in the first', () => {
    const memory = new LeafMemory(), text = '长'.repeat(500);
    run(memory, FIRST, r => [names(there(), { path: 'a.md', text })(r), remember('value', text, () => ({ text })), remember('value', 'k', () => 1)]);
    const stores = memory.stores(new Set());
    expect(Object.fromEntries(Object.entries(stores).map(([name, s]) => [name, s.count]))).toEqual({ results: 1, value: 2, pages: 0, digests: 1, replay: 0, shards: 0 });
    // The text is two bytes a character, held by the value and as the key of its digest.
    expect(stores.value.bytes).toBeGreaterThan(1000);
    expect(stores.digests.bytes).toBeLessThan(1000);
  });
});

describe('without a memory', () => {
  it('everything is just read', async () => {
    const r: LeafRun = { ctx: parseCtx(FIRST), old: new OldReading() };
    names(there())(r);
    names(there())(r);
    expect(readings).toHaveLength(2);
    expect(remember('value', 'k', () => 1)).toBe(1);
    expect(remember('value', 'k', () => 2)).toBe(2);
    expect(await ofBlob('blob', 'k', () => Promise.resolve('x'), t => t.length)).toBe(1);
    expect(parsePage('# A\n')).not.toBe(parsePage('# A\n'));
  });
});

describe('digestOf', () => {
  it('tells apart what is written differently', () => {
    const all = [{ a: 1, b: 2 }, { b: 2, a: 1 }, { a: 1, b: 2, c: undefined }, new Map([['a', 1]]), new Set(['a', 1]), [['a', 1]], ['a', 1]];
    expect(new Set(all.map(digestOf)).size).toBe(all.length);
    expect(digestOf({ a: new Map([['x', [1]]]) })).toBe(digestOf({ a: new Map([['x', [1]]]) }));
  });
});
