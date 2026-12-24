import { mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { cachePath, withHeld, type Held } from '../../extractor/lib/cache.ts';
import { cached, GitRepo, parseLog, parsePr, unquotePath, ZERO_SHA } from '../../extractor/lib/git.ts';
import { Kept } from '../../extractor/lib/kept.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { withSlowClock } from './clock.ts';

describe('parsePr', () => {
  it('reads the standard merge subject and takes the title from the body', () => {
    expect(parsePr('Merge pull request #336 from erthoaers/docs/kalyx-f03-t00-close', 'docs(kalyx): close kalyx/0.2/F03/T00\n'))
      .toEqual({ number: 336, owner: 'erthoaers', branch: 'docs/kalyx-f03-t00-close', title: 'docs(kalyx): close kalyx/0.2/F03/T00' });
    expect(parsePr('Merge pull request #43 from casxi-lab/docs/vm-component', ''))
      .toEqual({ number: 43, owner: 'casxi-lab', branch: 'docs/vm-component' });
  });
  it('reads a (#N) suffix', () => {
    expect(parsePr('docs(system): bound task scope and rewrite plan task tables (#123)'))
      .toEqual({ number: 123, title: 'docs(system): bound task scope and rewrite plan task tables' });
  });
  it('returns undefined for other commits', () => {
    expect(parsePr('docs: merge kernel research and component progress')).toBeUndefined();
    expect(parsePr('Merge branch main')).toBeUndefined();
  });
});

describe('parseLog', () => {
  it('parses commits, bodies and raw changes', () => {
    const a = 'a'.repeat(40), b = 'b'.repeat(40), c = 'c'.repeat(40), d = 'd'.repeat(40);
    const out = [
      `\x1e${a}\x1f${b} ${c}\x1f1794456471\x1f2026-11-11T20:07:51-08:00\x1fHaitian Chen\x1fme@example.org\x1fMerge pull request #9 from o/docs/x\x1ftitle line\n\nmore\x1d`,
      '',
      `:100644 100644 ${b} ${c} M\tplans/a.md`,
      `:000000 100644 ${ZERO_SHA} ${d} A\t"dir/with\\ttab.md"`,
      `:100644 100644 ${b} ${d} R095\told/name.md\tnew/name.md`,
      `\x1e${b}\x1f\x1f1794400000\x1f2026-11-10T00:00:00-08:00\x1fX\x1fx@example.org\x1finitial\x1f\x1d`,
      '',
    ].join('\n');
    const [m, root] = parseLog(out);
    expect(m.parents).toEqual([b, c]);
    expect(m.ct).toBe(1794456471);
    expect(m.body).toBe('title line\n\nmore');
    expect(m.pr).toEqual({ number: 9, owner: 'o', branch: 'docs/x', title: 'title line' });
    expect(m.changes).toEqual([
      { status: 'M', path: 'plans/a.md', blob: c, oldBlob: b, mode: '100644', oldMode: '100644' },
      { status: 'A', path: 'dir/with\ttab.md', blob: d, oldBlob: ZERO_SHA, mode: '100644', oldMode: '000000' },
      { status: 'R', score: 95, path: 'new/name.md', oldPath: 'old/name.md', blob: d, oldBlob: b, mode: '100644', oldMode: '100644' },
    ]);
    expect(root.parents).toEqual([]);
    expect(root.pr).toBeUndefined();
    expect(root.changes).toEqual([]);
  });
  it('unquotes C-style paths with octal UTF-8 bytes', () => {
    expect(unquotePath('"\\346\\226\\207.md"')).toBe('文.md');
    expect(unquotePath('"a\\"b\\\\c"')).toBe('a"b\\c');
    expect(unquotePath('plain/path.md')).toBe('plain/path.md');
  });
});

describe('cached', () => {
  const dir = fileURLToPath(new URL('../../.cache/test-cached/', import.meta.url));
  const before = process.env.ATLAS_CACHE;
  afterAll(async () => {
    if (before === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = before;
    await rm(dir, { recursive: true, force: true });
  });

  it('computes once per (namespace, blob, version)', async () => {
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    process.env.ATLAS_CACHE = dir;
    const sha = 'e'.repeat(40);
    let calls = 0;
    const fn = () => { calls++; return { n: calls, list: ['a', 'b'] }; };
    expect(await cached('test', sha, 1, fn)).toEqual({ n: 1, list: ['a', 'b'] });
    expect(await cached('test', sha, 1, fn)).toEqual({ n: 1, list: ['a', 'b'] });
    expect(calls).toBe(1);
    expect(await cached('test', sha, 2, fn)).toEqual({ n: 2, list: ['a', 'b'] });
    expect(await cached('test', sha, 1, fn)).toEqual({ n: 1, list: ['a', 'b'] });
    expect(calls).toBe(2);
    expect(cachePath('test', sha, 1, dir)).toMatch(/test\/ee\/e{40}-[0-9a-f]{12}\.json$/);
    await expect(cached('test', 'not-a-sha', 1, fn)).rejects.toThrow(/full blob SHA/);
    process.env.ATLAS_CACHE = 'off';
    expect(await cached('test', sha, 1, fn)).toEqual({ n: 3, list: ['a', 'b'] });
  });

  it('is held for a session (withHeld), whatever ATLAS_CACHE says: each use gets a result of its own', async () => {
    process.env.ATLAS_CACHE = 'off';
    const sha = 'f'.repeat(40), held: Held = { files: new Kept() };
    let calls = 0;
    const ask = (version = 1) => withHeld(held, () => cached('test', sha, version, () => ({ n: ++calls, list: ['a'] })));
    (await ask()).list.push('changed by the caller');
    expect([await ask(), await ask(2), calls]).toEqual([{ n: 1, list: ['a'] }, { n: 2, list: ['a'] }, 2]);
    held.files.turn();
    expect(await ask()).toEqual({ n: 1, list: ['a'] });
    held.files.turn();
    held.files.turn();
    expect(await ask()).toEqual({ n: 3, list: ['a'] });
    // A run that was given up stores nothing more.
    held.givenUp = true;
    expect([await ask(4), await ask(4)]).toEqual([{ n: 4, list: ['a'] }, { n: 5, list: ['a'] }]);
  });
});

const BUILD_DIR = repoDir('casxi-build');
const KALYX_DIR = repoDir('kalyx');
// casxi-build db5c805c (#855): what is read of its history and files is fixed, so later merges
// cannot change it. Tests that read it are skipped when the clone does not have it.
const PIN = 'db5c805c9af6a4e30ed04622316d90ed42270e4b';
const pinned = isRepo(BUILD_DIR) && (await new GitRepo(BUILD_DIR, 'casxi-build').resolveRef(PIN)) === PIN;

describe.skipIf(!isRepo(BUILD_DIR))('GitRepo on casxi-build', () => {
  const repo = new GitRepo(BUILD_DIR, 'casxi-build');
  afterAll(() => repo.close());

  it('resolves refs', async () => {
    expect(await repo.resolveRef('origin/main')).toMatch(/^[0-9a-f]{40}$/);
    expect(await repo.resolveRef('c7bdb98')).toBe('c7bdb985e364e31b0faf4fe334e566c271d4307e');
    expect(await repo.resolveRef('refs/heads/no-such-branch-for-atlas')).toBeUndefined();
    expect((await repo.resolveHead())?.ref).toBe('origin/main');
  });

  it.skipIf(!pinned)('reads the first-parent history oldest first, with PRs and changes', async () => {
    // No limit on the time: it depends on the machine's load (lib/clock.ts).
    const log = await withSlowClock(() => repo.firstParentLog(PIN));
    expect(log.length).toBeGreaterThanOrEqual(300);
    for (let i = 1; i < log.length; i++) expect(log[i].ct).toBeGreaterThanOrEqual(log[i - 1].ct);
    expect(log[0].sha.startsWith('0164816')).toBe(true);
    const merges = log.filter(c => c.parents.length === 2);
    expect(merges.filter(c => c.pr).length).toBeGreaterThanOrEqual(300);

    const m336 = log.find(c => c.sha.startsWith('c7bdb98'))!;
    expect(m336.pr).toEqual({ number: 336, owner: 'erthoaers', branch: 'docs/kalyx-f03-t00-close', title: 'docs(kalyx): close kalyx/0.2/F03/T00' });
    expect(m336.t).toBe('2026-11-11T20:07:51-08:00');
    expect(m336.changes.map(c => `${c.status} ${c.path}`)).toEqual([
      'M progress/history/kalyx/2026-11-11-f03-t00-batch1.md',
      'A progress/history/kalyx/2026-11-11-f03-t00-close.md',
      'M progress/history/kalyx/2026-11-11-f03-t01-close.md',
      'M progress/projects/kalyx-0.2.md',
    ]);
    expect(m336.changes[1].blob).toBe('a5e3269ed888af823e06996c61dd8fe18a12ca4b');
    expect(m336.changes[1].oldBlob).toBe(ZERO_SHA);

    const squash = log.find(c => c.sha.startsWith('cb9fc73'))!;
    expect(squash.pr?.number).toBe(123);
    expect(squash.pr?.branch).toBeUndefined();

    const refoundation = log.find(c => c.sha.startsWith('115108a'))!;
    expect(refoundation.changes).toContainEqual(expect.objectContaining({
      status: 'R', oldPath: 'progress/projects/system.md', path: 'progress/archive/system.md',
    }));
  });

  it('limits the log to paths', async () => {
    const log = await repo.firstParentLog('c7bdb98', { paths: ['progress/projects/kyto-0.1.md'] });
    expect(log.length).toBeGreaterThanOrEqual(10);
    for (const c of log) expect(c.changes.map(x => x.path)).toEqual(['progress/projects/kyto-0.1.md']);
    const bare = await repo.firstParentLog('c7bdb98', { changes: false, maxCount: 5 });
    expect(bare.map(c => c.changes.length)).toEqual([0, 0, 0, 0, 0]);
    expect(bare[4].sha).toBe('c7bdb985e364e31b0faf4fe334e566c271d4307e');
  });

  it.skipIf(!pinned)('reads files and blobs through cat-file --batch', async () => {
    const plan = await repo.readFile(PIN, 'plans/kyto-0.1.md');
    expect(plan?.startsWith('# kyto 0.1 阶段里程碑\n')).toBe(true);
    expect(plan).toBe(await repo.run(['show', `${PIN}:plans/kyto-0.1.md`]));
    expect(await repo.readFile(PIN, 'plans/no-such-file.md')).toBeUndefined();
    expect(await repo.readFile('0'.repeat(40), 'plans/kyto-0.1.md')).toBeUndefined();
    expect(await repo.readBlob('a5e3269ed888af823e06996c61dd8fe18a12ca4b')).toContain('kalyx/0.2/F03/T00');
    expect(await repo.readFile(PIN, 'plans')).toBeUndefined();   // a tree, not a blob
    await expect(repo.readFile(PIN, 'a\nb')).rejects.toThrow(/newline/);
  });

  it('handles 500 sequential reads, and parallel reads in order', async () => {
    const log = await repo.firstParentLog('c7bdb98', { changes: false });
    const specs = log.slice(-250).flatMap(c => [`${c.sha}:progress/projects/kyto-0.1.md`, `${c.sha}:README.md`]);
    expect(specs.length).toBe(500);
    const texts: (string | undefined)[] = [];
    await withSlowClock(async () => {
      for (const s of specs) texts.push(await repo.readBlob(s));
    });
    expect(texts.filter(t => t !== undefined).length).toBeGreaterThan(250);
    const parallel = await Promise.all(specs.map(s => repo.readBlob(s)));
    expect(parallel).toEqual(texts);
  });

  it('lists trees by prefix', async () => {
    const plans = await repo.lsTree('c7bdb98', 'plans/');
    expect(plans.map(e => e.path)).toContain('plans/kyto-0.1.md');
    expect(plans.every(e => e.path.startsWith('plans/') && /^[0-9a-f]{40}$/.test(e.blob))).toBe(true);
    const adrs = await repo.lsTree('c7bdb98', 'docs/decisions/00');
    expect(adrs.length).toBeGreaterThan(5);
    expect(adrs.every(e => e.path.startsWith('docs/decisions/00'))).toBe(true);
    const all = await repo.lsTree('c7bdb98');
    expect(all.filter(e => e.path.endsWith('.md')).length).toBe(699);
  });
});

describe.skipIf(!isRepo(KALYX_DIR))('GitRepo tags (kalyx)', () => {
  it('peels annotated tags', async () => {
    const repo = new GitRepo(KALYX_DIR, 'kalyx');
    const tags = await repo.tags();
    expect(tags.find(t => t.name === 'v0.1.0')).toEqual(expect.objectContaining({
      sha: 'f9ca44142399372822d0e9193a47b87bdd9db8ee',
      object: 'f86d5016a62fea318b1aff31af32b2ac805f0e98',
      annotated: true,
      t: '2026-11-07T19:11:44-08:00',
    }));
    repo.close();
  });
});
