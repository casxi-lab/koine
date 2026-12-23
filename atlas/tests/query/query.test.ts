// The query command (query/main.ts, `npm run query`): entity, neighbors, backlinks and diagnostics
// of one entity, and the board of the projects (query/board.ts; its values on whole runs of the extractor
// are tests/ledger/origins.test.ts's), read from an existing bundle; the argument is an id or a path (the site's
// Atlas.fileAt, so archived files also by their original paths); text or --json (the types of
// shared/query.ts); exit codes 0 (found), 1 (unknown id or path: one line on standard error,
// nothing on standard output), 2 (usage errors, unknown edge kinds and levels, no bundle) and 3
// (any other failure: the message and the stack trace on standard error).
// Inputs: the fixture bundle (scripts/write-fixture-bundle.ts) written to a temporary directory,
// and small bundles built here; no repository is read.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Backlinks, Core, Diagnostic, Edge, Entity } from '../../shared/model.ts';
import type { BacklinksAnswer, BoardAnswer, DiagnosticsAnswer, EntityAnswer, NeighborsAnswer } from '../../shared/query.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { query, type QueryRun } from '../../query/main.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ROOT, 'node_modules', '.bin', 'tsx');

/** Run a program; resolves with its exit code and output (never rejects on a non-zero exit). */
function exec(file: string, args: string[]): Promise<QueryRun> {
  return new Promise(done => {
    execFile(file, args, { cwd: ROOT, encoding: 'utf8' }, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === 'number' ? error.code : -1) : 0;
      done({ code, stdout, stderr });
    });
  });
}

/** SHA-256 of every file under `dir`, by relative path. */
async function hashes(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const name of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!name.isFile()) continue;
    const path = join(name.parentPath, name.name);
    out[relative(dir, path)] = createHash('sha256').update(await readFile(path)).digest('hex');
  }
  return out;
}

let tmp: string;
beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), 'atlas-query-'));
});
afterAll(async () => {
  await rm(tmp, { recursive: true, force: true });
});

/** Expect exit code 1 for an argument that names nothing: one line on stderr, stdout empty. */
function expectUnknown(r: QueryRun, arg: string) {
  expect(r.code).toBe(1);
  expect(r.stdout).toBe('');
  expect(r.stderr).toBe(`unknown id or path: ${arg}\n`);
}

/** Expect a usage error (exit code 2) whose message matches `why`. */
function expectUsage(r: QueryRun, why: RegExp) {
  expect(r.code).toBe(2);
  expect(r.stdout).toBe('');
  expect(r.stderr).toMatch(why);
  expect(r.stderr).toContain('usage: npm run query --');
}

describe('npm run query on the fixture bundle', () => {
  let data: string;
  let before: Record<string, string>;
  const run = (...argv: string[]) => query([...argv, '--data', data], {});
  async function json<T>(...argv: string[]): Promise<T> {
    const r = await run(...argv, '--json');
    expect(r.stderr).toBe('');
    expect(r.code).toBe(0);
    return JSON.parse(r.stdout) as T;
  }

  beforeAll(async () => {
    data = join(tmp, 'fixture', 'data');
    const w = await exec(TSX, ['scripts/write-fixture-bundle.ts', data]);
    expect(w.code, w.stderr).toBe(0);
    before = await hashes(data);
  });

  describe('entity', () => {
    it('finds an entity by id, as JSON and as text', async () => {
      const core = JSON.parse(await readFile(join(data, 'core.json'), 'utf8')) as Core;
      const a = await json<EntityAnswer>('entity', 'krepi/0.1/F00/T01');
      expect(a).toMatchObject({ command: 'entity', input: 'krepi/0.1/F00/T01', id: 'krepi/0.1/F00/T01' });
      expect(a.entity).toEqual(core.entities.find(e => e.id === 'krepi/0.1/F00/T01'));

      const t = await run('entity', 'krepi/0.1/F00/T01');
      expect(t.code).toBe(0);
      expect(t.stderr).toBe('');
      const lines = t.stdout.split('\n');
      expect(lines[0]).toBe('krepi/0.1/F00/T01  task  构建缓存与可重复构建');
      expect(lines).toContain('source       casxi-build plans/krepi-0.1.md:24 @a5e73c6');
      expect(lines).toContain('work         COMPLETE');
      expect(lines).toContain('deps         krepi/0.1/F00/T00');
    });

    it('finds the entity a file stands for by its path', async () => {
      const adr = await json<EntityAnswer>('entity', 'docs/decisions/0021-toolchain-pinning.md');
      expect(adr).toMatchObject({ input: 'docs/decisions/0021-toolchain-pinning.md', id: 'ADR-0021', entity: { kind: 'adr', number: 21 } });
      const rec = await json<EntityAnswer>('entity', 'progress/history/krepi/2026-11-05-f00-t01-close.md');
      expect(rec).toMatchObject({ id: 'progress/history/krepi/2026-11-05-f00-t01-close.md', entity: { kind: 'record' } });
      const doc = await json<EntityAnswer>('entity', 'plans/krepi-0.1.md');
      expect(doc).toMatchObject({ id: 'plans/krepi-0.1.md', entity: { kind: 'doc', path: 'plans/krepi-0.1.md' } });
    });

    it('exits 1 for an unknown id or path', async () => {
      expectUnknown(await run('entity', 'krepi/0.1/F00/T09'), 'krepi/0.1/F00/T09');
      expectUnknown(await run('entity', 'krepi/0.1/F00/T09', '--json'), 'krepi/0.1/F00/T09');
      expectUnknown(await run('entity', 'plans/krepi-0.9.md'), 'plans/krepi-0.9.md');
    });
  });

  describe('neighbors', () => {
    const ends = (a: NeighborsAnswer) => a.neighbors.map(n => `${n.direction} ${n.edge.kind} ${n.neighbor.id}`);

    it('lists the edges out of and into an entity, with the entity at the other end', async () => {
      const a = await json<NeighborsAnswer>('neighbors', 'krepi/0.1/F00/T01');
      expect(a).toMatchObject({ command: 'neighbors', id: 'krepi/0.1/F00/T01', direction: 'both', kinds: [] });
      expect(ends(a)).toEqual([
        'out depends krepi/0.1/F00/T00',
        'out handoff krepi/0.1/F00/T03',
        'in depends krepi/0.1/F00/T02',
        'in depends krepi/0.1/F00/T03',
      ]);
      expect(a.neighbors[1]).toEqual({
        direction: 'out',
        edge: expect.objectContaining({ from: 'krepi/0.1/F00/T01', to: 'krepi/0.1/F00/T03', kind: 'handoff', label: '远程缓存服务' }) as Edge,
        neighbor: { id: 'krepi/0.1/F00/T03', kind: 'task', title: '远程构建缓存' },
      });

      const t = await run('neighbors', 'krepi/0.1/F00/T01');
      expect(t.stdout.split('\n').slice(0, 3)).toEqual([
        'krepi/0.1/F00/T01  task  构建缓存与可重复构建',
        'out  depends  krepi/0.1/F00/T00  task  固定工具链与检查门',
        'out  handoff  krepi/0.1/F00/T03  task  远程构建缓存  [远程缓存服务]',
      ]);
    });

    it('keeps the edge kinds and the direction asked for', async () => {
      expect(ends(await json<NeighborsAnswer>('neighbors', 'krepi/0.1/F00/T01', '--edge', 'handoff')))
        .toEqual(['out handoff krepi/0.1/F00/T03']);
      expect(ends(await json<NeighborsAnswer>('neighbors', 'krepi/0.1/F00/T01', '--edge', 'depends', '--direction', 'in')))
        .toEqual(['in depends krepi/0.1/F00/T02', 'in depends krepi/0.1/F00/T03']);
      const two = await json<NeighborsAnswer>('neighbors', 'krepi/0.1/F00/T01', '--edge', 'depends', '--edge', 'handoff', '--direction', 'out');
      expect(two.kinds).toEqual(['depends', 'handoff']);
      expect(ends(two)).toEqual(['out depends krepi/0.1/F00/T00', 'out handoff krepi/0.1/F00/T03']);
      expect(ends(await json<NeighborsAnswer>('neighbors', 'docs/decisions/0036-hardware-direction.md', '--edge', 'adr')))
        .toEqual(['out adr ADR-0021']);
    });

    it('answers an entity without edges with an empty list', async () => {
      expect((await json<NeighborsAnswer>('neighbors', 'KD-72')).neighbors).toEqual([]);
      expect((await run('neighbors', 'KD-72')).stdout).toBe('KD-72  finding  CI 与本地的构建缓存键不一致\nno edges\n');
    });

    it('exits 1 for an unknown id', async () => {
      expectUnknown(await run('neighbors', 'krepi/0.1/F00/T09'), 'krepi/0.1/F00/T09');
    });

    it('exits 2 for an unknown edge kind or direction, and for mentions', async () => {
      expectUsage(await run('neighbors', 'krepi/0.1/F00/T01', '--edge', 'depend'), /--edge depend: unknown edge kind/);
      expectUsage(await run('neighbors', 'krepi/0.1/F00/T01', '--edge', 'mentions'), /use the backlinks command/);
      expectUsage(await run('neighbors', 'krepi/0.1/F00/T01', '--direction', 'up'), /--direction up: expected out, in or both/);
    });
  });

  describe('backlinks', () => {
    it('lists the documents and entities that mention an entity', async () => {
      const a = await json<BacklinksAnswer>('backlinks', 'KD-72');
      expect(a).toEqual({
        command: 'backlinks', input: 'KD-72', id: 'KD-72',
        backlinks: [
          { from: { id: 'progress/projects/krepi-0.1.md', kind: 'doc', title: 'krepi 0.1 状态' }, line: 24 },
          { from: { id: 'progress/history/krepi/2026-11-05-f00-t01-close.md', kind: 'record', title: 'krepi/0.1/F00/T01 关闭' }, line: 9 },
        ],
      });
      // Mentions from an entity rather than a document line have no line.
      const t0 = await json<BacklinksAnswer>('backlinks', 'krepi/0.1/F00/T00');
      const backlinks = JSON.parse(await readFile(join(data, 'backlinks.json'), 'utf8')) as Backlinks;
      expect(t0.backlinks.map(b => ({ from: b.from.id, ...(b.line !== undefined ? { line: b.line } : {}) }))).toEqual(backlinks['krepi/0.1/F00/T00']);
      expect(t0.backlinks.at(-1)).toEqual({ from: { id: 'krepi/0.1/F00/T02', kind: 'task', title: '公开仓库的 CI 分片' } });

      expect((await run('backlinks', 'KD-72')).stdout.split('\n')).toEqual([
        'KD-72  finding  CI 与本地的构建缓存键不一致',
        'progress/projects/krepi-0.1.md:24                     krepi 0.1 状态',
        'progress/history/krepi/2026-11-05-f00-t01-close.md:9  krepi/0.1/F00/T01 关闭',
        '',
      ]);
    });

    it('answers an entity nothing mentions with an empty list', async () => {
      expect((await json<BacklinksAnswer>('backlinks', 'krepi/0.1/F00/T00#D1')).backlinks).toEqual([]);
      expect((await run('backlinks', 'krepi/0.1/F00/T00#D1')).stdout.split('\n')[1]).toBe('no backlinks');
    });

    it('exits 1 for an unknown id', async () => {
      expectUnknown(await run('backlinks', 'KD-99'), 'KD-99');
    });
  });

  describe('diagnostics', () => {
    it('lists the diagnostics on the file of a document, by level and code', async () => {
      const a = await json<DiagnosticsAnswer>('diagnostics', 'progress/projects/krepi-0.1.md');
      expect(a).toMatchObject({
        command: 'diagnostics', id: 'progress/projects/krepi-0.1.md', levels: [], codes: [],
        scope: { repo: 'casxi-build', path: 'progress/projects/krepi-0.1.md' },
      });
      expect(a.diagnostics.map(d => `${d.level} ${d.code} ${d.src?.line}`)).toEqual(['warning table-header-drift 22']);
      expect((await json<DiagnosticsAnswer>('diagnostics', 'progress/projects/krepi-0.1.md', '--level', 'info')).diagnostics).toEqual([]);
      expect((await json<DiagnosticsAnswer>('diagnostics', 'progress/projects/krepi-0.1.md', '--level', 'info', '--level', 'warning')).diagnostics).toHaveLength(1);
      expect((await json<DiagnosticsAnswer>('diagnostics', 'progress/projects/krepi-0.1.md', '--code', 'table-header-drift')).diagnostics).toHaveLength(1);
      expect((await json<DiagnosticsAnswer>('diagnostics', 'progress/projects/krepi-0.1.md', '--code', 'fixture-bundle')).diagnostics).toEqual([]);

      expect((await run('diagnostics', 'progress/projects/krepi-0.1.md')).stdout.split('\n')).toEqual([
        'progress/projects/krepi-0.1.md  doc  krepi 0.1 状态',
        'scope  casxi-build progress/projects/krepi-0.1.md',
        'warning  table-header-drift  progress/projects/krepi-0.1.md:22  状态页「发现登记」缺少「来源」列（按旧表头解析）',
        '',
      ]);
    });

    it('limits an entity on a line to that line', async () => {
      const a = await json<DiagnosticsAnswer>('diagnostics', 'KD-72');
      expect(a.scope).toEqual({ repo: 'casxi-build', path: 'progress/projects/krepi-0.1.md', line: 24, endLine: 24 });
      expect(a.diagnostics).toEqual([]);
      expect((await run('diagnostics', 'KD-72')).stdout.split('\n').slice(1, 3)).toEqual(['scope  casxi-build progress/projects/krepi-0.1.md:24', 'no diagnostics']);
    });

    it('exits 1 for an unknown id', async () => {
      expectUnknown(await run('diagnostics', 'KD-99'), 'KD-99');
    });

    it('exits 2 for an unknown level', async () => {
      expectUsage(await run('diagnostics', 'KD-72', '--level', 'fatal'), /--level fatal: expected error, warning, info/);
    });
  });

  it('reads the bundle without changing it', async () => {
    for (const command of ['entity', 'neighbors', 'backlinks', 'diagnostics']) {
      expect((await run(command, 'krepi/0.1/F00/T01')).code).toBe(0);
    }
    expect(await hashes(data)).toEqual(before);
  });
});

// ------------------------------------------------------------------------------------------------

const SHA = '0123456789abcdef0123456789abcdef01234567';
const at = (path: string, line?: number, endLine?: number, repo = 'casxi-build') => ({
  repo, path, sha: SHA, ...(line !== undefined ? { line } : {}), ...(endLine !== undefined ? { endLine } : {}),
});

describe('npm run query -- board', () => {
  let data: string;
  let core: Core;
  const run = (...argv: string[]) => query(['board', ...argv, '--data', data], {});
  const json = async (...argv: string[]) => JSON.parse((await run(...argv, '--json')).stdout) as BoardAnswer;

  beforeAll(async () => {
    data = join(tmp, 'board', 'data');
    expect((await exec(TSX, ['scripts/write-fixture-bundle.ts', data])).code).toBe(0);
    core = JSON.parse(await readFile(join(data, 'core.json'), 'utf8')) as Core;
  });

  it('lists the switched project first and counts the other apart', async () => {
    const a = await json();
    expect(a.projects.map(p => [p.project, p.switched, p.sources.old > 0])).toEqual([['kalyx', true, false], ['krepi', false, true]]);
    expect([a.switched, a.notSwitched]).toEqual([{ old: 0, oldCallsOutsideD3: 0, oldCallsRolledBack: 0 }, [{ project: 'krepi', old: a.projects[1].sources.old, oldCalls: 1 }]]);
    expect(a.bundle).toEqual({ koine: core.repos[0].head, ledger: core.ledger!.sha, seq: 42 });
    // every value counts once, a null and an empty list too
    const [, krepi] = a.projects;
    expect(Object.values(krepi.sources).reduce((s, n) => s + n, 0)).toBe(2 + 3 * krepi.slots!.tasks.length + 2 * krepi.findings!.length + 4 * krepi.decisions!.length);
    const text = (await run()).stdout;
    expect(text).toMatch(/^board: koine [0-9a-f]{8}, ledger [0-9a-f]{8} seq 42\n\nkalyx 0\.2 \(switched\)\n {2}version {4}kalyx@0\.2 \[column\]\n {2}slots {6}3 \[derived\]; /);
    expect(text).toMatch(/\nswitched: old values 0; old calls outside D3 0, for a project rolled back 0\n\nnot switched, counted apart\nkrepi 0\.1\n/);
    expect((await run()).stdout).toBe(text);
  });

  it('gives the projects and the classes asked for', async () => {
    const a = await json('krepi', '--class', 'versions', '--class', 'decisions');
    expect(a.classes).toEqual(['versions', 'decisions']);
    expect(a.projects.map(p => Object.keys(p))).toEqual([['project', 'switched', 'stage', 'version', 'decisions', 'outside', 'sources']]);
    expect(a.projects[0].decisions!.map(d => [d.id, d.state.source, d.tasks.source])).toEqual([['OD-K05', 'column', 'old']]);
  });

  it('exits 1 for a key that names no project with a current version', async () => {
    expect(await run('krepi', 'cas')).toEqual({ code: 1, stdout: '', stderr: 'unknown project, or one without a current version: cas (known: krepi, kalyx)\n' });
  });

  it('exits 2 on a bundle without the marks: no mark is not "nothing read by wording"', async () => {
    const { origins, ...without } = core;
    expect(origins).toBeDefined();
    const dir = join(tmp, 'board-without', 'data');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'core.json'), JSON.stringify(without));
    expect(await query(['board', '--data', dir], {})).toEqual({ code: 2, stdout: '', stderr: 'the bundle has no origins (extracted before koine/0.3/A02/T01 batch 3)\n' });
    // the site takes the same from both
    const { core: _with, ...a } = buildAtlas(core);
    const { core: _without, ...b } = buildAtlas(without as Core);
    expect(JSON.stringify([...a.byId])).toBe(JSON.stringify([...b.byId]));
    expect(Object.keys(a)).toEqual(Object.keys(b));
  });
});

/** Write core.json (and backlinks.json when given) into a new directory under the temporary one. */
async function bundle(name: string, core: Partial<Core>, backlinks?: Backlinks): Promise<string> {
  const dir = join(tmp, name, 'data');
  await mkdir(dir, { recursive: true });
  const full: Core = { schema: 1, generatedAt: '2026-11-19T00:00:00-08:00', repos: [], entities: [], edges: [], diagnostics: [], ...core };
  await writeFile(join(dir, 'core.json'), JSON.stringify(full));
  if (backlinks) await writeFile(join(dir, 'backlinks.json'), JSON.stringify(backlinks));
  return dir;
}

describe('npm run query on an archived file', () => {
  // A record moved to the archive directory: its id is its original path, its path archive/<id>.
  const ORIGINAL = 'progress/history/system/2026-10-10-capability-transfers.md';
  const ARCHIVED = `archive/${ORIGINAL}`;
  const record = {
    id: ORIGINAL, kind: 'record', title: 'Capability transfers', project: 'system', path: ARCHIVED, docKind: 'record',
    headings: [], bytes: 1, contentShard: 'history-system-0', src: at(ARCHIVED, 1), dir: 'system', day: '2026-10-10',
    recordKind: 'batch', tasks: [], checked: [], progress: {},
  } as unknown as Entity;
  const adr = {
    id: 'ADR-0001', kind: 'adr', title: 'Multi-repository', path: 'docs/decisions/0001-multi-repository.md', docKind: 'adr',
    headings: [], bytes: 1, contentShard: 'docs-decisions-0', src: at('docs/decisions/0001-multi-repository.md', 8),
  } as unknown as Entity;
  const diagnostics: Diagnostic[] = [
    { level: 'warning', code: 'record-batch-missing', message: 'no batch number', src: at(ARCHIVED, 3) },
    { level: 'info', code: 'other-file', message: 'elsewhere', src: at('docs/decisions/0001-multi-repository.md', 3) },
  ];
  let data: string;
  const run = (...argv: string[]) => query([...argv, '--data', data, '--json'], {});

  beforeAll(async () => {
    data = await bundle('archived', {
      entities: [record, adr],
      edges: [{ from: 'ADR-0001', to: ORIGINAL, kind: 'basis', structured: true, src: at('docs/decisions/0001-multi-repository.md', 7) }],
      diagnostics,
    }, { [ORIGINAL]: [{ from: 'ADR-0001', line: 7 }] });
  });

  it('finds the file by its original path and by the path it is at now', async () => {
    for (const arg of [ORIGINAL, ARCHIVED]) {
      const r = await run('entity', arg);
      expect(r.code, arg).toBe(0);
      expect(JSON.parse(r.stdout)).toMatchObject({ input: arg, id: ORIGINAL, entity: { kind: 'record', path: ARCHIVED } });
    }
    expectUnknown(await run('entity', 'archive/progress/history/system/2026-10-11-other.md'), 'archive/progress/history/system/2026-10-11-other.md');
  });

  it('answers the other commands for the original path', async () => {
    const n = JSON.parse((await run('neighbors', ORIGINAL)).stdout) as NeighborsAnswer;
    expect(n.neighbors.map(x => `${x.direction} ${x.edge.kind} ${x.neighbor.id}`)).toEqual(['in basis ADR-0001']);
    const b = JSON.parse((await run('backlinks', ORIGINAL)).stdout) as BacklinksAnswer;
    expect(b.backlinks).toEqual([{ from: { id: 'ADR-0001', kind: 'adr', title: 'Multi-repository' }, line: 7 }]);
    const d = JSON.parse((await run('diagnostics', ORIGINAL)).stdout) as DiagnosticsAnswer;
    expect(d.scope).toEqual({ repo: 'casxi-build', path: ARCHIVED });
    expect(d.diagnostics).toEqual([diagnostics[0]]);
  });
});

describe('npm run query diagnostics on a line range', () => {
  const milestone = { id: 'krepi/0.1/F00', kind: 'milestone', title: 'F00', src: at('plans/krepi-0.1.md', 10, 20) } as unknown as Entity;
  const pr = { id: 'krepi#12', kind: 'pr', title: 'Reproducible build cache' } as unknown as Entity;
  const d = (line: number | undefined, code: string, repo = 'casxi-build'): Diagnostic =>
    ({ level: 'info', code, message: code, src: at('plans/krepi-0.1.md', line, undefined, repo) });
  const diagnostics = [d(9, 'before'), d(10, 'first'), d(15, 'other-repo', 'krepi'), d(20, 'last'), d(21, 'after'), d(undefined, 'file')];
  let data: string;

  beforeAll(async () => {
    data = await bundle('lines', { entities: [milestone, pr], diagnostics });
  });

  it('counts the diagnostics from the first to the last line, on the same file and repository', async () => {
    const r = await query(['diagnostics', 'krepi/0.1/F00', '--data', data, '--json'], {});
    const a = JSON.parse(r.stdout) as DiagnosticsAnswer;
    expect(a.scope).toEqual({ repo: 'casxi-build', path: 'plans/krepi-0.1.md', line: 10, endLine: 20 });
    expect(a.diagnostics.map(x => x.code)).toEqual(['first', 'last']);
  });

  it('gives an entity without a source no scope and no diagnostics', async () => {
    const a = JSON.parse((await query(['diagnostics', 'krepi#12', '--data', data, '--json'], {})).stdout) as DiagnosticsAnswer;
    expect(a).toEqual({ command: 'diagnostics', input: 'krepi#12', id: 'krepi#12', levels: [], codes: [], diagnostics: [] });
    expect((await query(['diagnostics', 'krepi#12', '--data', data], {})).stdout.split('\n')[1]).toBe('scope  none (the entity has no source)');
  });
});

describe('npm run query usage and bundle errors', () => {
  it('exits 2 on a usage error', async () => {
    const cases: [string[], RegExp][] = [
      [[], /missing command/],
      [['entities', 'KD-72'], /unknown command entities/],
      [['entity'], /entity: missing id or path/],
      [['entity', 'KD-72', 'KD-73'], /unexpected argument KD-73/],
      [['entity', 'KD-72', '--format', 'json'], /Unknown option '--format'/],
      [['entity', 'KD-72', '--edge', 'depends'], /--edge is an option of neighbors, not of entity/],
      [['backlinks', 'KD-72', '--direction', 'in'], /--direction is an option of neighbors/],
      [['neighbors', 'KD-72', '--level', 'info'], /--level is an option of diagnostics, not of neighbors/],
      [['entity', 'KD-72', '--code', 'x'], /--code is an option of diagnostics/],
      [['entity', 'KD-72', '--data'], /argument missing/],
      [['entity', 'KD-72', '--class', 'slots'], /--class is an option of board, not of entity/],
      [['board', '--class', 'tasks'], /--class tasks: expected versions, slots, findings, decisions/],
      [['board', '--edge', 'depends'], /--edge is an option of neighbors, not of board/],
      [['board', 'krepi', '--level', 'info'], /--level is an option of diagnostics, not of board/],
      [['board', '--direction', 'in'], /--direction is an option of neighbors, not of board/],
    ];
    for (const [argv, why] of cases) expectUsage(await query(argv, {}), why);
  });

  it('exits 2 without a bundle', async () => {
    const empty = join(tmp, 'empty', 'data');
    await mkdir(empty, { recursive: true });
    const r = await query(['entity', 'KD-72', '--data', empty], {});
    expect(r).toEqual({ code: 2, stdout: '', stderr: `no bundle in ${empty}: core.json is missing; run npm run sync\n` });

    const broken = join(tmp, 'broken', 'data');
    await mkdir(broken, { recursive: true });
    await writeFile(join(broken, 'core.json'), '{"schema":');
    const b = await query(['entity', 'KD-72', '--data', broken], {});
    expect(b.code).toBe(2);
    expect(b.stderr).toMatch(/core\.json is not JSON/);

    // backlinks also needs backlinks.json; an unknown id is still exit code 1.
    const coreOnly = await bundle('core-only', { entities: [{ id: 'KD-72', kind: 'finding', title: 'x' } as unknown as Entity] });
    expect((await query(['entity', 'KD-72', '--data', coreOnly], {})).code).toBe(0);
    expect(await query(['backlinks', 'KD-72', '--data', coreOnly], {})).toMatchObject({ code: 2, stdout: '', stderr: expect.stringMatching(/backlinks\.json is missing/) as string });
    expectUnknown(await query(['backlinks', 'KD-99', '--data', coreOnly], {}), 'KD-99');
  });

  it('exits 2 when a bundle file is JSON of another shape', async () => {
    const cores = ['null', '[]', '{"schema":1}', '{"schema":1,"repos":[],"entities":[],"edges":[],"diagnostics":null}'];
    for (const [i, text] of cores.entries()) {
      const dir = join(tmp, `shape-${i}`, 'data');
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'core.json'), text);
      expect(await query(['entity', 'KD-72', '--data', dir], {}), text).toEqual({
        code: 2, stdout: '', stderr: `no bundle in ${dir}: core.json is not an object with the lists repos, entities, edges and diagnostics\n`,
      });
    }
    const dir = await bundle('backlinks-shape', { entities: [{ id: 'KD-72', kind: 'finding', title: 'x' } as unknown as Entity] });
    for (const text of ['[]', '{"KD-72":5}']) {
      await writeFile(join(dir, 'backlinks.json'), text);
      expect(await query(['backlinks', 'KD-72', '--data', dir], {}), text).toEqual({
        code: 2, stdout: '', stderr: `no bundle in ${dir}: backlinks.json is not an object of lists\n`,
      });
    }
  });

  it('exits 3 on any other failure, with the message and the stack trace (DD-96)', async () => {
    // A bundle of the right shape whose edges hold a null: the index over it fails.
    const dir = await bundle('null-edge', { entities: [{ id: 'KD-72', kind: 'finding', title: 'x' } as unknown as Entity], edges: [null as unknown as Edge] });
    const r = await query(['entity', 'KD-72', '--data', dir], {});
    expect(r.code).toBe(3);
    expect(r.stdout).toBe('');
    const [message, first, ...rest] = r.stderr.split('\n');
    expect(message).toMatch(/null/);
    expect(first).toBe(`TypeError: ${message}`);
    expect(rest[0]).toMatch(/^\s+at /);
    // From the entry point too: the exit status is 3, not Node's 1 for an exception.
    const e = await exec(TSX, ['query/main.ts', 'entity', 'KD-72', '--data', dir]);
    expect([e.code, e.stdout, e.stderr.split('\n')[0]]).toEqual([3, '', message]);
  });

  it('reads ATLAS_DATA_OUT when --data is not given', async () => {
    const dir = await bundle('env', { entities: [{ id: 'KD-72', kind: 'finding', title: 'from env' } as unknown as Entity] });
    expect((await query(['entity', 'KD-72'], { ATLAS_DATA_OUT: dir })).stdout).toBe('KD-72  finding  from env\n');
    expect((await query(['entity', 'KD-72', '--data', join(tmp, 'empty', 'data')], { ATLAS_DATA_OUT: dir })).code).toBe(2);
  });
});

describe('the query entry point', () => {
  let data: string;
  beforeAll(async () => {
    data = await bundle('cli', {
      entities: [{ id: 'KD-72', kind: 'finding', title: 'Cache keys', src: at('progress/projects/krepi-0.1.md', 24) } as unknown as Entity],
    }, {});
  });

  it('writes the answer and exits with the code of the run', async () => {
    const ok = await exec(TSX, ['query/main.ts', 'entity', 'KD-72', '--data', data, '--json']);
    expect(ok.code).toBe(0);
    expect(ok.stderr).toBe('');
    expect(JSON.parse(ok.stdout)).toMatchObject({ command: 'entity', id: 'KD-72', entity: { title: 'Cache keys' } });

    expect(await exec(TSX, ['query/main.ts', 'backlinks', 'KD-99', '--data', data])).toEqual({ code: 1, stdout: '', stderr: 'unknown id or path: KD-99\n' });
    const usage = await exec(TSX, ['query/main.ts', 'neighbors', 'KD-72', '--edge', 'nope', '--data', data]);
    expect(usage.code).toBe(2);
    expect(usage.stdout).toBe('');
  });

  it('runs when the script is named through a symbolic link', async () => {
    // As when the checkout is reached through a linked directory: the module's own URL is the
    // real path, the script path as given is not.
    const link = join(tmp, 'atlas-link');
    await symlink(ROOT, link, 'dir');
    const r = await exec(TSX, [join(link, 'query', 'main.ts'), 'entity', 'KD-72', '--data', data, '--json']);
    expect(r.code).toBe(0);
    expect(r.stderr).toBe('');
    expect(JSON.parse(r.stdout)).toMatchObject({ command: 'entity', id: 'KD-72' });
  });
});
