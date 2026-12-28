// The export of the ledger to koine's `ledger` branch (koine/0.3/A05/T00 batches 3 and 4, D4; inventory
// rows 69–78, 80 and the plan change's 91): the branch's files, the checks before an event leaves, the
// snapshots (T61 through an injected findings projection, batch 4) and the timer, and how often the
// remote is read (batch 4, verification R3-L5 of batch 3). The exports push to a temporary bare
// repository made in each case; git runs as child processes, so every case that runs the export has
// its own time limit, and the directories go after each case. The test service (row 79) is in
// test-service.test.ts.

import { execFileSync } from 'node:child_process';
import { createPrivateKey, generateKeyPairSync, type KeyObject } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import { Agent } from '../../ledger/agent/agent.ts';
import { agentExportView } from '../../ledger/agent/export-view.ts';
import { KoineMain } from '../../ledger/agent/koine-main.ts';
import { signEvent } from '../../ledger/agent/sign.ts';
import { Store } from '../../ledger/agent/store.ts';
import { strayPath } from '../../ledger/export/branch.ts';
import { Exporter, MAX_EVERY_MS, startExport, type ExporterDeps } from '../../ledger/export/exporter.ts';
import { KEYS_DIR, KeyDirectory, parseKeyDirectory, publicPem } from '../../ledger/export/keys.ts';
import { LedgerRepo } from '../../ledger/export/repo.ts';
import { Extras, KNOWN, RENDER_MARK, snapshotFiles, type ExportView, type FindingRow, type FindingsInput, type SnapshotType } from '../../ledger/export/snapshot.ts';
import { tsvCell, tsvTable } from '../../ledger/export/tsv.ts';
import { verifyRun } from '../../ledger/export/verify.ts';
import { eventHash } from '../../ledger/hash.ts';
import { exportRenderer } from '../../ledger/import/render.ts';
import { withEffectivity } from '../../ledger/test-service.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { findingRows } from '../../shared/ledger/findings.ts';
import { applyEvent, groupOfEvent, lastSeq, replay, type LedgerEvent, type TaskState } from '../../shared/ledger/projection.ts';
import { shownWait, shownWork, stopUntilOf, stopUntils } from '../../shared/ledger/wait.ts';
import { A, ACTOR, FakeServer, hideObject, sampleEffectivity, samplePlan, spec } from './agent-fixture.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = path.resolve(ATLAS, '..');
const LIMIT = { timeout: 20_000 };
const dirs: string[] = [];
afterEach(() => {
  vi.useRealTimers();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'lx-'));
  dirs.push(d);
  return d;
};

const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: GIT_ENV });

/** The columns of T56–T61 in this checkout's metadata.md (the export reads them from main). */
const table = parseTableSpec(readFileSync(path.join(ROOT, 'docs', 'governance', 'metadata.md'), 'utf8'), parseCtx('0'.repeat(40))).spec!;
const COLUMNS = Object.fromEntries(Object.keys(KNOWN).map(t => [t, table.names(t)])) as Record<SnapshotType, string[]>;

// --- events, keys and the remote ---------------------------------------------------------------

let n = 0;
interface Body { type: string; subject: string; payload: Record<string, unknown>; mode?: string; source?: string; at?: string; project?: string; corrects?: number }
const body = (b: Body): Record<string, unknown> => ({
  id: `export-${String(++n).padStart(6, '0')}`, type: b.type, project: b.project ?? 'koine', subject: b.subject, expect: 0, mode: b.mode ?? 'ledger', source: b.source ?? 'session',
  actor: ACTOR, at: b.at ?? '2026-12-05T10:00:00Z', payload: b.payload, ...(b.corrects === undefined ? {} : { corrects: b.corrects }),
});

/** Signed, chained events after `before`, as the server stores them. */
function sealed(key: KeyObject, bodies: Body[], before: readonly LedgerEvent[] = []): LedgerEvent[] {
  const p = replay(spec, before);
  let prev = before.at(-1)?.hash ?? ZERO_HASH;
  return bodies.map(b => {
    const e = body(b);
    e.expect = lastSeq(spec, p, e as unknown as LedgerEvent);
    const ev = { ...e, sig: signEvent(key, e), seq: p.seq + 1, prev } as unknown as LedgerEvent;
    prev = ev.hash = eventHash(ev);
    applyEvent(spec, p, ev);
    return ev;
  });
}

const notice = (about: string, o: Partial<Body> = {}): Body => ({ type: 'notice.send', subject: 'koine', payload: { to: ['kalyx'], about, kind: 'consult' }, ...o });

function keyDir(rows: [string, number, number | null, KeyObject][]): KeyDirectory {
  const files = new Map<string, string>([['keys.tsv', `key\tfirst_seq\tlast_seq\tnote\n${rows.map(([k, a, b]) => `${k}\t${a}\t${b ?? '-'}\t-\n`).join('')}`]]);
  for (const [k, , , key] of rows) files.set(`${k}.pem`, publicPem(key));
  return parseKeyDirectory(files);
}

/** A koine "origin" (main, a tag and another branch) and the export's bare clone of it. */
function remote() {
  const d = tmp();
  const seed = path.join(d, 'seed');
  mkdirSync(seed);
  git(seed, 'init', '-q', '-b', 'main');
  writeFileSync(path.join(seed, 'README.md'), '# koine\n');
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'main');
  git(seed, 'tag', 'v1');
  git(seed, 'branch', 'other');
  execFileSync('git', ['clone', '-q', '--bare', seed, path.join(d, 'origin.git')], { env: GIT_ENV });
  execFileSync('git', ['clone', '-q', '--bare', path.join(d, 'origin.git'), path.join(d, 'export')], { env: GIT_ENV });
  return { origin: path.join(d, 'origin.git'), clone: path.join(d, 'export') };
}

const refs = (repo: string) => git(repo, 'for-each-ref', '--format=%(refname) %(objectname)');
const show = (repo: string, file: string) => git(repo, 'show', `ledger:${file}`);

const view = (o: Partial<ExportView> = {}): ExportView => ({
  columns: t => COLUMNS[t], stages: new Map([['koine', '0.3']]), planTasks: () => [A], inActiveSlot: t => t === A, ...o,
});

/** A finding as `finding.open` (its payload is koine/0.3/G00/T03's; the export reads it only through the injected projection). */
const finding = (id: string, o: Partial<Body> = {}): Body => ({
  type: 'finding.open', subject: id,
  payload: { stage: 'koine/0.3', date: '2026-12-05', severity: '中', origin: 'koine/0.3/A05/T00 批 4', text: `finding ${id}`, suggestion: 'koine/0.3/A03/T01', assignees: [A] },
  ...o,
});

/** The rows the importer and the mirror write of a project's status page (shared/ledger/genesis.ts). */
const pageRow = (fact: string, id: string, stage: string, value: Record<string, unknown>): Body => {
  const [project, version] = stage.split('/');
  const page = `progress/projects/${project}-${version}.md`;
  return { type: 'genesis', subject: project, project, mode: 'derived', source: 'importer', payload: { fact, value: { id, page, after: null, ...value }, source: `koine@0000000:${page}:1` } };
};
const workRow = (fact: string, note: string) => (id: string, page?: string): Body =>
  pageRow(fact, id, id, { cells: [id, 'IN PROGRESS', 'NOT RUN', note], work: 'IN PROGRESS', result: 'NOT RUN', ...(page ? { page } : {}) });
const milestoneRow = workRow('milestone.row', '样例；1 个任务；T00 IN PROGRESS');
const taskRow = workRow('task.row', '已开工');
const findingRow = (id: string, stage: string, closed = false): Body => pageRow('finding.row', id, stage, {
  table: 'open', cells: [id, '2026-12-05', 'OPEN', '批 1', `（中）${id}`, '改', '—'], stage, date: '2026-12-05', severity: '中', state: 'OPEN', origin: '批 1', assignees: [], closed_stage: closed,
});

/**
 * A sample findings projection (koine/0.3/A03/T01 writes the real one): one row per `finding.open` of
 * the project in the main group; `seen` gets each input it was given.
 */
const sampleFindings = (seen: FindingsInput[] = []) => (project: string, input: FindingsInput): FindingRow[] => {
  seen.push(input);
  return input.events.filter(e => e.type === 'finding.open' && e.project === project && groupOfEvent(spec, e) === 'main').map(e => {
    const pl = e.payload as Record<string, string & string[]>;
    return {
      id: e.subject, stage: pl.stage, date: pl.date, severity: pl.severity, state: 'OPEN', origin: pl.origin, assignees: pl.assignees,
      to_project: [], to_id: [], from_id: null, pending: null, text: pl.text, suggestion: pl.suggestion, seq: e.seq,
    };
  });
};

function setup(o: Partial<ExporterDeps> & { key?: KeyObject } = {}) {
  const { privateKey } = generateKeyPairSync('ed25519');
  const key = o.key ?? privateKey;
  const server = new FakeServer();
  const { origin, clone } = remote();
  const logs: string[] = [];
  let clock = '2026-12-05T10:00:00Z';
  const deps: ExporterDeps = {
    spec: () => spec, keys: () => keyDir([['k1', 1, null, key]]), view: () => view(), server, mirror: () => server.events,
    repo: new LedgerRepo(clone, { identity: { name: 'export', email: 'export@example.invalid' }, timeoutMs: 15_000 }),
    now: () => clock, reconciledThrough: () => 0, log: m => logs.push(m), ...o,
  };
  const add = (bodies: Body[]) => void server.events.push(...sealed(key, bodies, server.events));
  return { key, server, origin, deps, logs, exporter: new Exporter(deps), add, at: (t: string) => (clock = t) };
}

// --- the branch ---------------------------------------------------------------------------------

describe('the ledger branch (rows 69, 73, 77, 80)', () => {
  it('HEAD.json\'s reconciled_through is what the reconciler gives: its last commit of main (koine/0.3/A05/T01 inventory no 16)', LIMIT, async () => {
    let through: string | undefined = 'c0ffee'.padEnd(40, '0');
    const asked: number[] = [];
    const s = setup({ reconciledThrough: seq => (asked.push(seq), through) });
    s.add([notice('koine#1')]);
    expect((await s.exporter.tick()).state).toBe('exported');
    expect(JSON.parse(show(s.origin, 'HEAD.json'))).toMatchObject({ seq: 1, reconciled_through: 'c0ffee'.padEnd(40, '0') });
    // while the reconciler rebuilds a lost state it does not know (undefined): the last value stays (N1, V3)
    through = undefined;
    s.add([notice('koine#2')]);
    s.at('2026-12-05T10:00:20Z');
    expect((await s.exporter.tick()).state).toBe('exported');
    expect(JSON.parse(show(s.origin, 'HEAD.json'))).toMatchObject({ seq: 2, reconciled_through: 'c0ffee'.padEnd(40, '0') });
    expect(asked).toEqual([1, 2]);
  });
  it('a tick with new events is one commit: the JSONL lines are the events\' JCS text, HEAD.json names the head', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2'), notice('koine#3')]);
    expect((await s.exporter.tick()).state).toBe('exported');
    expect(git(s.origin, 'rev-list', '--count', 'ledger').trim()).toBe('1');
    expect(show(s.origin, 'events/2026-12-05.jsonl')).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
    expect(show(s.origin, 'HEAD.json')).toBe(`${jcs({ seq: 3, hash: s.server.events[2].hash, reconciled_through: 0, exported_at: '2026-12-05T10:00:00Z' })}\n`);
    expect((await s.exporter.tick()).state).toBe('idle'); // nothing new: no commit
    expect(git(s.origin, 'rev-list', '--count', 'ledger').trim()).toBe('1');
    s.add([notice('koine#4'), notice('koine#5')]);
    s.at('2026-12-05T10:00:20Z');
    expect((await s.exporter.tick()).head.seq).toBe(5);
    expect(git(s.origin, 'rev-list', '--count', 'ledger').trim()).toBe('2');
    // Only appended: the first three lines are as they were.
    expect(show(s.origin, 'events/2026-12-05.jsonl')).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
    expect(JSON.parse(show(s.origin, 'HEAD.json'))).toMatchObject({ seq: 5, exported_at: '2026-12-05T10:00:20Z' });
    expect(git(s.origin, 'log', '-1', '--format=%s|%an|%at', 'ledger').trim()).toBe(`ledger: export seq 4-5|export|${Date.parse('2026-12-05T10:00:20Z') / 1000}`);
  });
  it('a new UTC day starts a new file: the files in name order, their lines in order, are the events in seq order', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1')]);
    s.at('2026-12-05T23:59:50Z');
    await s.exporter.tick();
    s.add([notice('koine#2', { at: '2026-12-05T23:59:59Z' })]);
    s.at('2026-12-06T00:00:10Z');
    await s.exporter.tick();
    const files = git(s.origin, 'ls-tree', '--name-only', 'ledger', 'events/').trim().split('\n');
    expect(files).toEqual(['events/2026-12-05.jsonl', 'events/2026-12-06.jsonl']);
    expect(files.map(f => show(s.origin, f)).join('')).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
  });
  it('pushes refs/heads/ledger only, as a fast-forward: main, the tag and the other branch stay; a push that is not one is refused', LIMIT, async () => {
    const s = setup();
    const before = refs(s.origin);
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const after = refs(s.origin).split('\n').filter(l => !l.startsWith('refs/heads/ledger '));
    expect(after.join('\n').trimEnd()).toBe(before.trimEnd());
    const repo = new LedgerRepo(path.join(path.dirname(s.origin), 'export'), { identity: { name: 'x', email: 'x@example.invalid' } });
    const orphan = await repo.commit(null, new Map([['HEAD.json', '{}\n']]), 'not a fast-forward', '2026-12-05T10:00:00Z');
    expect(await repo.push(orphan)).toBe('rejected');
    expect(JSON.parse(show(s.origin, 'HEAD.json')).seq).toBe(1);
  });
  it('a refused push raises an alarm and pauses the export', LIMIT, async () => {
    const s = setup();
    s.deps.repo.push = async () => 'rejected';
    s.add([notice('koine#1')]);
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ state: 'paused', alarm: { code: 'push-rejected' } });
    s.add([notice('koine#2')]);
    expect((await s.exporter.tick()).state).toBe('paused');
    expect(s.logs.filter(l => l.includes('ALARM push-rejected'))).toHaveLength(1);
  });
  it('the branch starts without a parent and holds no .github/; main\'s workflows run on pushes to main only (row 80)', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    expect(git(s.origin, 'rev-list', '--max-parents=0', 'ledger').trim()).toBe(git(s.origin, 'rev-parse', 'ledger').trim());
    expect(git(s.origin, 'ls-tree', '--name-only', 'ledger').trim().split('\n').sort()).toEqual(['HEAD.json', 'events', 'snapshot']);
    const flows = readdirSync(path.join(ROOT, '.github', 'workflows')).filter(f => /\.ya?ml$/.test(f));
    expect(flows.length).toBeGreaterThan(0);
    for (const f of flows) {
      // The top-level `on:` block, read as lines (YAML is parsed only in parse/): its triggers are the
      // keys indented by two spaces; a `push` has `branches: [main]` right under it.
      const lines = readFileSync(path.join(ROOT, '.github', 'workflows', f), 'utf8').split('\n');
      const at = lines.indexOf('on:');
      expect(at, f).toBeGreaterThan(-1);
      const block = lines.slice(at + 1, lines.findIndex((l, i) => i > at && /^[^\s#]/.test(l)));
      const triggers = block.filter(l => /^ {2}[a-z_]+:/.test(l)).map(l => l.trim().split(':')[0]);
      expect(triggers, f).not.toContain('create');
      const push = block.findIndex(l => l === '  push:');
      if (push !== -1) expect(block[push + 1], f).toBe('    branches: [main]');
    }
  });
  it('a branch that does not load (a line that is not its JCS text) pauses the export', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    // Someone rewrites the line with spaces and pushes it as a fast-forward.
    const work = path.join(path.dirname(s.origin), 'w');
    execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
    writeFileSync(path.join(work, 'events', '2026-12-05.jsonl'), `${JSON.stringify(s.server.events[0], null, 1).replace(/\n/g, '')}\n`);
    git(work, 'commit', '-qam', 'edit');
    git(work, 'push', '-q', 'origin', 'ledger');
    s.add([notice('koine#2')]);
    expect(await s.exporter.tick()).toMatchObject({ state: 'paused', alarm: { code: 'branch' } });
  });
  it('a clock set back across midnight appends to the last file, so names stay in seq order and the branch loads (review M1)', LIMIT, async () => {
    const s = setup();
    s.at('2026-12-06T00:00:10Z');
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    s.at('2026-12-05T23:59:50Z');
    s.add([notice('koine#2')]);
    await s.exporter.tick();
    expect(git(s.origin, 'ls-tree', '--name-only', 'ledger', 'events/').trim()).toBe('events/2026-12-06.jsonl');
    s.add([notice('koine#3')]);
    expect(await new Exporter({ ...s.deps }).tick()).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect(show(s.origin, 'events/2026-12-06.jsonl')).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
  });
  it('a branch whose file names are out of seq order still loads: the events are taken in seq order (review M1)', LIMIT, async () => {
    const s = setup();
    s.at('2026-12-06T00:00:10Z');
    s.add([notice('koine#1'), notice('koine#2')]);
    s.deps.mirror = () => s.server.events.slice(0, 1);
    const one = new Exporter({ ...s.deps });
    await one.tick();
    // As an export before the fix would have left it: seq 2 in a file named for the day before.
    const work = path.join(path.dirname(s.origin), 'w');
    execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
    writeFileSync(path.join(work, 'events', '2026-12-05.jsonl'), `${jcs(s.server.events[1])}\n`);
    writeFileSync(path.join(work, 'HEAD.json'), `${jcs({ seq: 2, hash: s.server.events[1].hash, reconciled_through: 0, exported_at: '2026-12-05T23:59:50Z' })}\n`);
    git(work, 'add', '-A');
    git(work, 'commit', '-qm', 'seq 2 under an earlier name');
    git(work, 'push', '-q', 'origin', 'ledger');
    s.deps.mirror = () => s.server.events;
    s.add([notice('koine#3')]);
    expect(await new Exporter({ ...s.deps }).tick()).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect(await new Exporter({ ...s.deps }).tick()).toMatchObject({ state: 'idle', head: { seq: 3 } });
  });
  it('anything on the branch the export does not write pauses it: a pushed .github/ is not carried on (review M2)', LIMIT, async () => {
    for (const [file, text] of [['.github/workflows/x.yml', 'on: push\n'], ['snapshot/koine-0.3/other.tsv', 'a\n'], ['README.md', '# x\n']]) {
      const s = setup();
      s.add([notice('koine#1')]);
      await s.exporter.tick();
      const work = path.join(path.dirname(s.origin), 'w');
      execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
      mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
      writeFileSync(path.join(work, file), text);
      git(work, 'add', '-A');
      git(work, 'commit', '-qm', 'add a file');
      git(work, 'push', '-q', 'origin', 'ledger');
      s.add([notice('koine#2')]);
      const st = await s.exporter.tick();
      expect(st, file).toMatchObject({ state: 'paused', head: { seq: 1 }, alarm: { code: 'branch', reason: expect.stringContaining(JSON.stringify(file)) } });
      expect(JSON.parse(show(s.origin, 'HEAD.json')).seq).toBe(1);
    }
    expect(strayPath('HEAD.json', '100644')).toBeUndefined();
    expect(strayPath('events/2026-12-05.jsonl', '100644')).toBeUndefined();
    for (const f of ['tasks.tsv', 'decisions.tsv', 'leases.tsv', 'notices.tsv', 'slots.tsv', 'status.md']) expect(strayPath(`snapshot/koine-0.3/${f}`, '100644')).toBeUndefined();
    expect(strayPath('events/2026-12-05.jsonl', '120000')).toMatch(/mode 120000/);
    expect(strayPath('events/x.jsonl', '100644')).toMatch(/not a file the export writes/);
    expect(strayPath('snapshot/koine/tasks.tsv', '100644')).toMatch(/not a file the export writes/);
  });
  it('a line of an events file that is not one JSON object in its JCS text pauses the export (verification R3-L2)', LIMIT, async () => {
    for (const bad of ['null', '1.5', '[]', '{"seq":1.5}', '"x"']) {
      const s = setup();
      s.add([notice('koine#1')]);
      await s.exporter.tick();
      const work = path.join(path.dirname(s.origin), 'w');
      execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
      writeFileSync(path.join(work, 'events', '2026-12-05.jsonl'), `${show(s.origin, 'events/2026-12-05.jsonl')}${bad}\n`);
      git(work, 'commit', '-qam', 'a bad line');
      git(work, 'push', '-q', 'origin', 'ledger');
      s.add([notice('koine#2')]);
      expect(await s.exporter.tick(), bad).toMatchObject({ state: 'paused', head: { seq: 1 }, alarm: { code: 'branch', reason: expect.stringMatching(/line 2 is not/) } });
    }
  });
  it('snapshot files this export does not write are taken out at the next batch, with an alarm (verification R3-L1)', LIMIT, async () => {
    for (const file of ['snapshot/koine-0.3/status.md', 'snapshot/koine-0.3/tasks.tsv', 'snapshot/koine-0.3/slots.tsv', 'snapshot/kyto-9.9/tasks.tsv']) {
      const s = setup({ view: () => view({ planTasks: () => undefined }) });
      s.add([notice('koine#1')]);
      await s.exporter.tick();
      const work = path.join(path.dirname(s.origin), 'w');
      execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
      mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
      writeFileSync(path.join(work, file), '# made up, authoritative-looking\n');
      git(work, 'add', '-A');
      git(work, 'commit', '-qm', 'a snapshot the export does not write');
      git(work, 'push', '-q', 'origin', 'ledger');
      s.add([notice('koine#2')]);
      const st = await s.exporter.tick();
      expect(st, file).toMatchObject({ state: 'exported', head: { seq: 2 }, alarm: { code: 'snapshot-removed', reason: expect.stringContaining(JSON.stringify(file)) } });
      expect(git(s.origin, 'ls-tree', '-r', '--name-only', 'ledger').trim().split('\n'), file).not.toContain(file);
      expect(s.logs.some(l => l.startsWith('ledger exporter: ALARM snapshot-removed: '))).toBe(true);
      s.add([notice('koine#3')]);
      expect((await s.exporter.tick()).alarm, file).toBeUndefined();
    }
  });
  it('after a project moves to its next stage, the old stage\'s files keep their last content, without an alarm; after a restart too, with or without the record', LIMIT, async () => {
    const store = new Store(tmp());
    let stage = '0.3';
    const stageView = () => view({ stages: new Map([['koine', stage]]), planTasks: (_p, st) => (st === '0.3' ? [A] : []) });
    const s = setup({ view: stageView, written: { load: () => store.exportWritten(), save: w => store.saveExportWritten(w) } });
    s.add([{ type: 'decision.open', subject: 'OD-D251', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } }, notice('koine#1')]);
    await s.exporter.tick();
    const files = (dir: string) => git(s.origin, 'ls-tree', '-r', '--name-only', 'ledger', `snapshot/${dir}/`).trim().split('\n').filter(Boolean);
    const old = Object.fromEntries(files('koine-0.3').map(f => [f, show(s.origin, f)]));
    expect(Object.keys(old)).toEqual(['snapshot/koine-0.3/decisions.tsv', 'snapshot/koine-0.3/leases.tsv', 'snapshot/koine-0.3/notices.tsv', 'snapshot/koine-0.3/tasks.tsv']);
    expect(Object.keys(store.exportWritten()!)).toEqual(Object.keys(old));
    stage = '0.4';
    s.add([notice('koine#2')]);
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect(st.alarm).toBeUndefined();
    expect(Object.fromEntries(files('koine-0.3').map(f => [f, show(s.origin, f)]))).toEqual(old);
    expect(files('koine-0.4')).toEqual(['snapshot/koine-0.4/decisions.tsv', 'snapshot/koine-0.4/leases.tsv', 'snapshot/koine-0.4/notices.tsv', 'snapshot/koine-0.4/tasks.tsv']);
    expect(show(s.origin, 'snapshot/koine-0.4/notices.tsv')).toContain('koine#2');
    expect(s.logs.filter(l => l.includes('ALARM'))).toEqual([]);
    // A restart reads the record: the next batch raises nothing either.
    s.add([notice('koine#3')]);
    const again = new Exporter({ ...s.deps });
    expect((await again.tick()).alarm).toBeUndefined();
    expect(Object.fromEntries(files('koine-0.3').map(f => [f, show(s.origin, f)]))).toEqual(old);
    // Without the record (a new installation): the files on the branch are taken as the export's own, said once in the log.
    s.add([notice('koine#4')]);
    const fresh = new Exporter({ ...s.deps, written: undefined });
    expect((await fresh.tick()).alarm).toBeUndefined();
    expect(s.logs.filter(l => l.includes('no record of the snapshot files this export wrote'))).toHaveLength(1);
    expect(files('koine-0.3')).toEqual(Object.keys(old));
    expect(s.logs.filter(l => l.includes('ALARM'))).toEqual([]);
  });
  it('DD-368: the mirror imports the page of a project\'s next stage before the agent reads the change: the directory of the stage left is not written, and keeps its last content; the next stage\'s is, once the agent has it (koine/0.4/A05/T01)', LIMIT, async () => {
    let stage = '0.2';
    const s = setup({ view: () => view({
      stages: new Map([['koine', '0.3'], ['kalyx', stage]]), planTasks: (p, st) => (p === 'koine' && st === '0.3' ? [A] : []),
      findings: (p, i) => findingRows(spec, i.group, p), render: exportRenderer(() => ({ spec, names: t => table.names(t) })),
    }) });
    const kalyx = () => {
      const files = git(s.origin, 'ls-tree', '-r', '--name-only', 'ledger', 'snapshot/').trim().split('\n').filter(f => f.startsWith('snapshot/kalyx-'));
      return Object.fromEntries(files.map(f => [f, show(s.origin, f)]));
    };
    const old = [milestoneRow('kalyx/0.2/F00'), taskRow('kalyx/0.2/F00/T00'), findingRow('CD-5', 'kalyx/0.2')];
    s.add(old);
    await s.exporter.tick();
    const before = kalyx();
    expect(Object.keys(before)).toEqual(['decisions', 'findings', 'leases', 'notices'].map(f => `snapshot/kalyx-0.2/${f}.tsv`).concat('snapshot/kalyx-0.2/status.md', 'snapshot/kalyx-0.2/tasks.tsv'));
    // the mirror at the merge of the stage change: the rows of the 0.3 page, then those it no longer has taken out, in two exports
    const note = "snapshot/kalyx-0.2: the ledger holds the rows of kalyx's 0.3 page, not of its current stage's; not written";
    s.add([milestoneRow('kalyx/0.3/F00'), taskRow('kalyx/0.3/F00/T00'), findingRow('CD-9', 'kalyx/0.3'), notice('koine#1')]);
    const during = await s.exporter.tick();
    expect.soft([during.state, during.alarm, during.notes?.filter(n => n.includes('kalyx'))]).toEqual(['exported', undefined, [note]]);
    expect.soft(kalyx()).toEqual(before);
    expect.soft(show(s.origin, 'snapshot/koine-0.3/notices.tsv')).toContain('koine#1'); // another project's are written
    s.add(old.map(b => ({ ...b, payload: { ...b.payload, value: { ...(b.payload.value as object), removed: true } } })));
    expect.soft((await s.exporter.tick()).notes?.filter(n => n.includes('kalyx'))).toEqual([note]);
    expect.soft(kalyx()).toEqual(before);
    // the agent reads main's new stage
    stage = '0.3';
    s.add([notice('koine#2')]);
    const after = await s.exporter.tick();
    expect.soft([after.alarm, after.notes?.filter(n => n.includes('kalyx'))]).toEqual([undefined, []]);
    const now = kalyx();
    expect(Object.fromEntries(Object.entries(now).filter(([f]) => f.startsWith('snapshot/kalyx-0.2/')))).toEqual(before);
    expect(now['snapshot/kalyx-0.3/findings.tsv']).toContain('CD-9\t');
    expect(now['snapshot/kalyx-0.3/status.md']).toContain('| kalyx/0.3/F00 |');
  });
  it('a file of the export\'s old stage changed by someone else is taken out, with the alarm', LIMIT, async () => {
    let stage = '0.3';
    const s = setup({ view: () => view({ stages: new Map([['koine', stage]]), planTasks: () => [] }) });
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    stage = '0.4';
    s.add([notice('koine#2')]);
    await s.exporter.tick();
    const work = path.join(path.dirname(s.origin), 'w');
    execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
    writeFileSync(path.join(work, 'snapshot', 'koine-0.3', 'notices.tsv'), 'seq\tkind\tabout\tto\tacked\n9\tconsult\tmade up\tkalyx\t-\n');
    git(work, 'commit', '-qam', 'change an old snapshot');
    git(work, 'push', '-q', 'origin', 'ledger');
    s.add([notice('koine#3')]);
    expect(await s.exporter.tick()).toMatchObject({ state: 'exported', alarm: { code: 'snapshot-removed', reason: expect.stringContaining('"snapshot/koine-0.3/notices.tsv"') } });
    expect(git(s.origin, 'ls-tree', '-r', '--name-only', 'ledger').trim().split('\n')).toContain('snapshot/koine-0.3/decisions.tsv');
    expect(git(s.origin, 'ls-tree', '-r', '--name-only', 'ledger').trim().split('\n')).not.toContain('snapshot/koine-0.3/notices.tsv');
  });
  it('a table the export stops writing keeps its last content, without an alarm (a column main added that it does not know)', LIMIT, async () => {
    let columns = COLUMNS.T59;
    const s = setup({ view: () => view({ columns: t => (t === 'T59' ? columns : COLUMNS[t]) }) });
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const before = show(s.origin, 'snapshot/koine-0.3/notices.tsv');
    columns = [...COLUMNS.T59, 'channel'];
    s.add([notice('koine#2')]);
    const st = await s.exporter.tick();
    expect(st.alarm).toBeUndefined();
    expect(st.notes).toContain("snapshot/koine-0.3/notices.tsv: the export does not know T59's column channel; not written");
    expect(show(s.origin, 'snapshot/koine-0.3/notices.tsv')).toBe(before);
  });
  it('a HEAD.json that is not JSON pauses the export, as a branch that does not load (review L1)', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const work = path.join(path.dirname(s.origin), 'w');
    execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
    writeFileSync(path.join(work, 'HEAD.json'), '{seq: 1}\n');
    git(work, 'commit', '-qam', 'break HEAD.json');
    git(work, 'push', '-q', 'origin', 'ledger');
    s.add([notice('koine#2')]);
    expect(await s.exporter.tick()).toMatchObject({ state: 'paused', alarm: { code: 'branch', reason: 'HEAD.json is not JSON' } });
  });
});

// --- a read of git that fails ---------------------------------------------------------------------

describe('a file of the branch git lists and does not read, and what else holds the export (koine/0.3/A05/T09 D1 (iv), D2, D3; DD-456)', () => {
  const DAY = 'events/2026-12-05.jsonl';
  const tipOf = (origin: string) => git(origin, 'rev-parse', 'ledger').trim();
  /** The object of `rev` at the branch's tip, out of the export's clone. */
  const hidden = (s: ReturnType<typeof setup>, rev: string) => hideObject(s.deps.repo.dir, `${tipOf(s.origin)}${rev}`);
  const files = (origin: string) => git(origin, 'ls-tree', '-r', 'ledger', 'events/', 'snapshot/');
  const gitAlarm = (reason: unknown) => ({ state: 'held', alarm: { code: 'git', reason } });

  it('the day\'s events file: nothing is written or pushed, an alarm `git` with the path, logged once; the file back, the branch holds what it would without the failure', LIMIT, async () => {
    let saved: Record<string, string> | undefined;
    const s = setup({ written: { load: () => undefined, save: w => (saved = { ...w }) } });
    const other = remote();
    const good = new Exporter({ ...s.deps, written: undefined, repo: new LedgerRepo(other.clone, { identity: { name: 'export', email: 'export@example.invalid' } }) });
    s.add([notice('koine#1'), notice('koine#2')]);
    await s.exporter.tick();
    await good.tick();
    const tip = tipOf(s.origin);
    const wrote = { ...saved };
    const h = hidden(s, `:${DAY}`);
    s.add([notice('koine#3')]);
    s.at('2026-12-05T10:00:20Z');
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ ...gitAlarm(expect.stringContaining(`${DAY} at ${tip.slice(0, 8)} does not read: git cat-file exited 128: `)), head: { seq: 2 } });
    expect(st.alarm!.reason).toContain(h.id);
    expect(st).not.toHaveProperty('reason');
    s.at('2026-12-05T10:00:40Z');
    expect(await s.exporter.tick()).toEqual(st); // the same alarm, raised once
    expect(s.logs.filter(l => l.includes('ALARM'))).toEqual([expect.stringMatching(/^ledger exporter: ALARM git: ".*"; held, tried again$/)]);
    expect([tipOf(s.origin), saved]).toEqual([tip, wrote]);
    h.back();
    s.at('2026-12-05T10:01:00Z');
    const after = await s.exporter.tick();
    expect(after).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect(after).not.toHaveProperty('alarm');
    await good.tick();
    expect(files(s.origin)).toBe(files(other.origin));
    expect(show(s.origin, DAY)).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
  });
  it('the tree of the branch\'s tip: an alarm `git` of a new exporter and of the running one, gone once it reads', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const h = hidden(s, '^{tree}');
    s.add([notice('koine#2')]);
    s.at('2026-12-05T10:00:20Z');
    const fresh = new Exporter({ ...s.deps });
    for (const e of [fresh, s.exporter]) expect(await e.tick()).toMatchObject(gitAlarm(expect.stringMatching(/git ls-tree exited 128: /)));
    h.back();
    s.at('2026-12-05T10:00:40Z');
    expect((await fresh.tick()).alarm).toBeUndefined();
    const st = await s.exporter.tick(); // the other one's batch, nothing new to write
    expect(st).toMatchObject({ state: 'idle', head: { seq: 2 } });
    expect(st).not.toHaveProperty('alarm');
  });
  it('the day\'s events file or HEAD.json when the branch is loaded: an alarm `git`, no `branch`; the file back, a round with nothing new clears it', LIMIT, async () => {
    for (const file of [DAY, 'HEAD.json']) {
      const s = setup();
      s.add([notice('koine#1'), notice('koine#2')]);
      await s.exporter.tick();
      const h = hidden(s, `:${file}`);
      const fresh = new Exporter({ ...s.deps });
      const st = await fresh.tick();
      expect(st, file).toMatchObject(gitAlarm(expect.stringContaining(`${file} at ${tipOf(s.origin).slice(0, 8)} does not read: `)));
      expect(st.alarm!.reason).toContain(h.id);
      h.back();
      s.at('2026-12-05T10:00:20Z');
      const after = await fresh.tick();
      expect(after, file).toMatchObject({ state: 'idle', head: { seq: 2 } });
      expect(after, file).not.toHaveProperty('alarm');
    }
  });
  it('the last HEAD.json while the reconciler rebuilds its state: an alarm `git`, no `reconciled_through` of 0', LIMIT, async () => {
    const c = 'c0ffee'.padEnd(40, '0');
    let through: string | undefined = c;
    const s = setup({ reconciledThrough: () => through });
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    through = undefined;
    const h = hidden(s, ':HEAD.json');
    s.add([notice('koine#2')]);
    s.at('2026-12-05T10:00:20Z');
    expect(await s.exporter.tick()).toMatchObject(gitAlarm(expect.stringContaining('HEAD.json at ')));
    expect(JSON.parse(show(s.origin, 'HEAD.json'))).toMatchObject({ seq: 1, reconciled_through: c });
    h.back();
    s.at('2026-12-05T10:00:40Z');
    expect((await s.exporter.tick()).state).toBe('exported');
    expect(JSON.parse(show(s.origin, 'HEAD.json'))).toMatchObject({ seq: 2, reconciled_through: c });
  });
  it('the remote not reached, the server not reached, the mirror behind the branch: held with the reason in the status and no alarm; the reason goes when it is not held', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2')]);
    await s.exporter.tick();
    const holds = async (e: Exporter, reason: RegExp) => {
      const st = await e.tick();
      expect(st).toMatchObject({ state: 'held', reason: expect.stringMatching(reason) });
      expect(st).not.toHaveProperty('alarm');
    };
    const goes = async (e: Exporter, state: string) => {
      const st = await e.tick();
      expect(st.state).toBe(state);
      expect(st).not.toHaveProperty('reason');
    };
    // git ls-remote fails: the remote is away
    s.add([notice('koine#3')]);
    renameSync(s.origin, `${s.origin}.away`);
    await holds(s.exporter, /^git ls-remote exited 128: /);
    renameSync(`${s.origin}.away`, s.origin);
    s.server.online = false;
    await holds(s.exporter, /^the server is unreachable: offline$/);
    s.server.online = true;
    await goes(s.exporter, 'exported');
    // the agent's mirror behind the branch
    let mirror = s.server.events.slice(0, 1);
    const e = new Exporter({ ...s.deps, mirror: () => mirror });
    await holds(e, /^the agent's mirror \(seq 1\) is behind the ledger branch \(seq 3\); waiting for it$/);
    mirror = s.server.events;
    await goes(e, 'idle');
    expect(s.logs.filter(l => l.includes('ALARM'))).toEqual([]);
    expect(show(s.origin, 'HEAD.json')).not.toContain('reason');
  });
  it('git\'s alarm stands while the remote is away, the reason beside it; an alarm of snapshots taken out comes back after it, until the next batch', LIMIT, async () => {
    const s = setup({ remoteEveryMs: 0 });
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const work = path.join(path.dirname(s.origin), 'w');
    execFileSync('git', ['clone', '-q', '-b', 'ledger', s.origin, work], { env: GIT_ENV });
    mkdirSync(path.join(work, 'snapshot/kyto-9.9'), { recursive: true });
    writeFileSync(path.join(work, 'snapshot/kyto-9.9/tasks.tsv'), '# made up\n');
    git(work, 'add', '-A');
    git(work, 'commit', '-qm', 'a snapshot the export does not write');
    git(work, 'push', '-q', 'origin', 'ledger');
    s.add([notice('koine#2')]);
    const removed = (await s.exporter.tick()).alarm;
    expect(removed).toMatchObject({ code: 'snapshot-removed' });
    const run = s.deps.repo.run.bind(s.deps.repo);
    s.deps.repo.run = (args, o) => run(args[0] === 'rev-parse' ? ['rev-parse', '--verify', 'no-such-ref'] : args, o);
    expect(await s.exporter.tick()).toMatchObject(gitAlarm(expect.stringMatching(/^git rev-parse exited 128: /)));
    renameSync(s.origin, `${s.origin}.away`);
    expect(await s.exporter.tick()).toMatchObject({ state: 'held', alarm: { code: 'git' }, reason: expect.stringMatching(/^git ls-remote exited 128: /) });
    renameSync(`${s.origin}.away`, s.origin);
    s.deps.repo.run = run;
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ state: 'idle', alarm: removed });
    expect(st).not.toHaveProperty('reason');
    s.add([notice('koine#3')]);
    expect(await s.exporter.tick()).not.toHaveProperty('alarm');
  });
  it('the clone\'s own ref not moved after a push: the batch is on the branch, and the next one follows it', LIMIT, async () => {
    const s = setup();
    const run = s.deps.repo.run.bind(s.deps.repo);
    let failed = 0;
    s.deps.repo.run = (args, o) => (args[0] === 'update-ref' && failed++ === 0 ? run(['update-ref', 'refs/remotes/origin/ledger', 'no-such-commit'], o) : run(args, o));
    s.add([notice('koine#1')]);
    expect(await s.exporter.tick()).toMatchObject({ state: 'exported', head: { seq: 1 } });
    s.add([notice('koine#2')]);
    s.at('2026-12-05T10:00:20Z');
    expect(await s.exporter.tick()).toMatchObject({ state: 'exported', head: { seq: 2 } });
    expect(failed).toBe(2);
    expect(git(s.origin, 'rev-list', '--count', 'ledger').trim()).toBe('2');
    expect(show(s.origin, DAY)).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
  });
});

// --- verified before it leaves --------------------------------------------------------------------

describe('the record of what the export wrote is not saved (koine/0.3/A05/T10 D1 (viii), D4; DD-470)', () => {
  const seqs = (origin: string) => show(origin, 'events/2026-12-05.jsonl').trim().split('\n').map(l => (JSON.parse(l) as LedgerEvent).seq);
  /** An export whose record is kept in memory, `fail` telling how many of the next saves throw. */
  function withRecord() {
    const o = { fail: 0, kept: undefined as Record<string, string> | undefined, saves: 0 };
    const s = setup({
      written: {
        load: () => o.kept,
        save: w => {
          o.saves++;
          if (o.fail > 0) {
            o.fail--;
            throw new Error('ENOSPC: no space left on device, write');
          }
          o.kept = { ...w };
        },
      },
    });
    /** The snapshot files on the branch, path → blob id, as the record should hold them. */
    const onBranch = () => Object.fromEntries(git(s.origin, 'ls-tree', '-r', 'ledger', 'snapshot/').trim().split('\n').map(l => [l.split('\t')[1], l.split(/[ \t]/)[2]]));
    return { ...s, o, onBranch };
  }
  const WHY = 'ENOSPC: no space left on device, write';

  it('the save fails once after a push: the batch counts as exported, the next one holds only the events after it, and a new process loads the branch', LIMIT, async () => {
    const s = withRecord();
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    s.add([notice('koine#2')]);
    s.o.fail = 1;
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ state: 'exported', head: { seq: 2, hash: s.server.events[1].hash }, unsaved: WHY });
    expect([st.alarm, st.reason]).toEqual([undefined, undefined]);
    s.add([notice('koine#3')]);
    const next = await s.exporter.tick();
    expect(next).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect('unsaved' in next).toBe(false);
    expect(show(s.origin, 'events/2026-12-05.jsonl')).toBe(s.server.events.map(e => `${jcs(e)}\n`).join(''));
    expect(git(s.origin, 'log', '--reverse', '--format=%s', 'ledger').trim().split('\n')).toEqual(['ledger: export seq 1-1', 'ledger: export seq 2-2', 'ledger: export seq 3-3']);
    expect(s.o.kept).toEqual(s.onBranch());
    const again = await new Exporter(s.deps).tick();
    expect([again.state, again.head.seq, again.alarm]).toEqual(['idle', 3, undefined]);
    // the log says it once, and that it is saved again
    expect(s.logs.filter(l => l.includes('the record of the snapshot files'))).toEqual([
      `ledger exporter: the record of the snapshot files it wrote is not saved: ${JSON.stringify(WHY)}; the export goes on, and saves it again at each tick`, 'ledger exporter: the record of the snapshot files it wrote is saved again',
    ]);
    expect(s.logs.filter(l => l.includes('ALARM') || l.includes('failed'))).toEqual([]);
  });

  it('nothing new after it: the save is tried again at each tick and in the status until it is made; nothing is written twice', LIMIT, async () => {
    const s = withRecord();
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    s.add([notice('koine#2')]);
    s.o.fail = 3;
    expect(await s.exporter.tick()).toMatchObject({ state: 'exported', unsaved: WHY });
    for (const left of [1, 0]) {
      expect(await s.exporter.tick()).toMatchObject({ state: 'idle', head: { seq: 2 }, unsaved: WHY });
      expect(s.o.fail).toBe(left);
    }
    const st = await s.exporter.tick();
    expect([st.state, 'unsaved' in st, s.o.kept]).toEqual(['idle', false, s.onBranch()]);
    const saves = s.o.saves;
    await s.exporter.tick();
    expect([s.o.saves, seqs(s.origin), s.logs.filter(l => l.includes('is not saved')).length]).toEqual([saves, [1, 2], 1]);
    expect((await new Exporter(s.deps).tick()).state).toBe('idle');
  });

  it('a new process before it is saved reads the older record: the next batch records what is written, with no alarm; a file written since and no more is taken out, with the alarm snapshot-removed', LIMIT, async () => {
    for (const moves of [false, true]) {
      const s = withRecord();
      let stage = '0.3';
      s.deps.view = () => view({ stages: new Map([['koine', stage]]), planTasks: () => [] });
      s.add([notice('koine#1')]);
      await s.exporter.tick();
      s.add([notice('koine#2')]);
      s.o.fail = 1;
      expect((await s.exporter.tick()).unsaved).toBe(WHY);
      if (moves) stage = '0.4';
      s.add([notice('koine#3')]);
      const st = await new Exporter(s.deps).tick();
      expect([st.state, st.head.seq, seqs(s.origin)]).toEqual(['exported', 3, [1, 2, 3]]);
      if (moves) expect(st.alarm).toMatchObject({ code: 'snapshot-removed', reason: 'the ledger branch held snapshot files this export did not write: "snapshot/koine-0.3/notices.tsv"' });
      else expect(st.alarm).toBeUndefined();
      expect(s.o.kept).toEqual(s.onBranch());
    }
  });

  it('kept: every save made, the branch is what it was before the fix (written to T10_COMPARE_OUT when it is set)', LIMIT, async () => {
    // one key and one numbering of the ids, so that two runs give the same events
    const key = createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), Buffer.alloc(32, 7)]), format: 'der', type: 'pkcs8' });
    n = 900_000;
    const o = { kept: undefined as Record<string, string> | undefined };
    let stage = '0.3';
    const s = setup({ key, written: { load: () => o.kept, save: w => (o.kept = { ...w }) }, view: () => view({ stages: new Map([['koine', stage]]) }), reconciledThrough: seq => 'c'.repeat(39) + String(seq) });
    const states: unknown[] = [];
    for (const [i, at] of ['2026-12-05T10:00:00Z', '2026-12-05T23:59:50Z', '2026-12-06T00:00:10Z', '2026-12-06T09:00:00Z'].entries()) {
      if (i === 2) stage = '0.4';
      s.add([notice(`koine#${i}`), { type: 'decision.open', subject: `OD-D${251 + i}`, payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } }]);
      s.at(at);
      states.push(await s.exporter.tick());
    }
    states.push(await s.exporter.tick());
    const tree = Object.fromEntries(git(s.origin, 'ls-tree', '-r', '--name-only', 'ledger').trim().split('\n').map(f => [f, show(s.origin, f)]));
    if (process.env.T10_COMPARE_OUT) writeFileSync(process.env.T10_COMPARE_OUT, `${JSON.stringify({ states, tree, written: o.kept, commits: git(s.origin, 'log', '--format=%H %s', 'ledger').trim().split('\n') }, null, 1)}\n`);
    expect(Object.keys(tree).filter(f => f.startsWith('events/'))).toEqual(['events/2026-12-05.jsonl', 'events/2026-12-06.jsonl']);
    expect(states).toMatchObject([2, 4, 6, 8].map(seq => ({ state: 'exported', head: { seq } })).concat([{ state: 'idle', head: { seq: 8 } }]));
    expect((await new Exporter(s.deps).tick()).state).toBe('idle');
  });
});

describe('T61 on the branch (row 91; the plan change of 2026-12-05, DD-213)', () => {
  it('the export writes findings.tsv from the injected findings projection, and the branch check knows it: a restarted export loads the branch and goes on', LIMIT, async () => {
    const s = setup({ view: () => view({ findings: sampleFindings() }) });
    s.add([finding('DD-210'), finding('DD-9')]);
    expect(await s.exporter.tick()).toMatchObject({ state: 'exported', head: { seq: 2 } });
    expect(show(s.origin, 'snapshot/koine-0.3/findings.tsv')).toBe([
      COLUMNS.T61.join('\t'),
      ['DD-9', 'koine/0.3', '2026-12-05', '中', 'OPEN', 'koine/0.3/A05/T00 批 4', A, '-', '-', '-', '-', 'finding DD-9', 'koine/0.3/A03/T01', '2'].join('\t'),
      ['DD-210', 'koine/0.3', '2026-12-05', '中', 'OPEN', 'koine/0.3/A05/T00 批 4', A, '-', '-', '-', '-', 'finding DD-210', 'koine/0.3/A03/T01', '1'].join('\t'),
    ].join('\n') + '\n');
    expect(strayPath('snapshot/koine-0.3/findings.tsv', '100644')).toBeUndefined();
    expect(strayPath('snapshot/koine-0.3/finding.tsv', '100644')).toMatch(/is not a file the export writes/);
    s.add([finding('DD-211')]);
    expect(await new Exporter({ ...s.deps }).tick()).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect(show(s.origin, 'snapshot/koine-0.3/findings.tsv').trimEnd().split('\n').map(l => l.split('\t')[0])).toEqual(['id', 'DD-9', 'DD-210', 'DD-211']);
  });
  it('without the findings projection (until koine/0.3/A03/T01 wires it) the branch holds no findings.tsv, and the status says why', LIMIT, async () => {
    const s = setup();
    s.add([finding('DD-210')]);
    const st = await s.exporter.tick();
    expect(st.notes).toContain('snapshot/koine-0.3/findings.tsv: the findings projection is not wired; not written');
    expect(git(s.origin, 'ls-tree', '--name-only', 'ledger', 'snapshot/koine-0.3/').trim().split('\n')).not.toContain('snapshot/koine-0.3/findings.tsv');
  });
});

describe('how often the remote is read (batch 4; verification R3-L5 of batch 3)', () => {
  /** The git subcommands the export runs, from now on. */
  const counting = (repo: LedgerRepo) => {
    const calls: string[] = [];
    const run = repo.run.bind(repo);
    repo.run = (args, o) => (calls.push(args[0]), run(args, o));
    return calls;
  };
  it('with nothing new the remote is read only every 5 minutes, not at each tick; new events go at once; git fetches only when the remote moved', LIMIT, async () => {
    const s = setup();
    const calls = counting(s.deps.repo);
    s.add([notice('koine#1')]);
    expect((await s.exporter.tick()).state).toBe('exported');
    expect(calls.filter(c => c === 'ls-remote')).toHaveLength(1);
    calls.length = 0;
    for (const t of ['2026-12-05T10:00:10Z', '2026-12-05T10:04:59Z']) {
      s.at(t);
      expect((await s.exporter.tick()).state).toBe('idle');
    }
    expect(calls).toEqual([]);
    s.at('2026-12-05T10:05:01Z');
    expect((await s.exporter.tick()).state).toBe('idle');
    expect(calls).toEqual(['ls-remote', 'rev-parse']); // the remote is what the export pushed: no fetch
    // Someone else moves the remote (a commit with the same files): seen at the next read, which a new event brings at once.
    const tip = git(s.origin, 'rev-parse', 'ledger').trim();
    const moved = git(s.origin, 'commit-tree', `${tip}^{tree}`, '-p', tip, '-m', 'moved').trim();
    git(s.origin, 'update-ref', 'refs/heads/ledger', moved);
    calls.length = 0;
    s.at('2026-12-05T10:05:05Z');
    expect((await s.exporter.tick()).state).toBe('idle');
    expect(calls).toEqual([]);
    s.add([notice('koine#2')]);
    s.at('2026-12-05T10:05:06Z');
    expect(await s.exporter.tick()).toMatchObject({ state: 'exported', head: { seq: 2 } });
    expect(calls.filter(c => c === 'ls-remote' || c === 'fetch')).toEqual(['ls-remote', 'fetch']);
    expect(git(s.origin, 'rev-parse', 'ledger^').trim()).toBe(moved);
  });
  it('a held export reads the remote at each tick and is idle as soon as the mirror catches up (batch 4, review L2)', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2')]);
    await s.exporter.tick();
    // A restarted export whose mirror is behind the branch: held until it catches up.
    let mirror = s.server.events.slice(0, 1);
    const e = new Exporter({ ...s.deps, mirror: () => mirror });
    const calls = counting(s.deps.repo);
    expect((await e.tick()).state).toBe('held');
    s.at('2026-12-05T10:00:10Z');
    expect((await e.tick()).state).toBe('held');
    mirror = s.server.events;
    s.at('2026-12-05T10:00:20Z');
    expect(await e.tick()).toMatchObject({ state: 'idle', head: { seq: 2 } });
    expect(calls.filter(c => c === 'ls-remote')).toHaveLength(3);
  });
  it('the interval is the export\'s remoteEveryMs', LIMIT, async () => {
    const s = setup({ remoteEveryMs: 1000 });
    const calls = counting(s.deps.repo);
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    calls.length = 0;
    s.at('2026-12-05T10:00:02Z');
    await s.exporter.tick();
    expect(calls.filter(c => c === 'ls-remote')).toHaveLength(1);
  });
  it('a clock whose date is before the last events file\'s is said in the log, once', LIMIT, async () => {
    const s = setup();
    s.at('2026-12-06T00:00:10Z');
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    for (const [i, t] of ['2026-12-05T23:59:50Z', '2026-12-05T23:59:55Z'].entries()) {
      s.at(t);
      s.add([notice(`koine#${i + 2}`)]);
      expect((await s.exporter.tick()).state).toBe('exported');
    }
    expect(s.logs.filter(l => l.includes("the clock's date 2026-12-05 is before the last events file's (2026-12-06)"))).toHaveLength(1);
    expect(git(s.origin, 'ls-tree', '--name-only', 'ledger', 'events/').trim()).toBe('events/2026-12-06.jsonl');
  });
});

describe('verified before it leaves (rows 75, 76, 78)', () => {
  it('a forged signature is not exported: the events before it are; then an alarm, in the log and the status, and the export pauses', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2')]);
    const { privateKey: other } = generateKeyPairSync('ed25519');
    s.server.events.push(...sealed(other, [notice('koine#3')], s.server.events));
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ state: 'paused', head: { seq: 2 }, alarm: { code: 'signature', seq: 3 } });
    expect(JSON.parse(show(s.origin, 'HEAD.json')).seq).toBe(2);
    expect(s.logs.some(l => l.startsWith('ledger exporter: ALARM signature at seq 3: '))).toBe(true);
    s.add([notice('koine#4')]);
    expect((await s.exporter.tick()).head.seq).toBe(2);
  });
  it('a broken chain is not exported: a changed event no longer has its hash', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2')]);
    (s.server.events[1].payload as Record<string, unknown>).about = 'koine#9';
    expect(await s.exporter.tick()).toMatchObject({ state: 'paused', head: { seq: 1 }, alarm: { code: 'chain', seq: 2 } });
  });
  it('the chain checks: the next seq, prev and hash (unit)', () => {
    const { privateKey } = generateKeyPairSync('ed25519');
    const keys = keyDir([['k1', 1, null, privateKey]]);
    const evs = sealed(privateKey, [notice('a'), notice('b'), notice('c')]);
    expect(verifyRun(evs, { seq: 0, hash: ZERO_HASH }, keys, spec)).toEqual({ valid: evs });
    expect(verifyRun([evs[0], evs[2]], { seq: 0, hash: ZERO_HASH }, keys, spec).failure).toMatchObject({ seq: 2, code: 'chain' });
    expect(verifyRun(evs.slice(1), { seq: 1, hash: 'f'.repeat(64) }, keys, spec, replay(spec, evs.slice(0, 1))).failure).toMatchObject({ seq: 2, code: 'chain', reason: expect.stringMatching(/prev/) });
    expect(verifyRun([{ ...evs[0], sig: evs[1].sig }], { seq: 0, hash: ZERO_HASH }, keys, spec).failure).toMatchObject({ code: 'chain', reason: expect.stringMatching(/hash/) });
    const { sig: _s, ...unsigned } = evs[0];
    const noSig = { ...unsigned, hash: eventHash(unsigned) } as LedgerEvent;
    expect(verifyRun([noSig], { seq: 0, hash: ZERO_HASH }, keys, spec).failure).toMatchObject({ code: 'signature' });
  });
  it('an event that is not where it was signed for is not exported, however good its chain and signature; a trial\'s events are counted by themselves (koine/0.4/A02/T00)', LIMIT, async () => {
    const s = setup();
    const ask = (question: string, more = {}) => ({ type: 'decision.open', subject: 'OD-D01', payload: { question, options: ['a'], tasks: [], criteria: [], asked_by: 'x' }, ...more });
    s.add([ask('删不删旧的日志？'), notice('koine#1', { mode: 'shadow' }), notice('koine#1'), notice('koine#2', { mode: 'shadow' }), ask('删不删旧的证据？', { corrects: 1 })]);
    // An answer to the first form, which homelab puts after the correction that the agent never saw.
    const late = { ...body(notice('koine#3')), type: 'decision.answer', subject: 'OD-D01', payload: { answer: 'a', answered_by: 'owner', file: 'f.json', sha256: 'b'.repeat(64) }, expect: 1 };
    s.server.inject({ ...late, sig: signEvent(s.key, late) });
    expect(await s.exporter.tick()).toMatchObject({ state: 'paused', head: { seq: 5 }, alarm: { code: 'chain', seq: 6, reason: expect.stringMatching(/not where it was signed for: its expect is 1, and the last event of its subject is seq 5/) } });
    expect(JSON.parse(show(s.origin, 'HEAD.json')).seq).toBe(5);
  });
  it('a server whose chain is not the agent\'s is not exported (mirror-mismatch), nor is a branch whose head is not the agent\'s', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2')]);
    const mine = sealed(s.key, [notice('koine#1'), notice('koine#other')]);
    expect(await new Exporter({ ...s.deps, mirror: () => mine }).tick()).toMatchObject({ state: 'paused', alarm: { code: 'mirror-mismatch' } });
    expect(git(s.origin, 'branch', '--list', 'ledger').trim()).toBe('');
    // The branch holds 1–2; an agent whose stored seq 2 differs pauses before reading the server.
    await s.exporter.tick();
    const st = await new Exporter({ ...s.deps, mirror: () => [s.server.events[0], mine[1]] }).tick();
    expect(st).toMatchObject({ state: 'paused', alarm: { code: 'mirror-mismatch', seq: 2 } });
  });
  it('only what the agent stored goes out: events past the mirror\'s head wait for it', LIMIT, async () => {
    const s = setup();
    s.add([notice('koine#1'), notice('koine#2'), notice('koine#3')]);
    const mirror = s.server.events.slice(0, 2);
    const ex = new Exporter({ ...s.deps, mirror: () => mirror });
    expect((await ex.tick()).head.seq).toBe(2);
    mirror.push(s.server.events[2]);
    expect((await ex.tick()).head.seq).toBe(3);
  });
  it('an event no key covers is held, tried again each tick, and goes out once main has the key', LIMIT, async () => {
    const { privateKey: k1 } = generateKeyPairSync('ed25519');
    const { privateKey: k2 } = generateKeyPairSync('ed25519');
    let keys = keyDir([['k1', 1, 2, k1]]);
    const s = setup({ key: k1, keys: () => keys });
    s.add([notice('koine#1'), notice('koine#2')]);
    s.server.events.push(...sealed(k2, [notice('koine#3')], s.server.events));
    expect(await s.exporter.tick()).toMatchObject({ state: 'held', head: { seq: 2 }, alarm: { code: 'no-key', seq: 3 } });
    expect(await s.exporter.tick()).toMatchObject({ state: 'held', alarm: { code: 'no-key' } });
    expect(s.logs.filter(l => l.includes('ALARM no-key'))).toHaveLength(1); // once while it stands
    keys = keyDir([['k1', 1, 2, k1], ['k2', 3, null, k2]]);
    const st = await s.exporter.tick();
    expect(st).toMatchObject({ state: 'exported', head: { seq: 3 } });
    expect(st.alarm).toBeUndefined();
  });
  it('after a change of key the old events verify with the old key, the new ones with the new; the old key past its range does not (row 78)', () => {
    const { privateKey: k1 } = generateKeyPairSync('ed25519');
    const { privateKey: k2 } = generateKeyPairSync('ed25519');
    const keys = keyDir([['k1', 1, 2, k1], ['k2', 3, null, k2]]);
    const old = sealed(k1, [notice('a'), notice('b')]);
    expect(verifyRun([...old, ...sealed(k2, [notice('c'), notice('d')], old)], { seq: 0, hash: ZERO_HASH }, keys, spec).failure).toBeUndefined();
    expect(verifyRun([...old, ...sealed(k1, [notice('c')], old)], { seq: 0, hash: ZERO_HASH }, keys, spec).failure).toMatchObject({ seq: 3, code: 'signature', reason: expect.stringMatching(/key k2/) });
  });
  it('a key directory that does not load raises an alarm and holds the export', LIMIT, async () => {
    const s = setup({ keys: () => new Error('keys.tsv line 2: there is no k1.pem') });
    s.add([notice('koine#1')]);
    expect(await s.exporter.tick()).toMatchObject({ state: 'held', alarm: { code: 'keys' } });
  });
  it('alarms and failures quote their text as JSON: one line each, whatever it holds (batch 2\'s L-d)', LIMIT, async () => {
    const s = setup({ keys: () => new Error('bad\nledger exporter: ALARM forged') });
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const failing = setup();
    failing.deps.repo.fetchTip = async () => {
      throw new Error('fatal\nledger exporter: forged');
    };
    expect((await failing.exporter.tick()).state).toBe('held');
    expect((await failing.exporter.tick()).state).toBe('held'); // logged once while it fails
    const lines = [...s.logs, ...failing.logs];
    expect(lines).toHaveLength(2);
    for (const l of lines) {
      expect(l).not.toContain('\n');
      expect(l).toContain('\\nledger exporter: ');
    }
  });
});

describe('the key directory atlas/ledger/keys/ (row 78)', () => {
  it('keys.tsv and one SPKI PEM per row; ranges from seq 1, contiguous, only the last open', () => {
    const { privateKey: k1 } = generateKeyPairSync('ed25519');
    const { privateKey: k2 } = generateKeyPairSync('ed25519');
    const dir = keyDir([['agent-2026-12', 1, 40, k1], ['agent-2027-01', 41, null, k2]]);
    expect(dir.keyFor(1)?.key).toBe('agent-2026-12');
    expect(dir.keyFor(40)?.key).toBe('agent-2026-12');
    expect(dir.keyFor(41)?.key).toBe('agent-2027-01');
    expect(dir.keyFor(9999)?.key).toBe('agent-2027-01');
    const pem = publicPem(k1);
    const files = (index: string, extra: Record<string, string> = { 'k.pem': pem }) => new Map(Object.entries({ 'keys.tsv': `key\tfirst_seq\tlast_seq\tnote\n${index}`, ...extra }));
    expect(() => parseKeyDirectory(files('k\t2\t-\t-\n'))).toThrow(/first_seq is 2, not 1/);
    expect(() => parseKeyDirectory(files('k\t1\t-\t-\nj\t2\t-\t-\n', { 'k.pem': pem, 'j.pem': pem }))).toThrow(/only the last key/);
    expect(() => parseKeyDirectory(files('k\t1\t5\t-\nj\t7\t-\t-\n', { 'k.pem': pem, 'j.pem': pem }))).toThrow(/first_seq is 7, not 6/);
    expect(() => parseKeyDirectory(files('j\t1\t-\t-\n'))).toThrow(/no j\.pem/);
    expect(() => parseKeyDirectory(files('k\t1\t-\t-\n', { 'k.pem': pem, 'old.pem': pem }))).toThrow(/old\.pem is neither/);
    const { publicKey: rsa } = generateKeyPairSync('rsa', { modulusLength: 1024 });
    expect(() => parseKeyDirectory(files('k\t1\t-\t-\n', { 'k.pem': rsa.export({ type: 'spki', format: 'pem' }) as string }))).toThrow(/not an Ed25519 public key/);
    expect(() => parseKeyDirectory(new Map([['keys.tsv', 'key\tfirst\n']]))).toThrow(/header/);
  });
  it('the agent reads the key directory, the stages and the snapshot columns from its koine clone\'s main (koine-main.ts)', LIMIT, async () => {
    const d = tmp();
    const origin = path.join(d, 'origin');
    mkdirSync(path.join(origin, 'docs', 'governance'), { recursive: true });
    mkdirSync(path.join(origin, KEYS_DIR), { recursive: true });
    writeFileSync(path.join(origin, 'docs', 'governance', 'metadata.md'), readFileSync(path.join(ROOT, 'docs', 'governance', 'metadata.md')));
    writeFileSync(path.join(origin, 'docs', 'governance', 'tracking.md'), withEffectivity(readFileSync(path.join(ROOT, 'docs', 'governance', 'tracking.md'), 'utf8'), ['| koine | 0.3 | 影子 |']));
    const { privateKey } = generateKeyPairSync('ed25519');
    writeFileSync(path.join(origin, KEYS_DIR, 'keys.tsv'), 'key\tfirst_seq\tlast_seq\tnote\nk\t1\t-\t-\n');
    writeFileSync(path.join(origin, KEYS_DIR, 'k.pem'), publicPem(privateKey));
    git(d, 'init', '-q', '-b', 'main', origin);
    git(origin, 'add', '-A');
    git(origin, 'commit', '-q', '-m', 'main');
    execFileSync('git', ['clone', '-q', origin, path.join(d, 'clone')], { env: GIT_ENV });
    const main = await new KoineMain(path.join(d, 'clone')).read();
    expect([...main.stages]).toEqual([['koine', '0.3']]);
    expect(main.keys).toBeInstanceOf(KeyDirectory);
    expect((main.keys as KeyDirectory).keyFor(1)?.key).toBe('k');
    expect(main.columns.T56).toEqual([...KNOWN.T56]);
    writeFileSync(path.join(origin, KEYS_DIR, 'stray.pem'), publicPem(privateKey));
    git(origin, 'add', '-A');
    git(origin, 'commit', '-q', '-m', 'a stray key');
    git(path.join(d, 'clone'), 'fetch', '-q', 'origin');
    expect((await new KoineMain(path.join(d, 'clone')).read()).keys).toBeInstanceOf(Error);
  });
  it('the directory on this commit holds the agent\'s key from seq 1 (koine/0.3/C01/T00 batch 1)', () => {
    const d = path.join(ROOT, KEYS_DIR);
    const files = new Map(readdirSync(d).map(f => [f, readFileSync(path.join(d, f), 'utf8')]));
    expect([...files.keys()].sort()).toEqual(['agent-20261211.pem', 'keys.tsv']);
    expect(parseKeyDirectory(files).ranges.map(r => [r.key, r.first, r.last])).toEqual([['agent-20261211', 1, null]]);
  });
});

// --- snapshots ----------------------------------------------------------------------------------

describe('snapshots (rows 70–72 and 91)', () => {
  const t1 = 'koine/0.3/A05/T01';
  const t2 = 'koine/0.3/A05/T02';
  const t3 = 'koine/0.3/A03/T01';
  const files = (evs: LedgerEvent[], v: ExportView = view()) => {
    return snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), v, evs);
  };
  const rows = (text: string) => text.trimEnd().split('\n').map(l => l.split('\t'));
  const { privateKey } = generateKeyPairSync('ed25519');
  const ans = { decision: 'OD-D249', file: 'koine-03/a.json', sha256: 'a'.repeat(64) };

  it('the columns are those of T56–T61 in main\'s metadata.md, in its order; a column the export does not know leaves the table out', () => {
    expect(COLUMNS).toEqual(Object.fromEntries(Object.entries(KNOWN).map(([k, v]) => [k, [...v]])));
    const evs = sealed(privateKey, [notice('koine#1')]);
    const reordered = files(evs, view({ columns: t => (t === 'T59' ? ['about', 'seq', 'kind', 'to', 'acked'] : COLUMNS[t]) }));
    expect(reordered.files.get('snapshot/koine-0.3/notices.tsv')).toBe('about\tseq\tkind\tto\tacked\nkoine#1\t1\tconsult\tkalyx\t-\n');
    const unknown = files(evs, view({ columns: t => (t === 'T59' ? [...COLUMNS.T59, 'channel'] : COLUMNS[t]) }));
    expect(unknown.files.has('snapshot/koine-0.3/notices.tsv')).toBe(false);
    expect(unknown.notes).toContain("snapshot/koine-0.3/notices.tsv: the export does not know T59's column channel; not written");
  });
  it('T56: every task of the plan, with events or not; slot from the slot function unless the owner assigned it (a release only undoes that)', () => {
    const evs = sealed(privateKey, [
      { type: 'claim.confirm', subject: A, payload: { claim: 'start', record: 'progress/history/koine/x.md', commit: 'c'.repeat(40), values: {} } },
      { type: 'batch.open', subject: A, payload: { batch: 3, criteria: ['D4'] } },
      { type: 'batch.phase', subject: A, payload: { batch: 3, phase: 'review', round: 1, edge: 'out' } },
      { type: 'claim.confirm', subject: A, payload: { claim: 'checked', record: 'progress/history/koine/x.md', commit: 'c'.repeat(40), values: { criteria_checked: ['D1', 'D2'] } } },
      { type: 'claim.propose', subject: A, payload: { claim: 'checked', record: 'progress/history/koine/y.md', values: { criteria_checked: ['D3'] } } },
      { type: 'slot.assign', subject: t2, payload: { decision: 'OD-D250' } },
    ]);
    const out = files(evs, view({ planTasks: () => [A, t1, t2], inActiveSlot: t => t === A }));
    expect(rows(out.files.get('snapshot/koine-0.3/tasks.tsv')!)).toEqual([
      [...KNOWN.T56],
      [A, 'IN PROGRESS', 'NOT RUN', '生效', '3', 'review', '1', '-', '-', '-', '是', 'D1;D2', 'D3', '5'],
      [t1, 'PLANNED', 'NOT RUN', '-', '-', '-', '-', '-', '-', '-', '否', '-', '-', '0'],
      [t2, 'PLANNED', 'NOT RUN', '-', '-', '-', '-', '-', '-', '-', '是', '-', '-', '6'],
    ]);
  });
  it('T56 wait (batch 2\'s L-f): owner-pause, then stopped with its until, then the set wait, then not-in-slot (BLOCKED)', () => {
    const start = (t: string) => ({ type: 'claim.confirm', subject: t, payload: { claim: 'start', record: 'progress/history/koine/x.md', commit: 'c'.repeat(40), values: {} } });
    const wait = (t: string) => ({ type: 'wait.set', subject: t, payload: { reason: 'counterpart', criteria: ['D4'], on: 'kalyx', until: 'kalyx answers' } });
    const evs = sealed(privateKey, [
      start(A), wait(A), { type: 'task.stop', subject: A, payload: { rule: 2, record: 'progress/history/koine/s.md', until: 'the owner decides' } },
      start(t1), wait(t1), { type: 'task.stop', subject: t1, payload: { rule: 2, record: 'progress/history/koine/s.md', until: 'x' } }, { type: 'task.pause', subject: t1, payload: ans },
      start(t2), wait(t2),
      start(t3),
    ]);
    const out = rows(files(evs, view({ planTasks: () => [], inActiveSlot: t => t !== t3 })).files.get('snapshot/koine-0.3/tasks.tsv')!);
    const of = (t: string) => out.find(r => r[0] === t)!.slice(1, 10);
    expect(of(A)).toEqual(['BLOCKED', 'NOT RUN', '生效', '-', '-', '-', 'stopped', '-', 'the owner decides']);
    expect(of(t1)).toEqual(['BLOCKED', 'NOT RUN', '生效', '-', '-', '-', 'owner-pause', '-', '-']);
    expect(of(t2)).toEqual(['IN PROGRESS', 'NOT RUN', '生效', '-', '-', '-', 'counterpart', 'kalyx', 'kalyx answers']);
    expect(of(t3)).toEqual(['BLOCKED', 'NOT RUN', '生效', '-', '-', '-', 'not-in-slot', '-', '-']);
    // Resumed and unpaused: the set wait shows again.
    const more = sealed(privateKey, [{ type: 'task.resume', subject: A, payload: { basis: 'b' } }], evs);
    const back = rows(files([...evs, ...more], view({ planTasks: () => [], inActiveSlot: () => true })).files.get('snapshot/koine-0.3/tasks.tsv')!);
    expect(back.find(r => r[0] === A)!.slice(7, 10)).toEqual(['counterpart', 'kalyx', 'kalyx answers']);
  });
  it('T56 is left out, with a note, while the plan view or the slot function answers undefined (koine/0.3/A03/T01 wires them)', () => {
    const evs = sealed(privateKey, [{ type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D1'] } }]);
    for (const v of [view({ planTasks: () => undefined }), view({ inActiveSlot: () => undefined })]) {
      const out = files(evs, v);
      expect(out.files.has('snapshot/koine-0.3/tasks.tsv')).toBe(false);
      expect(out.notes).toContain('snapshot/koine-0.3/tasks.tsv: the plan view or the active-slot function is not wired; not written');
      expect(out.files.has('snapshot/koine-0.3/notices.tsv')).toBe(true);
    }
  });
  it('T57–T60: decisions with when they were asked and answered, lease segments, notices with acknowledgements, slots', () => {
    const evs = sealed(privateKey, [
      { type: 'id.lease', subject: 'OD-D', payload: { from: 251, to: 260 } },
      { type: 'id.lease', subject: 'DD', payload: { from: 210, to: 211 } },
      { type: 'decision.open', subject: 'OD-D251', payload: { question: 'q', options: ['a', 'b'], tasks: [A], criteria: [`${A}#D4`], asked_by: 'calculator-12' }, at: '2026-12-05T11:00:00Z' },
      { type: 'decision.answer', subject: 'OD-D251', payload: { answer: 'a', answered_by: 'owner', file: 'koine-03/od-d251.json', sha256: 'b'.repeat(64) }, at: '2026-12-05T12:00:00Z' },
      { type: 'decision.open', subject: 'OD-D252', payload: { question: 'q2', options: ['a'], tasks: [], criteria: [], asked_by: 'calculator-12' }, at: '2026-12-05T13:00:00Z' },
      { type: 'finding.open', subject: 'DD-210', payload: {} },
      { type: 'finding.open', subject: 'DD-211', payload: {} },
      { type: 'id.lease', subject: 'OD-D', payload: { from: 261, to: 263 } },
      { type: 'id.void', subject: 'OD-D', payload: { from: 262, to: 263 } },
      { type: 'notice.send', subject: 'koine', payload: { to: ['kalyx', 'kosmo'], about: 'koine#920', kind: 'shared-page' } },
      { type: 'notice.ack', subject: 'koine', payload: { notice: 10, from: 'kalyx', summary: 'ok' }, project: 'kalyx' },
      { type: 'slots.set', subject: 'koine', payload: { slots: 4, decision: 'OD-D251', date: '2026-12-05', stage: '0.3' } },
    ]);
    const out = files(evs);
    expect(rows(out.files.get('snapshot/koine-0.3/decisions.tsv')!)).toEqual([
      [...KNOWN.T57],
      ['OD-D251', '已决定', '2026-12-05T11:00:00Z', '2026-12-05T12:00:00Z', A, `${A}#D4`, 'koine-03/od-d251.json', 'b'.repeat(64), '-', '4'],
      ['OD-D252', '待决', '2026-12-05T13:00:00Z', '-', '-', '-', '-', '-', '-', '5'],
    ]);
    expect(rows(out.files.get('snapshot/koine-0.3/leases.tsv')!)).toEqual([
      [...KNOWN.T58],
      ['DD', '210', '211', '-', '用尽', '2'],
      ['OD-D', '251', '260', '253', '在用', '1'],
      ['OD-D', '261', '261', '261', '在用', '8'],
      ['OD-D', '262', '263', '-', '作废', '9'],
    ]);
    expect(out.files.get('snapshot/koine-0.3/notices.tsv')).toBe('seq\tkind\tabout\tto\tacked\n10\tshared-page\tkoine#920\tkalyx;kosmo\tkalyx\n');
    expect(out.files.get('snapshot/koine-0.3/slots.tsv')).toBe('slots\tdecision\tdate\tseq\n4\tOD-D251\t2026-12-05\t12\n');
  });
  it('T57: a decision of the import whose registration is corrected has the tasks and criteria of the correction, and is asked when it was (koine/0.3/A05/T10 D3; DD-464)', () => {
    const evs = sealed(privateKey, [
      { type: 'genesis', subject: 'koine', mode: 'derived', source: 'importer', payload: { fact: 'decision.row', value: { id: 'OD-D02', table: 'open', cells: ['OD-D02', '2026-11-08', 'q', '-', A] }, source: 'koine@a7715188:progress/projects/koine-0.3.md:1' }, at: '2026-12-05T11:00:00Z' },
      { type: 'decision.open', subject: 'OD-D02', payload: { question: 'q', options: ['a', 'b'], tasks: [A], criteria: [`${A}#D4`], asked_by: 'calculator-12' }, corrects: 1, at: '2026-12-05T12:00:00Z' },
    ]);
    const row = (upTo: number) => rows(files(evs.slice(0, upTo)).files.get('snapshot/koine-0.3/decisions.tsv')!)[1];
    expect(row(1)).toEqual(['OD-D02', '待决', '-', '-', '-', '-', '-', '-', '-', '1']);
    expect(row(2)).toEqual(['OD-D02', '待决', '2026-12-05T12:00:00Z', '-', A, `${A}#D4`, '-', '-', '-', '2']);
  });
  it('T60 is written in the directory of the stage its slots.set names, not after the next stage is instantiated (DD-233)', () => {
    const evs = sealed(privateKey, [
      { type: 'id.lease', subject: 'OD-D', payload: { from: 251, to: 260 } },
      { type: 'decision.open', subject: 'OD-D251', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } },
      { type: 'decision.answer', subject: 'OD-D251', payload: { answer: 'a', answered_by: 'owner', file: 'koine-03/od-d251.json', sha256: 'b'.repeat(64) } },
      { type: 'slots.set', subject: 'koine', payload: { slots: 6, decision: 'OD-D251', date: '2026-12-05', stage: '0.2' } },
    ]);
    const out = files(evs);
    expect(out.files.has('snapshot/koine-0.3/slots.tsv')).toBe(false);
    expect(out.files.has('snapshot/koine-0.3/decisions.tsv')).toBe(true);
  });
  it('T60 of the current stage keeps its N when the owner presets the next stage\'s (DD-233; review 1, M-2)', () => {
    const evs = sealed(privateKey, [
      { type: 'id.lease', subject: 'OD-D', payload: { from: 251, to: 260 } },
      { type: 'decision.open', subject: 'OD-D251', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } },
      { type: 'decision.answer', subject: 'OD-D251', payload: { answer: 'a', answered_by: 'owner', file: 'koine-03/od-d251.json', sha256: 'b'.repeat(64) } },
      { type: 'slots.set', subject: 'koine', payload: { slots: 6, decision: 'OD-D251', date: '2026-12-05', stage: '0.3' } },
      { type: 'slots.set', subject: 'koine', payload: { slots: 2, decision: 'OD-D251', date: '2026-12-06', stage: '0.4' } },
    ]);
    expect(files(evs).files.get('snapshot/koine-0.3/slots.tsv')).toBe('slots\tdecision\tdate\tseq\n6\tOD-D251\t2026-12-05\t4\n');
  });
  it('T58 lists an ADR number under the project that leased it (OD-D301 question 2)', () => {
    const evs = sealed(privateKey, [
      { type: 'id.lease', subject: 'ADR', payload: { from: 84, to: 84 }, project: 'kalyx' },
      { type: 'id.lease', subject: 'ADR', payload: { from: 85, to: 85 } },
    ]);
    expect(rows(files(evs, view({ taken: p => (p === 'ADR' ? [84, 85] : []) })).files.get('snapshot/koine-0.3/leases.tsv')!)).toEqual([
      [...KNOWN.T58], ['ADR', '85', '85', '-', '用尽', '2'],
    ]);
  });
  it('T58\'s next skips the numbers the agent handed to sessions and no event names yet (review L2)', () => {
    const evs = sealed(privateKey, [
      { type: 'id.lease', subject: 'OD-D', payload: { from: 251, to: 255 } },
      { type: 'decision.open', subject: 'OD-D251', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } },
    ]);
    const next = (taken: number[]) => rows(files(evs, view({ taken: p => (p === 'OD-D' ? taken : []) })).files.get('snapshot/koine-0.3/leases.tsv')!)[1].slice(3, 5);
    expect(next([])).toEqual(['252', '在用']);
    expect(next([252, 253])).toEqual(['254', '在用']);
    expect(next([252, 253, 254, 255])).toEqual(['-', '用尽']);
  });
  it('the shadow group\'s trial writes are not in the snapshots (only in the events)', () => {
    const out = files(sealed(privateKey, [notice('koine#1', { mode: 'shadow' })]));
    expect(out.files.get('snapshot/koine-0.3/notices.tsv')).toBe('seq\tkind\tabout\tto\tacked\n');
  });
  it('the rendered page: written when its head carries the marker, else left out with a note (row 72; the renderer is koine/0.3/A05/T02\'s)', () => {
    const evs = sealed(privateKey, [notice('koine#1')]);
    const seen: string[][] = [];
    const ok = files(evs, view({ render: (p, st, t) => (seen.push([p, st, ...t.keys()]), `# koine 0.3\n\n> ${RENDER_MARK}。\n`) }));
    expect(ok.files.get('snapshot/koine-0.3/status.md')).toContain(RENDER_MARK);
    expect(seen).toEqual([['koine', '0.3', 'tasks.tsv', 'decisions.tsv', 'leases.tsv', 'notices.tsv']]);
    const bad = files(evs, view({ render: () => '# koine 0.3\n' }));
    expect(bad.files.has('snapshot/koine-0.3/status.md')).toBe(false);
    expect(bad.notes.some(n => n.startsWith('snapshot/koine-0.3/status.md:'))).toBe(true);
  });
  it('T61 (row 91): one row per finding of the injected projection, by number, in the current stage\'s directory; the projection reads the main group and the exported events', () => {
    const evs = sealed(privateKey, [
      { type: 'batch.open', subject: 'koine/0.2/A00/T00', payload: { batch: 1, criteria: ['D1'] } },
      finding('DD-210'), finding('DD-9'), finding('DD-300', { mode: 'shadow' }), finding('UD-5', { project: 'kosmo' }),
    ]);
    const seen: FindingsInput[] = [];
    const out = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), view({ planTasks: () => [], inActiveSlot: () => true, findings: sampleFindings(seen) }), evs);
    expect(rows(out.files.get('snapshot/koine-0.3/findings.tsv')!).map(r => [r[0], r[1], r[4], r[13]])).toEqual([['id', 'stage', 'state', 'seq'], ['DD-9', 'koine/0.3', 'OPEN', '3'], ['DD-210', 'koine/0.3', 'OPEN', '2']]);
    expect(rows(out.files.get('snapshot/koine-0.3/findings.tsv')!)[0]).toEqual(COLUMNS.T61);
    expect(out.files.has('snapshot/koine-0.2/findings.tsv')).toBe(false); // the old stage has T56 only
    expect(out.files.has('snapshot/koine-0.2/tasks.tsv')).toBe(true);
    expect(seen).toHaveLength(1);
    expect(seen[0].events).toBe(evs);
    expect(jcs(seen[0].group)).toBe(jcs(replay(spec, evs).groups.main));
  });
  it('T61 from the findings projection, as the agent wires it (findingRows; koine/0.3/A03/T01 no 33): graded, transferred and awaiting receipt, a disposition pending', () => {
    const rec = 'progress/history/koine/2026-12-06-a05-t00-batch1.md';
    const evs = sealed(privateKey, [
      finding('DD-210'), finding('DD-9'), finding('DD-300', { mode: 'shadow' }), finding('UD-5', { project: 'kosmo' }),
      { type: 'finding.grade', subject: 'DD-9', payload: { severity: '高', basis: '复核 1' } },
      { type: 'finding.transfer', subject: 'DD-9', payload: { to: ['krepi', 'kosmo'], basis: 'OD-D236', to_id: ['-', 'UD-5'] } },
      { type: 'claim.propose', subject: 'DD-210', payload: { claim: 'finding', record: rec, values: { resolves: ['DD-210'] } } },
    ]);
    const out = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), view({ findings: (p, input) => findingRows(spec, input.group, p) }), evs);
    const [header, ...body] = rows(out.files.get('snapshot/koine-0.3/findings.tsv')!);
    expect(header).toEqual(COLUMNS.T61);
    const cell = (r: string[], c: string) => r[header.indexOf(c)];
    expect(body.map(r => [cell(r, 'id'), cell(r, 'severity'), cell(r, 'state'), cell(r, 'to_project'), cell(r, 'to_id'), cell(r, 'pending'), cell(r, 'seq')])).toEqual([
      ['DD-9', '高', 'OPEN', 'krepi;kosmo', '\\-;UD-5', '-', '6'],
      ['DD-210', '中', 'OPEN', '-', '-', `resolves ${rec}`, '7'],
    ]);
    expect(cell(body[0], 'text')).toBe('finding DD-9');
    expect(cell(body[1], 'assignees')).toBe(A);
  });
  it('T61 through the view the ledger agent builds (agentExportView, ledger/agent/export-view.ts; review 1 M-2): the rows of the findings projection, main\'s columns and stages', () => {
    const evs = sealed(privateKey, [
      finding('DD-210'), finding('DD-9'), finding('DD-300', { mode: 'shadow' }),
      { type: 'finding.grade', subject: 'DD-9', payload: { severity: '高', basis: '复核 1' } },
    ]);
    const asked: string[] = [];
    const main = { spec, columns: COLUMNS, stages: new Map([['koine', '0.3']]), plan: { commit: 'c'.repeat(40), stages: [], current: new Map() }, table };
    const v = agentExportView({ main: () => main, taken: () => [], recordedIn: d => (asked.push(d), undefined) });
    const out = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), v, evs);
    const [header, ...body] = rows(out.files.get('snapshot/koine-0.3/findings.tsv')!);
    expect(header).toEqual(COLUMNS.T61);
    expect(body.map(r => [r[header.indexOf('id')], r[header.indexOf('severity')], r[header.indexOf('seq')]])).toEqual([['DD-9', '高', '4'], ['DD-210', '中', '1']]);
    expect(out.notes.filter(n => n.includes('findings.tsv'))).toEqual([]);
  });
  it('status.md through the view the ledger agent builds: once switched, a decision the ledger answered is in 已决定 with the reconciler\'s 记入, a finding it registered in 发现登记 (DD-240)', () => {
    const cells = ['OD-D290', '要不要', '`koine/0.3/A05/T01` D1', '要；决定前停在 D1'];
    const evs = sealed(privateKey, [
      { type: 'genesis', subject: 'koine', mode: 'derived', payload: { fact: 'decision.row', value: { id: 'OD-D290', page: 'progress/projects/koine-0.3.md', table: 'open', after: null, cells }, source: 'koine@0000000:progress/projects/koine-0.3.md:40' } },
      { type: 'cutover', subject: 'koine', payload: { stage: '0.3', commit: 'c'.repeat(40), deadline: '2027-01-06' } },
      finding('DD-9'),
      { type: 'decision.answer', subject: 'OD-D290', payload: { answer: '要', answered_by: 'owner', file: 'a.json', sha256: 'a'.repeat(64) }, at: '2026-12-08T20:00:00Z' },
    ]);
    const main = { spec, columns: COLUMNS, stages: new Map([['koine', '0.3']]), plan: { commit: 'c'.repeat(40), stages: [], current: new Map() }, table };
    const record = 'progress/history/koine/2026-12-08-a05-t01-batch2.md';
    const v = agentExportView({ main: () => main, taken: () => [], recordedIn: d => (d === 'OD-D290' ? record : undefined) });
    const page = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), v, evs).files.get('snapshot/koine-0.3/status.md')!;
    expect(page.split('\n## 待负责人决定\n')[1].split('\n### 已决定\n')[0]).not.toContain('OD-D290');
    // before the cutover the page is the page as imported: OD-D290 open, no DD-9
    const before = evs.filter(e => e.type !== 'cutover');
    const shadow = snapshotFiles(spec, replay(spec, before), Extras.from(spec, before), v, before).files.get('snapshot/koine-0.3/status.md')!;
    expect(shadow.split('\n## 待负责人决定\n')[1].split('\n### 已决定\n')[0]).toContain('| OD-D290 | 要不要 |');
    expect(shadow).not.toContain('DD-9');
    expect(page).toContain(`| OD-D290 | 2026-12-08 | 要 | [2026-12-08-a05-t01-batch2](../../${record}) |`);
    expect(page).toContain(`| DD-9 | 2026-12-05 | OPEN | koine/0.3/A05/T00 批 4 | （中）finding DD-9 | koine/0.3/A03/T01 | \`${A}\` |`);
  });
  it('DD-368: only the milestone rows tell the stage of the page imported, and only of a project not switched: one rolled back with a closed stage\'s findings, one whose task rows are on its milestones\' pages, one switched and one not imported are written as before', () => {
    const evs = sealed(privateKey, [
      // kalyx, rolled back on 0.3: a finding of the closed 0.2 imported last
      milestoneRow('kalyx/0.3/F00'),
      { type: 'cutover', subject: 'kalyx', project: 'kalyx', payload: { stage: '0.3', commit: 'c'.repeat(40), deadline: '2027-01-06' } },
      { type: 'rollback', subject: 'kalyx', project: 'kalyx', payload: { stage: '0.3', commit: 'd'.repeat(40) } },
      findingRow('CD-5', 'kalyx/0.2', true),
      // krepi: its task rows are on the pages of its milestones
      milestoneRow('krepi/0.1/F00'), taskRow('krepi/0.1/F00/T00', 'progress/projects/krepi-0.1-f00.md'),
      // koine, switched on 0.3, moves to 0.4: its imported rows are of 0.3 for good
      milestoneRow('koine/0.3/A05'), { type: 'cutover', subject: 'koine', payload: { stage: '0.3', commit: 'c'.repeat(40), deadline: '2027-01-06' } },
    ]);
    const stages = new Map([['kalyx', '0.3'], ['koine', '0.4'], ['kosmo', '0.1'], ['krepi', '0.1']]);
    const out = files(evs, view({ stages, planTasks: () => [], findings: (p, i) => findingRows(spec, i.group, p) }));
    expect(out.notes.filter(n => n.includes('current stage'))).toEqual([]);
    for (const [p, s] of stages) expect([p, out.files.has(`snapshot/${p}-${s}/tasks.tsv`), out.files.has(`snapshot/${p}-${s}/findings.tsv`)]).toEqual([p, true, true]);
    // and one the agent has moved on before the mirror: the rows are still those of the stage left
    const ahead = files(sealed(privateKey, [milestoneRow('kosmo/0.1/F00')]), view({ stages: new Map([['kosmo', '0.2']]), planTasks: () => [] }));
    expect([[...ahead.files.keys()], ahead.notes]).toEqual([[], ["snapshot/kosmo-0.2: the ledger holds the rows of kosmo's 0.1 page, not of its current stage's; not written"]]);
  });
  it('T61 lists: to_id keeps the order of to_project, and a project that has not received the finding is - there, written \\- (batch 4, review L3)', () => {
    const evs = sealed(privateKey, [finding('DD-210')]);
    const transferred = (project: string, input: FindingsInput) => sampleFindings()(project, input).map(r => ({ ...r, to_project: ['krepi', 'kosmo'], to_id: ['KD-1', '-'] }));
    const out = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), view({ findings: transferred }), evs);
    const [header, row] = rows(out.files.get('snapshot/koine-0.3/findings.tsv')!);
    expect(row[header.indexOf('to_project')]).toBe('krepi;kosmo');
    expect(row[header.indexOf('to_id')]).toBe('KD-1;\\-');
  });
  it('T61 is left out, with a note, while the findings projection is unwired, when main has no T61, or when main\'s T61 has a column the export does not know', () => {
    const evs = sealed(privateKey, [finding('DD-210')]);
    const of = (v: ExportView) => snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), v, evs);
    const unwired = of(view());
    expect(unwired.files.has('snapshot/koine-0.3/findings.tsv')).toBe(false);
    expect(unwired.notes).toContain('snapshot/koine-0.3/findings.tsv: the findings projection is not wired; not written');
    const none = of(view({ findings: sampleFindings(), columns: t => (t === 'T61' ? [] : COLUMNS[t]) }));
    expect(none.files.has('snapshot/koine-0.3/findings.tsv')).toBe(false);
    expect(none.notes).toContain("snapshot/koine-0.3/findings.tsv: main's metadata.md has no T61; not written");
    const more = of(view({ findings: sampleFindings(), columns: t => (t === 'T61' ? [...COLUMNS.T61, 'grade_basis'] : COLUMNS[t]) }));
    expect(more.files.has('snapshot/koine-0.3/findings.tsv')).toBe(false);
    expect(more.notes).toContain("snapshot/koine-0.3/findings.tsv: the export does not know T61's column grade_basis; not written");
    const reordered = of(view({ findings: sampleFindings(), columns: t => (t === 'T61' ? ['seq', ...COLUMNS.T61.filter(c => c !== 'seq')] : COLUMNS[t]) }));
    expect(rows(reordered.files.get('snapshot/koine-0.3/findings.tsv')!)[1].slice(0, 2)).toEqual(['1', 'DD-210']);
  });
  it('the TSV dialect: `-` for empty, `\\-` for a lone -, escapes, lists joined by ; (数据文件)', () => {
    expect([tsvCell(undefined), tsvCell(null), tsvCell(''), tsvCell('-'), tsvCell(0), tsvCell([])]).toEqual(['-', '-', '-', '\\-', '0', '-']);
    expect(tsvCell('a\tb\nc\\d\re')).toBe('a\\tb\\nc\\\\d\\re');
    expect(tsvCell(['x;y', '-', 'z'])).toBe('x\\;y;\\-;z');
    expect(tsvTable(['a', 'b'], [['x', 1]])).toBe('a\tb\nx\t1\n');
    expect(() => tsvTable(['a'], [['x', 'y']])).toThrow(/cells/);
    expect(() => tsvCell(-1)).toThrow();
  });
  it('a snapshot is rewritten only when it changes (row 74)', LIMIT, async () => {
    const s = setup();
    s.add([{ type: 'decision.open', subject: 'OD-D251', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } }, notice('koine#1')]);
    await s.exporter.tick();
    s.add([notice('koine#2')]);
    await s.exporter.tick();
    expect(git(s.origin, 'diff', '--name-only', 'ledger~1', 'ledger').trim().split('\n')).toEqual(['HEAD.json', 'events/2026-12-05.jsonl', 'snapshot/koine-0.3/notices.tsv']);
  });
});

// --- the shown wait ------------------------------------------------------------------------------

describe('the wait a task shows: one function in atlas/shared/ledger for the export and koine/0.3/A03/T01 (review L4)', () => {
  const base = replay(spec, []).groups.main;
  const t = (o: Partial<TaskState>): TaskState => ({
    start: 'effective', batch: null, phase: null, round: null, wait: null, slot: null, stopped: false, paused: false, closed: false,
    result: 'NOT RUN', checked: [], pending: [], rejected: [], progress: {}, work: 'IN PROGRESS', seq: 1, ...o,
  });
  const set = { reason: 'counterpart', criteria: [], on: 'kalyx', until: 'kalyx answers' };
  it('owner-pause, then stopped with its until, then the set wait, then not-in-slot; nothing for a task that waits for nothing', () => {
    expect(Object.keys(base.tasks)).toEqual([]);
    expect(shownWait(t({ paused: true, stopped: true, wait: set }), { inSlot: true, stopUntil: 'x' })).toEqual({ reason: 'owner-pause', on: null, until: null });
    expect(shownWait(t({ stopped: true, wait: set }), { inSlot: true, stopUntil: 'x' })).toEqual({ reason: 'stopped', on: null, until: 'x' });
    expect(shownWait(t({ wait: set }), { inSlot: false, stopUntil: null })).toEqual({ reason: 'counterpart', on: 'kalyx', until: 'kalyx answers' });
    expect(shownWait(t({}), { inSlot: false, stopUntil: null })).toEqual({ reason: 'not-in-slot', on: null, until: null });
    expect(shownWait(t({}), { inSlot: true, stopUntil: null })).toBeNull();
    expect(shownWait(t({ start: 'pending' }), { inSlot: false, stopUntil: null })).toBeNull();
    expect(shownWait(t({ closed: true }), { inSlot: false, stopUntil: null })).toBeNull();
  });
  it('the until of the stop in force: a stop sets it, a resume clears it, a cutover drops the shadow group\'s (verification R3-L3)', () => {
    const { privateKey } = generateKeyPairSync('ed25519');
    const stop = (u: string, mode = 'ledger') => ({ type: 'task.stop', subject: A, payload: { rule: 2, record: 'progress/history/koine/s.md', until: u }, mode });
    const evs = sealed(privateKey, [stop('first'), { type: 'task.resume', subject: A, payload: { basis: 'b' } }, stop('second'), stop('trial', 'shadow')]);
    expect(stopUntilOf(spec, evs, A)).toBe('second');
    expect(stopUntilOf(spec, evs, A, 'shadow')).toBe('trial');
    expect(stopUntilOf(spec, evs.slice(0, 2), A)).toBeNull();
    const cut = sealed(privateKey, [{ type: 'cutover', subject: 'koine', payload: { stage: '0.3', commit: 'c'.repeat(40), deadline: '2027-01-05' } }], evs);
    expect(stopUntils(spec, [...evs, ...cut], 'shadow').has(A)).toBe(false);
    expect(stopUntilOf(spec, [...evs, ...cut], A)).toBe('second');
  });
  it('the work state reads BLOCKED for a wait that blocks (the spec\'s waitReasons), else the projection\'s', () => {
    expect(shownWork(spec, t({}), { reason: 'not-in-slot', on: null, until: null })).toBe('BLOCKED');
    expect(shownWork(spec, t({}), { reason: 'counterpart', on: 'kalyx', until: null })).toBe('IN PROGRESS');
    expect(shownWork(spec, t({ work: 'IN PROGRESS' }), null)).toBe('IN PROGRESS');
    expect(shownWork(spec, t({ closed: true, work: 'COMPLETE' }), { reason: 'not-in-slot', on: null, until: null })).toBe('COMPLETE');
  });
});

// --- the timer and the agent --------------------------------------------------------------------

describe('at most 30 seconds (row 74) and the agent\'s status (row 75)', () => {
  it('startExport ticks every interval of 1 to 30 seconds; others are refused', () => {
    vi.useFakeTimers();
    let ticks = 0;
    const stop = startExport({ tick: async () => (ticks++, { state: 'idle', head: { seq: 0, hash: ZERO_HASH }, notes: [] }) }, MAX_EVERY_MS);
    vi.advanceTimersByTime(90_000);
    expect(ticks).toBe(3);
    stop();
    vi.advanceTimersByTime(60_000);
    expect(ticks).toBe(3);
    expect(() => startExport({ tick: async () => ({ state: 'idle', head: { seq: 0, hash: ZERO_HASH }, notes: [] }) }, 31_000)).toThrow(/1 to 30 seconds/);
    expect(() => startExport({ tick: async () => ({ state: 'idle', head: { seq: 0, hash: ZERO_HASH }, notes: [] }) }, 500)).toThrow(/1 to 30 seconds/);
  });
  it('with an injected clock: each tick exports what came since the last one, in one commit, stamped with that clock', LIMIT, async () => {
    const s = setup();
    for (const [i, t] of ['2026-12-05T10:00:00Z', '2026-12-05T10:00:30Z', '2026-12-05T10:01:00Z'].entries()) {
      s.add([notice(`koine#${2 * i + 1}`), notice(`koine#${2 * i + 2}`)]);
      s.at(t);
      await s.exporter.tick();
    }
    const at = (t: string) => Date.parse(t) / 1000;
    expect(git(s.origin, 'log', '--format=%s|%ct', 'ledger').trim().split('\n')).toEqual([
      `ledger: export seq 5-6|${at('2026-12-05T10:01:00Z')}`, `ledger: export seq 3-4|${at('2026-12-05T10:00:30Z')}`, `ledger: export seq 1-2|${at('2026-12-05T10:00:00Z')}`,
    ]);
  });
  it('the agent\'s `status` carries the export\'s state and alarm, and the koine main commit it read', LIMIT, async () => {
    const s = setup();
    const { privateKey } = generateKeyPairSync('ed25519');
    const agent = new Agent({
      spec, store: new Store(tmp()), server: s.server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan(), effectivity: () => undefined,
      now: () => '2026-12-05T10:00:00Z', exportStatus: () => s.exporter.status(), koineMain: () => 'a'.repeat(40),
    });
    s.add([notice('koine#1')]);
    await s.exporter.tick();
    const a = await agent.handle({ op: 'status', actor: ACTOR }, '/w/worktrees/koine/0.3-x');
    expect(a).toMatchObject({ ok: true, koine: 'a'.repeat(40), export: { state: 'exported', head: { seq: 1 } } });
  });
});

describe('the agent\'s kept projection (DD-217; koine/0.3/A03/T01 no 88)', () => {
  it('the snapshot is made from the projection before the export waits for git: a request the agent serves meanwhile is not in the batch\'s snapshot (review 1, M-1)', LIMIT, async () => {
    const { privateKey } = generateKeyPairSync('ed25519');
    const store = new Store(tmp());
    let agent!: Agent;
    const s = setup({ key: privateKey, mirror: () => store.mirror(), projection: (seq, sp) => agent.projectionAt(seq, sp) });
    agent = new Agent({
      spec, store, server: s.server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan(), effectivity: sampleEffectivity({ koine: '台账' }),
      now: () => '2026-12-05T10:00:00Z',
    });
    const ask = (op: 'submit' | 'preview', about: string) => agent.handle({ op, actor: ACTOR, events: [{ type: 'notice.send', subject: A, payload: { to: ['krepi'], about, kind: 'consult' } }] }, '/w/worktrees/koine/0.3-x');
    const send = async (about: string) => expect(await ask('submit', about)).toMatchObject({ ok: true });
    await send('koine#1');
    await s.exporter.tick();
    await send('koine#2');
    // The repository's read of the events file waits until the agent has served another writer.
    const repo = s.deps.repo;
    const read = repo.read.bind(repo);
    let reached!: () => void;
    let release!: () => void;
    const waiting = new Promise<void>(r => (reached = r));
    const held = new Promise<void>(r => (release = r));
    repo.read = async (commit, file) => {
      if (file.startsWith('events/')) {
        reached();
        await held;
      }
      return read(commit, file);
    };
    const tick = s.exporter.tick();
    await waiting;
    // Another writer's event is stored; the next request (a preview) moves the agent's projection on to it.
    await send('koine#3');
    expect(await ask('preview', 'koine#4')).toMatchObject({ ok: true });
    release();
    expect(await tick).toMatchObject({ state: 'exported', head: { seq: 2 } });
    expect(JSON.parse(show(s.origin, 'HEAD.json'))).toMatchObject({ seq: 2 });
    // The snapshot is the replay's of the events up to the batch's last seq, not past it.
    const two = store.mirror().slice(0, 2);
    const want = snapshotFiles(spec, replay(spec, two), Extras.from(spec, two), view(), two).files;
    expect(want.get('snapshot/koine-0.3/notices.tsv')).toContain('koine#2');
    for (const [file, text] of want) expect(show(s.origin, file)).toBe(text);
    expect(show(s.origin, 'snapshot/koine-0.3/notices.tsv')).not.toContain('koine#3');
  });
});
