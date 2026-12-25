// A session (extractor/session.ts; koine/0.4/A00/T02) on an invented koine with an export of the ledger
// (tests/ledger/fixture-read.ts ReadRepo), beside another repository. Whatever changes between two runs, a run gives the
// bundle a new process gives, file by file, and says how it read:
// - incremental, with what changed and what names it read again, over the changes koine sees: a file changed, added,
//   deleted, renamed or moved to the archive, one that others link to, a stage plan, a status page, ADR numbers of the
//   ledger, the export, the table that switches a project, and another repository;
// - full, with the cause: the first run, a table of the spec, a stored result that is not what its file gives, a run that
//   failed, and a main that was rewritten;
// - incremental too when a repository was removed and made again at its path, or was away for a run.
// Every run compares all it gives again with a new reading (checkMs), so a reader that asks something past its facts
// shows here as the cause `cache`.

import { cpSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bundleHashes } from '../../ci/incremental.ts';
import { createContext } from '../../extractor/lib/context.ts';
import { buildBundle, readLedgerAdrs } from '../../extractor/main.ts';
import { reportLines, restLines, Session, UnreadableError, type RunOptions, type RunReport } from '../../extractor/session.ts';
import { writeBundle } from '../../extractor/write.ts';
import { openFinding, ReadRepo, sinceCutover, stagePlan } from '../ledger/fixture-read.ts';
import { commitFiles, git, initRepo } from '../lib/temp-repo.ts';
import { depthTable } from '../stages/fixture.ts';

const LIMIT = { timeout: 300_000 };
const AT = '2026-12-24T00:00:00-08:00';
type Options = Pick<RunOptions, 'revs' | 'voidAdrs' | 'leasedAdrs'>;

const cacheBefore = process.env.ATLAS_CACHE;
beforeAll(() => { process.env.ATLAS_CACHE = 'off'; });
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
});

/** The invented koine `r` and the directory of repositories it is read from, with a session on it. */
class Sample {
  readonly r = new ReadRepo();
  readonly root = join(this.r.dir, 'repos');
  readonly env: NodeJS.ProcessEnv = { ...process.env, CASXI_REPOS: this.root, ATLAS_LEDGER_REF: undefined };
  readonly session = new Session({ checkMs: Infinity });
  private n = 0;

  constructor() {
    mkdirSync(this.root);
    symlinkSync(this.r.work, join(this.root, 'casxi-build'), 'dir');
  }

  /** The directory of the last bundle a session wrote. */
  bundle = '';

  /** A new directory for a bundle. */
  private dir(): string {
    return join(this.r.dir, `bundle-${++this.n}`, 'data');
  }

  /** The bundle a new process gives: `npm run sync`'s reading, without a session. */
  async whole(opts: Options = {}): Promise<Map<string, string>> {
    const { ctx, diagnostics, close } = await createContext({ env: this.env, revs: opts.revs ?? {}, ...(opts.voidAdrs ? { voidAdrs: opts.voidAdrs } : {}), ...(opts.leasedAdrs ? { leasedAdrs: opts.leasedAdrs } : {}) });
    try {
      await readLedgerAdrs(ctx!, { revs: opts.revs ?? {}, voidAdrs: opts.voidAdrs, leasedAdrs: opts.leasedAdrs }, this.env);
      const dir = this.dir();
      await writeBundle(dir, await buildBundle(ctx!, { generatedAt: AT, diagnostics, env: this.env }), { generatedAt: AT, repos: ctx!.infos });
      return await bundleHashes(dir);
    } finally {
      close();
    }
  }

  /** A run of `session`, whose bundle is that of a new process. */
  async run(opts: Options = {}, session = this.session): Promise<RunReport> {
    const result = await session.run({ ...opts, env: this.env, generatedAt: AT });
    this.bundle = this.dir();
    await session.write(this.bundle, result, AT);
    expect(await bundleHashes(this.bundle), reportLines(result.report)[0]).toEqual(await this.whole(opts));
    return result.report;
  }

  remove(): void {
    this.session.close();
    this.r.remove();
  }
}

/** The pull request `n` with `files`, merged into main of the repository `dir`. */
function pullRequest(dir: string, n: number, files: Record<string, string>): void {
  git(dir, 'checkout', '--quiet', '-b', `p${n}`);
  commitFiles(dir, files, `change of #${n}`);
  git(dir, 'checkout', '--quiet', 'main');
  git(dir, 'merge', '--quiet', '--no-ff', '-m', `Merge pull request #${n} from casxi-lab/p${n}`, `p${n}`);
}

/** How a run read, and how many results of a reader (lib/memory.ts) it read anew. */
const how = (r: RunReport) => [r.mode, r.cause];
const read = (r: RunReport, name: string) => r.leaves[name]?.read;

describe('a session that goes on from change to change', () => {
  let s: Sample;
  beforeAll(() => { s = new Sample(); });
  afterAll(() => s.remove());

  const RECORD = 'progress/history/koine/2026-12-05-g00-t03-batch1.md';
  const ADR = (n: string) => `---\nkind: adr\nstatus: accepted\ndate: 2026-12-07\nprojects: [koine]\n---\n\n# ADR-${n}：样例\n\n样例 ADR。\n`;
  const krepi = () => join(s.root, 'krepi');
  /** A pull request of the other repository. */
  const krepiPr = (n: number) => pullRequest(krepi(), n, { [`x${n}.md`]: 'x\n' });
  /** The commit whose files the export is imported from, and the cutover. */
  let imported = '', cutover = '';

  // In order: each starts from the state the one before left. `doc`, `record`: how many documents and records are read
  // again; `others`: how much some of the other readers do.
  const PLAN = 'plans/koine-0.3.md', STATUS = 'progress/projects/koine-0.3.md', TRACKING = 'docs/governance/tracking.md';
  const more = (file: string) => s.r.merge({ [file]: `${s.r.read(file)}\n补一句。\n` });
  const CHANGES: { name: string; change: () => unknown; opts?: Options; doc?: number; record?: number; others?: Record<string, number>; spec?: true }[] = [
    { name: 'nothing', change: () => undefined, doc: 0, record: 0 },
    { name: 'a file added, with a link to one that is not there', change: () => s.r.merge({ 'docs/a.md': '# A\n\n见 [b](b.md) 与 koine/0.3/G00/T03。\n' }), doc: 1, record: 0, others: { 'stage-plan': 0, 'status-page': 0, cites: 1, 'cas-mentions': 1, 'system-lines': 1, 'stage-names': 1, 'shard-bytes': 1, replay: 1 } },
    { name: 'a file that makes that link good', change: () => s.r.merge({ 'docs/b.md': '# B\n' }), doc: 2 },
    { name: 'a file others link to changed', change: () => s.r.merge({ 'docs/b.md': '# B 二\n\n[a](a.md#a)\n' }), doc: 1, record: 0 },
    { name: 'a stage plan changed', change: () => more(PLAN), doc: 1, others: { 'stage-plan': 1, 'status-page': 0 } },
    { name: 'a status page changed', change: () => more(STATUS), doc: 1, others: { 'stage-plan': 0, 'status-page': 1 } },
    { name: 'the page of the effectivity table changed, not the table', change: () => more(TRACKING), doc: 1, others: { 'effectivity-rows': 1, 'status-page': 0 } },
    { name: 'a page linked that is no document', change: () => s.r.merge({ 'atlas/x.md': '# X\n', 'linking.md': '# L\n\n[x](atlas/x.md#x)\n' }), doc: 1, others: { 'other-page': 1 } },
    { name: 'that page changed', change: () => s.r.merge({ 'atlas/x.md': '# Y\n' }), doc: 0, others: { 'other-page': 1, cites: 0 } },
    { name: 'a record changed, naming a file and pull requests', change: () => s.r.merge({ [RECORD]: `${s.r.read(RECORD)}\n另见 PR #3 与 koine#4，\`docs/new.md\`。\n` }), doc: 1, record: 1 },
    { name: 'the file it names added', change: () => s.r.merge({ 'docs/new.md': '# New\n' }) },
    {
      name: 'another repository, and pull requests of it',
      change: () => {
        initRepo(krepi(), 'https://github.com/casxi-lab/krepi.git');
        commitFiles(krepi(), { 'README.md': '# krepi\n' }, 'first');
        krepiPr(1);
      },
    },
    { name: 'the other repository ahead', change: () => { krepiPr(2); krepiPr(40); } },
    { name: 'a record deleted', change: () => { s.r.git('rm', '--quiet', RECORD); s.r.merge({}); } },
    { name: 'a record renamed', change: () => { s.r.git('mv', 'progress/history/koine/2026-12-04-g00-t03-start.md', 'progress/history/koine/2026-12-04-g00-t03-begin.md'); s.r.merge({}); } },
    {
      name: 'a record moved to the archive',
      change: () => {
        mkdirSync(join(s.r.work, 'archive/progress/history/koine'), { recursive: true });
        s.r.git('mv', 'progress/history/koine/2026-12-05-c00-t05-stop.md', 'archive/progress/history/koine/2026-12-05-c00-t05-stop.md');
        s.r.merge({});
      },
    },
    { name: 'ADRs with a number missing between them', change: () => s.r.merge({ 'docs/decisions/0100-a.md': ADR('0100'), 'docs/decisions/0102-b.md': ADR('0102') }) },
    { name: 'that number voided in the ledger', change: () => undefined, opts: { voidAdrs: [101] }, doc: 0, record: 0 },
    { name: 'an export of the ledger, no project switched', change: async () => { imported = s.r.git('rev-parse', 'HEAD').trim(); await s.r.exportAt(imported); }, doc: 0, record: 0 },
    { name: 'the cutover of a project', change: () => { cutover = s.r.cutover('koine'); }, spec: true },
    { name: 'the ledger ahead', change: () => s.r.exportAt(imported, sinceCutover(cutover)), doc: 0, others: { 'ledger-events': 1, 'effectivity-rows': 0, 'status-page': 1, replay: 0 } },
    { name: 'the ledger ahead again, and main', change: async () => { await s.r.exportAt(imported, [...sinceCutover(cutover), openFinding('DD-234', '低', '又一条')]); s.r.merge({ 'docs/new.md': '# New 二\n' }); }, record: 0 },
  ];

  it('reads everything first', LIMIT, async () => {
    const report = await s.run();
    expect(how(report)).toEqual(['full', 'start']);
    expect([read(report, 'doc')! > 20, read(report, 'record')! > 20, report.compared]).toEqual([true, true, 0]);
  });

  for (const c of CHANGES) {
    it(`gives what a new process gives: ${c.name}`, LIMIT, async () => {
      await c.change();
      const report = await s.run(c.opts);
      expect([...how(report), report.why]).toEqual(c.spec ? ['full', 'spec', 'a table every reader goes by has changed'] : ['incremental', undefined, undefined]);
      if (c.doc !== undefined) expect(read(report, 'doc')).toBe(c.doc);
      if (c.record !== undefined) expect(read(report, 'record')).toBe(c.record);
      for (const [name, n] of Object.entries(c.others ?? {})) expect(read(report, name), name).toBe(n);
      if (!c.spec) expect(report.compared).toBeGreaterThan(50);
    });
  }

  it('says how long each part took and what the process holds', async () => {
    const report = await s.run();
    const lines = reportLines(report);
    expect(lines[0]).toMatch(/^incremental in \d+ ms; 0 read, \d+ reused, \d+ compared$/);
    expect(lines[1]).toMatch(/^ {2}memory: \d+ MB \(peak \d+ MB\), heap \d+ MB, outside \d+ MB$/);
    expect(lines[2]).toMatch(/^ {2}git: \d+ names, \d+ commands, 2 repositories$/);
    expect(lines.some(l => /^ {2}doc +0 read, \d+ reused, \d+ ms$/.test(l))).toBe(true);
    expect(report.timings.map(([label]) => label)).toEqual(expect.arrayContaining(['open repositories', 'extract (concurrent)', 'join + search']));
  });

  it('says what it holds between two runs, and reads on from there', LIMIT, async () => {
    const { memory, stores } = await s.session.rest();
    expect(memory.heap).toBeGreaterThan(0);
    for (const name of ['casxi-build texts', 'casxi-build histories', 'parse cache', 'results', 'search', 'pages', 'digests', 'replay', 'shards']) {
      expect(stores[name], name).toEqual({ count: expect.any(Number), bytes: expect.any(Number) });
      expect(stores[name].count, name).toBeGreaterThan(0);
    }
    expect(restLines({ memory, stores })[0]).toMatch(/^ {2}at rest: \d+ MB \(peak \d+ MB\), heap \d+ MB, outside \d+ MB$/);
    expect(how(await s.run())).toEqual(['incremental', undefined]);
  });

  it('writes again only the shards that hold something else', LIMIT, async () => {
    await s.run();
    const shards = (dir: string) => new Map(readdirSync(join(dir, 'docs')).map(f => [f, statSync(join(dir, 'docs', f)).ino]));
    const before = shards(s.bundle);
    s.r.merge({ 'docs/new.md': '# New 三\n' });
    await s.run();
    const after = shards(s.bundle), written = [...after].filter(([f, ino]) => before.get(f) !== ino).map(([f]) => f);
    expect(written.length).toBeGreaterThan(0);
    expect(written.length).toBeLessThan(after.size / 2);
    expect(written.some(f => f.startsWith('docs') || f.startsWith('misc'))).toBe(true);
  });
});

// A child of git that has looked at a repository finds nothing in one made at the same path later: a session that kept
// it would give a bundle without what is new there, and say `incremental`.
describe('a session whose repositories are removed and made again at their paths', () => {
  let s: Sample;
  beforeAll(() => { s = new Sample(); });
  afterAll(() => s.remove());

  const ORIGIN = 'https://github.com/casxi-lab/krepi.git', CONTRACT = 'docs/domains/boot/x/contract.md', TEXT = '# X\n\n## A\n\nText.\n';
  /** krepi, and the mirror of it that is read, a clone. */
  const krepi = () => join(s.r.dir, 'krepi'), mirror = () => join(s.root, 'krepi');
  const clone = () => {
    git(s.r.dir, 'clone', '--quiet', '--no-checkout', krepi(), mirror());
    git(mirror(), 'remote', 'set-url', 'origin', ORIGIN);
  };
  const remove = (dir: string) => rmSync(dir, { recursive: true, force: true });

  it('reads a mirror that was cloned again, one merge ahead', LIMIT, async () => {
    initRepo(krepi(), ORIGIN);
    commitFiles(krepi(), { [CONTRACT]: TEXT }, 'first');
    clone();
    expect(how(await s.run())).toEqual(['full', 'start']);
    remove(mirror());
    pullRequest(krepi(), 1, { [CONTRACT]: `${TEXT}\n## B\n` });
    clone();
    const report = await s.run();
    expect([...how(report), read(report, 'contract')]).toEqual(['incremental', undefined, 1]);
  });

  it('reads one that was away for a run', LIMIT, async () => {
    remove(mirror());
    expect(how(await s.run())).toEqual(['incremental', undefined]);
    pullRequest(krepi(), 2, { [CONTRACT]: `${TEXT}\n## C\n` });
    clone();
    const report = await s.run();
    expect([...how(report), read(report, 'contract')]).toEqual(['incremental', undefined, 1]);
  });

  it('reads koine itself, a copy put in its place', LIMIT, async () => {
    const copy = join(s.r.dir, 'copy');
    cpSync(s.r.work, copy, { recursive: true });
    remove(s.r.work);
    renameSync(copy, s.r.work);
    s.r.merge({ 'docs/again.md': '# Again\n' });
    const report = await s.run();
    expect([...how(report), read(report, 'doc')]).toEqual(['incremental', undefined, 1]);
  });
});

// The two pages the stage checks go by beside the plans and the status pages (0.4's DD-538; extractor/sources/stages.ts):
// one cell changes, and with it what they say of a stage plan that has not changed.
describe('a session when a table the stage checks go by changes', () => {
  let s: Sample;
  beforeAll(() => { s = new Sample(); });
  afterAll(() => s.remove());

  const SPEC = 'docs/governance/metadata.md', WAITS = 'koine/0.3/A05/T02';
  const limit = (n: number) => ({ 'plans/koine.md': `# koine\n\n链深只计未完成任务、含自身。\n${depthTable(n)}` });
  /** The codes of the last bundle that these tables decide. */
  const codes = () => (JSON.parse(readFileSync(join(s.bundle, 'core.json'), 'utf8')) as { diagnostics: { code: string }[] }).diagnostics
    .map(d => d.code).filter(c => /^(?:stage-depth|stage-dep-foreign|plan-dep-foreign)/.test(c));

  it('the depth limit of a delivery plan alone: read again, incremental', LIMIT, async () => {
    s.r.merge({ ...limit(2), 'plans/koine-0.3.md': stagePlan('0.3', { [WAITS]: 'koine/0.3/A05/T01' }) });
    expect(how(await s.run())).toEqual(['full', 'start']);
    expect(codes()).toEqual([]);
    s.r.merge(limit(1));
    const report = await s.run();
    expect([...how(report), read(report, 'stage-plan')]).toEqual(['incremental', undefined, 0]);
    expect(codes()).toEqual(['stage-depth']);
    s.r.merge(limit(2));
    expect(how(await s.run())).toEqual(['incremental', undefined]);
    expect(codes()).toEqual([]);
  });

  it('依赖可跨项目 of a project alone: a table of the spec, so everything is read again', LIMIT, async () => {
    s.r.merge({ 'plans/koine-0.3.md': stagePlan('0.3', { [WAITS]: 'kosmo/0.1/F00/T00' }) });
    expect(how(await s.run())).toEqual(['incremental', undefined]);
    expect(codes()).toEqual(['stage-dep-foreign']);
    const page = s.r.read(SPEC), changed = page.replace(/^(\| `koine` \| koine \| .*\| )否 \|$/m, '$1是 |');
    expect(changed).not.toBe(page);
    s.r.merge({ [SPEC]: changed });
    expect(how(await s.run())).toEqual(['full', 'spec']);
    expect(codes()).toEqual(['plan-dep-foreign']);
  });
});

describe('a session that starts over', () => {
  let s: Sample;
  beforeAll(() => { s = new Sample(); });
  afterAll(() => s.remove());

  it('start: the first run of a process, a restarted one too', LIMIT, async () => {
    expect(how(await s.run())).toEqual(['full', 'start']);
    expect(how(await s.run())).toEqual(['incremental', undefined]);
    const restarted = new Session({ checkMs: Infinity });
    try {
      expect(how(await s.run({}, restarted))).toEqual(['full', 'start']);
    } finally {
      restarted.close();
    }
  });

  it('cache: a stored result is not what its file gives', LIMIT, async () => {
    // A letter of a title as it is kept: the result still reads, and is wrong.
    const spoiled = s.session.results.results().find(k => k.stored.includes('koine'))!;
    spoiled.stored.write('KOINE', spoiled.stored.indexOf('koine'), 'latin1');
    const report = await s.run();
    expect(how(report)).toEqual(['full', 'cache']);
    expect(report.why).toMatch(/^not what the file gives now: /);
    expect(how(await s.run())).toEqual(['incremental', undefined]);
  });

  it('cache: a run that used what is kept failed', LIMIT, async () => {
    for (const k of s.session.results.results()) k.stored.fill(0);
    const report = await s.run();
    expect(how(report)).toEqual(['full', 'cache']);
    expect(report.why).toMatch(/^the run failed: /);
  });

  it('spec: a table of the spec has changed; not when it only stands on other lines', LIMIT, async () => {
    const PAGE = 'docs/governance/metadata.md', page = s.r.read(PAGE);
    s.r.merge({ [PAGE]: page.replace('\n## 表类型\n', '\n一段说明，不改表。\n\n## 表类型\n') });
    expect(how(await s.run())).toEqual(['incremental', undefined]);
    const changed = page.replace('`高`、`中`、`低` 或 `未分级`', '`高`、`中`、`低`、`微` 或 `未分级`');
    expect(changed).not.toBe(page);
    s.r.merge({ [PAGE]: changed });
    const report = await s.run();
    expect(how(report)).toEqual(['full', 'spec']);
    expect(report.leaves.doc.reused).toBe(0);
  });

  it('history: main was rewritten', LIMIT, async () => {
    s.r.merge({ 'docs/x.md': '# x\n' });
    expect(how(await s.run())).toEqual(['incremental', undefined]);
    s.r.git('reset', '--quiet', '--hard', 'HEAD~1');
    s.r.merge({ 'docs/y.md': '# y\n' });
    const report = await s.run();
    expect(how(report)).toEqual(['full', 'history']);
    expect(report.why).toMatch(/^casxi-build: [0-9a-f]{8} is not ahead of [0-9a-f]{8} on its first-parent chain$/);
  });

  it('start again: after a run that gave nothing', LIMIT, async () => {
    const nowhere = { env: { ...s.env, CASXI_REPOS: join(s.r.dir, 'none') }, generatedAt: AT };
    await expect(s.session.run(nowhere)).rejects.toThrow(UnreadableError);
    expect(how(await s.run())).toEqual(['full', 'start']);
    // A review file that does not read is found before anything is: the session goes on.
    await expect(s.session.run({ env: s.env, generatedAt: AT, ledgerReview: join(s.r.dir, 'none.json') })).rejects.toThrow();
    expect(how(await s.run())).toEqual(['incremental', undefined]);
  });

  it('reads once at a time', LIMIT, async () => {
    const one = s.session.run({ env: s.env, generatedAt: AT });
    await expect(s.session.run({ env: s.env, generatedAt: AT })).rejects.toThrow('the session is reading');
    expect(() => s.session.fork()).toThrow('the session is reading');
    expect(how((await one).report)).toEqual(['incremental', undefined]);
  });
});

describe('a fork', () => {
  it('goes on from the state of the session, each on its own way', LIMIT, async () => {
    const s = new Sample();
    const forks: Session[] = [];
    try {
      await s.run();
      const base = s.r.git('rev-parse', 'HEAD').trim();
      // Two ways on from one commit, as the cases of a comparison are made.
      for (const file of ['docs/one.md', 'docs/two.md']) {
        s.r.git('reset', '--quiet', '--hard', base);
        s.r.merge({ [file]: '# way\n' });
        const fork = s.session.fork();
        forks.push(fork);
        expect(how(await s.run({}, fork))).toEqual(['incremental', undefined]);
      }
      expect(how(await s.run())).toEqual(['incremental', undefined]);
    } finally {
      for (const f of forks) f.close();
      s.remove();
    }
  });
});
