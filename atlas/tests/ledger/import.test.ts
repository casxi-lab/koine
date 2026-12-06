// The importer, the renderer, the comparison and the continuous mirror (koine/0.3/A05/T02 batch 1:
// D1 and D2; the start record's inventory, progress/data/koine-0.3/a05-t02-inventory.tsv, rows no
// 1–27, and DD-224 by the plan change of 2026-12-06). The samples are the five projects' status pages
// in tests/fixtures/import/ (护栏 8), cut down from koine@b1769d4a, with the records the replay reads;
// each test commits them, with koine's own metadata.md and a tracking.md whose effectivity table it
// chooses, into a temporary repository. Through the agent, events go to the in-memory stand-in of the
// server (agent-fixture.ts); the mirror and the reconciler follow a temporary main merged into with
// `--no-ff`, as GitHub merges.

import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { Store } from '../../ledger/agent/store.ts';
import { Extras, RENDER_MARK, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { compareRendered, normalCell, T57_DESTINATION, unexplained, UNEXPLAINED } from '../../ledger/import/compare.ts';
import { importAt, IMPORTER_ACTOR, parseConfirmed, type Confirmed, type ImportResult } from '../../ledger/import/importer.ts';
import { fromRoot, toRoot } from '../../ledger/import/links.ts';
import { bundlePlan, simulate } from '../../ledger/import/main.ts';
import { Mirror, type MirrorState } from '../../ledger/import/mirror.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { exportRenderer, renderedPath, renderStatus } from '../../ledger/import/render.ts';
import { GitTree } from '../../ledger/import/tree.ts';
import { importDrafts } from '../../ledger/import/write.ts';
import type { ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { CliGit } from '../../ledger/reconcile/git.ts';
import { Reconciler, RECONCILER_ACTOR, type ReconcileState } from '../../ledger/reconcile/reconcile.ts';
import { genesisFacts } from '../../shared/ledger/genesis.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { replay } from '../../shared/ledger/projection.ts';
import { ACTOR, FakeServer, samplePlan, spec } from './agent-fixture.ts';

const LIMIT = { timeout: 60_000 };
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'im-'));
  dirs.push(d);
  return d;
};

const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid', GIT_AUTHOR_DATE: '2026-12-06T08:00:00Z', GIT_COMMITTER_DATE: '2026-12-06T08:00:00Z' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: GIT_ENV }).trim();

const METADATA = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
const SAMPLES = fileURLToPath(new URL('../fixtures/import/', import.meta.url));
const PROJECTS = ['kalyx', 'koine', 'kosmo', 'krepi', 'kyto'];
const STAGES: Record<string, string> = { kalyx: '0.2', koine: '0.3', kosmo: '0.1', krepi: '0.1', kyto: '0.1' };
const TS = tableSpecOf(METADATA, '0'.repeat(40));
const names = (t: string) => TS.names(t);
const LOCATION = new RegExp(spec.shapes.location);

/** tracking.md with the effectivity table (T55) only. */
const tracking = (rows: Record<string, string>) =>
  ['# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', ...Object.entries(rows).map(([p, s]) => `| ${p} | ${STAGES[p]} | ${s} |`), ''].join('\n');

/** The criteria of the samples' tasks (the plan view koine/0.3/A03/T01 wires; here a sample). */
const CRITERIA: Record<string, string[]> = {
  'koine/0.3/G00/T03': ['D1', 'D2'], 'koine/0.3/A05/T00': ['D1'], 'koine/0.3/A05/T01': ['D1', 'D2'],
  'kalyx/0.2/F00/T00': ['D1'], 'kosmo/0.1/F00/T00': ['D1'], 'kyto/0.1/E00/T00': ['D1'], 'krepi/0.1/F00/T00': ['D1'], 'krepi/0.1/V00/T00': ['D1'],
};
const plan: ReconcilePlan = { ...samplePlan(), criteria: t => CRITERIA[t] ?? ['D1', 'D2'], cancelled: () => false };
const planAt = () => plan;

/** A repository holding the samples (and `files`), committed once; with origin and the agent's clone when `remote`. */
class Repo {
  readonly work: string;
  readonly origin?: string;
  readonly clone?: string;
  private n = 0;
  constructor(rows: Record<string, string> = Object.fromEntries(PROJECTS.map(p => [p, '影子'])), files: Record<string, string> = {}, o: { samples?: boolean; remote?: boolean } = {}) {
    const d = tmp();
    this.work = path.join(d, 'work');
    mkdirSync(this.work);
    if (o.samples !== false) cpSync(SAMPLES, this.work, { recursive: true });
    this.write({ 'docs/governance/metadata.md': METADATA, 'docs/governance/tracking.md': tracking(rows), ...files });
    git(this.work, 'init', '-q', '-b', 'main');
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', 'root');
    if (o.remote) {
      this.origin = path.join(d, 'origin.git');
      this.clone = path.join(d, 'clone');
      execFileSync('git', ['clone', '-q', '--bare', this.work, this.origin], { env: GIT_ENV });
      git(this.work, 'remote', 'add', 'origin', this.origin);
      git(this.work, 'fetch', '-q', 'origin');
      execFileSync('git', ['clone', '-q', this.origin, this.clone], { env: GIT_ENV, stdio: 'ignore' });
    }
  }
  write(files: Record<string, string>): void {
    for (const [p, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(this.work, p)), { recursive: true });
      writeFileSync(path.join(this.work, p), text);
    }
  }
  read(p: string): string {
    return readFileSync(path.join(this.work, p), 'utf8');
  }
  head(): string {
    return git(this.work, 'rev-parse', 'main');
  }
  /** A pull request merged with `--no-ff` (the first parent is main); returns the merge commit. */
  merge(files: Record<string, string>): string {
    const branch = `pr-${++this.n}`;
    git(this.work, 'checkout', '-q', '-b', branch, 'main');
    this.write(files);
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', `change ${this.n}`);
    git(this.work, 'checkout', '-q', 'main');
    git(this.work, 'merge', '-q', '--no-ff', '-m', `Merge pull request #${this.n}`, branch);
    if (this.origin) git(this.work, 'push', '-q', 'origin', 'main');
    return this.head();
  }
  table(rows: Record<string, string>): string {
    return this.merge({ 'docs/governance/tracking.md': tracking(rows) });
  }
  /** A page with one row's text replaced. */
  edit(p: string, from: string, to: string): Record<string, string> {
    const text = this.read(p);
    if (!text.includes(from)) throw new Error(`${p} has no ${from}`);
    return { [p]: text.replace(from, to) };
  }
}

const imported = (r: Repo, commit = r.head(), o: { projects?: string[]; confirmed?: Confirmed[] } = {}) =>
  importAt({ spec, tree: new GitTree(r.work, commit), git: new CliGit(r.work), projects: o.projects, planAt, effectiveDay: () => undefined, confirmed: o.confirmed });

const draftsOf = (res: ImportResult, commit: string) => importDrafts({ spec, commit, projects: res.projects, facts: res.facts, replay: res.replay, claims: res.claims }, []);

const factsOf = (res: ImportResult, project: string, fact: string) => res.facts.filter(f => f.project === project && f.fact === fact);
const factOf = (res: ImportResult, fact: string, id: string) => res.facts.find(f => f.fact === fact && (f.value.id === id || f.value.task === id || f.value.prefix === id));
const candidatesOf = (res: ImportResult, subject: string) => res.candidates.filter(c => c.subject === subject);

/** The pages of a project at the repository's work tree, as compareRendered takes them. */
function pagesOf(r: Repo, res: ImportResult, project: string): { pages: Map<string, string>; index: string } {
  const p = res.projects.find(x => x.project === project)!;
  return { pages: new Map([p.page, ...p.pages].map(x => [x, r.read(x)])), index: p.page };
}

describe('the import of the five samples (D1: no 1–22)', () => {
  it('reads each project at the pinned commit: one genesis fact per row, each with its line (no 1–4, 16, 20, 21)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    expect(res.hold).toBeUndefined();
    expect(res.projects.map(p => `${p.project}-${p.stage}`)).toEqual(['kalyx-0.2', 'koine-0.3', 'kosmo-0.1', 'krepi-0.1', 'kyto-0.1']);
    expect(res.projects.find(p => p.project === 'krepi')!.pages).toEqual(['progress/projects/krepi-0.1-f00.md', 'progress/projects/krepi-0.1-v00.md']);
    expect(res.projects.find(p => p.project === 'koine')!.closed).toEqual(['progress/projects/koine-0.2.md']);
    // One fact per row of the seven tables (krepi's task rows on its milestone pages).
    const count = (p: string, f: string) => factsOf(res, p, f).length;
    expect([count('koine', 'milestone.row'), count('koine', 'task.row'), count('koine', 'decision.row'), count('koine', 'finding.row'), count('koine', 'slots.set')]).toEqual([3, 6, 3, 7, 1]);
    expect([count('krepi', 'milestone.row'), count('krepi', 'task.row'), count('krepi', 'decision.row'), count('krepi', 'finding.row'), count('krepi', 'slots.set')]).toEqual([2, 4, 3, 4, 0]);
    expect(factsOf(res, 'krepi', 'task.row').map(f => f.value.page)).toEqual(['progress/projects/krepi-0.1-f00.md', 'progress/projects/krepi-0.1-f00.md', 'progress/projects/krepi-0.1-v00.md', 'progress/projects/krepi-0.1-v00.md']);
    // Each with the line it was read from, at the pinned commit (koine@<commit>:<path>:<line>).
    for (const f of res.facts) expect(f.source).toMatch(LOCATION);
    const row = factOf(res, 'task.row', 'koine/0.3/A05/T01')!;
    const line = r.read('progress/projects/koine-0.3.md').split('\n').findIndex(l => l.startsWith('| koine/0.3/A05/T01 ')) + 1;
    expect(row.source).toBe(`koine@${c.slice(0, 8)}:progress/projects/koine-0.3.md:${line}`);
    expect(row.value).toMatchObject({ id: 'koine/0.3/A05/T01', work: 'IN PROGRESS', result: 'NOT RUN', after: 'koine/0.3/A05/T00' });
    // the slots of T54 (OD-D285 question 2)
    expect(factsOf(res, 'koine', 'slots.set')[0].value).toMatchObject({ slots: 6, decision: 'OD-D274', date: '2026-12-05' });
    // the scripts' inputs, with SHA-256 (no 21)
    expect(res.inputs.map(i => i.path)).toContain('progress/projects/krepi-0.1-v00.md');
    for (const i of res.inputs) expect(i.sha256).toMatch(/^[0-9a-f]{64}$/);
    // Every event within the limits (no 2: ≤16 KiB each).
    for (const d of draftsOf(res, c)) expect(Buffer.byteLength(jcs({ ...d, sig: `${'A'.repeat(86)}==` }), 'utf8')).toBeLessThanOrEqual(spec.limits.eventBytes);
  });

  it('the same commit gives the same events byte for byte; a later commit does not change it (no 1)', LIMIT, async () => {
    const r = new Repo();
    const a = r.head();
    const first = jcs(draftsOf(await imported(r, a), a));
    const b = r.merge(r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 已开工，未勾选（改）；'));
    expect(jcs(draftsOf(await imported(r, a), a))).toBe(first);
    expect(jcs(draftsOf(await imported(r, b), b))).not.toBe(first);
  });

  it('findings: the state as the page has it, RESOLVED only from a record, the closed koine stage\'s OPEN rows (no 4–8)', LIMIT, async () => {
    const r = new Repo();
    const res = await imported(r);
    const state = (id: string) => factOf(res, 'finding.row', id)!.value;
    // ABSORBED, DEFERRED as on the page; RESOLVED where a record's resolves gives it (DD-210, UD-01, KD-03, KD-07)
    expect([state('DD-214').state, state('DD-205').state, state('DD-210').state, state('UD-01').state, state('KD-03').state]).toEqual(['ABSORBED', 'DEFERRED', 'RESOLVED', 'RESOLVED', 'RESOLVED']);
    // not RESOLVED on the page, though an old resolves lists it: the page's state (MD-26, kyto)
    expect(state('MD-26').state).toBe('ABSORBED');
    // RESOLVED on the page, no record lists it: OPEN until the backfill record, a candidate 等补记录 (DD-201, KD-05)
    for (const id of ['DD-201', 'KD-05']) {
      expect(state(id).state).toBe('OPEN');
      expect(candidatesOf(res, id).find(c => c.field === 'state')?.reason).toMatch(/^等补记录/);
    }
    // severity: 未分级 before SEVERITY_FROM without a prefix, the level words of 建议归属 not read (DD-200); graded rows
    expect([state('DD-200').severity, state('DD-224').severity, state('KD-300').severity, state('MD-05').severity]).toEqual(['未分级', '中', '高', '未分级']);
    // T61's attributes; 承接任务 — is no task (kyto), a compound source cell is kept as written (krepi)
    expect(state('MD-05').assignees).toEqual([]);
    expect(state('KD-300')).toMatchObject({ stage: 'krepi/0.1', date: '2026-12-03', assignees: ['krepi/0.1/F00/T01', 'krepi/0.1/V00/T01'], origin: '`krepi/0.1/F00/T01` 批 1；`koine#900` 的征询' });
    // the closed koine 0.2: its OPEN row with its old stage, marked; the disposed and DEFERRED rows not imported
    expect(state('DD-150')).toMatchObject({ stage: 'koine/0.2', closed_stage: true, state: 'OPEN', page: 'progress/projects/koine-0.2.md' });
    expect(factOf(res, 'finding.row', 'DD-116')).toBeUndefined();
    // the importer's effective claims: what no evidence key carries (DD-205 DEFERRED, MD-26 ABSORBED); DD-214's is a record's
    expect(res.claims.filter(c => c.claim === 'finding').map(c => [c.subject, c.values, c.record])).toEqual([
      ['DD-205', { defers: ['DD-205'] }, 'progress/history/koine/2026-12-06-a05-t01-start.md'],
      ['MD-26', { absorbs: ['MD-26'] }, 'progress/history/kyto/2026-11-20-e00-t00-close.md'],
    ]);
  });

  it('the candidate table: the line, where the value came from and why someone looks (no 9, 10, 13, 17, 22)', LIMIT, async () => {
    const r = new Repo();
    const res = await imported(r);
    for (const c of res.candidates) {
      expect(c.source).toMatch(LOCATION);
      expect(c.value_source).not.toBe('');
      expect(c.reason).not.toBe('');
    }
    // kosmo's sources from the findings intro (the extractor's reading)
    expect(candidatesOf(res, 'UD-02').find(c => c.field === 'origin')).toMatchObject({ value_source: '节导言', value: 'progress/history/kosmo/2026-11-08-founding.md' });
    // TRANSFERRED: the other project's number from its confirmation, not from 建议归属 (CD-26)
    expect(candidatesOf(res, 'CD-26').map(c => c.field)).toEqual(['to_id']);
    expect(factOf(res, 'finding.row', 'CD-26')!.value.to_id).toBeUndefined();
    const confirmed = parseConfirmed('subject\tfield\tvalue\nCD-26\tto_project\tkrepi\nCD-26\tto_id\tKD-120\n');
    const again = await imported(r, r.head(), { confirmed });
    expect(factOf(again, 'finding.row', 'CD-26')!.value).toMatchObject({ to_project: ['krepi'], to_id: ['KD-120'] });
    expect(candidatesOf(again, 'CD-26')).toEqual([]);
    // relative links rebased to the root by the page's place (no 10)
    expect(factOf(res, 'finding.row', 'DD-224')!.value.origin).toBe('`koine/0.3/A05/T01` [批 1](/progress/history/koine/2026-12-04-a05-t00-start.md#发现)');
    // a BLOCKED task's stop record: a fact, rule and until stay —, a candidate (no 13)
    expect(factOf(res, 'task.stop', 'koine/0.3/C00/T05')!.value).toEqual({ task: 'koine/0.3/C00/T05', record: 'progress/history/koine/2026-12-05-c00-t05-stop.md', rule: '—', until: '—' });
    expect(candidatesOf(res, 'koine/0.3/C00/T05').map(c => c.field)).toContain('stop.until');
    // koine's wait tag in 下一步 (OD-D285 question 3), and the other waits to the candidate table
    expect(factOf(res, 'wait.set', 'koine/0.3/G00/T04')!.value).toEqual({ task: 'koine/0.3/G00/T04', reason: 'owner-decision', criteria: [], on: '—', until: '—' });
    expect(candidatesOf(res, 'koine/0.3/A05/T01').map(c => c.field)).toContain('wait');
    expect(factsOf(res, 'kosmo', 'wait.set')).toEqual([]);
    // the tasks and criteria of an open decision are no column (OD-D290, OD-U83, OD-K62)
    for (const id of ['OD-D290', 'OD-U83', 'OD-K62']) expect(candidatesOf(res, id).map(c => c.field)).toEqual(['tasks']);
  });

  it('each prefix\'s highest number mentioned on pages, records, ADRs and data files is the floor (no 14)', LIMIT, async () => {
    const r = new Repo();
    const res = await imported(r);
    const floor = (prefix: string) => factOf(res, 'id.floor', prefix)!;
    // DD-231 only in a record's body, KD-310 and OD-K70 only in an ADR
    expect(floor('DD').value.max).toBe(231);
    expect(floor('DD').source).toMatch(/:progress\/history\/koine\/2026-12-05-g00-t04-start\.md:[0-9]+$/);
    expect([floor('KD').value.max, floor('OD-K').value.max, floor('OD-D').value.max, floor('MD').value.max]).toEqual([310, 70, 290, 26]);
    expect(floor('KD').source).toMatch(/:docs\/decisions\/0099-import-sample\.md:[0-9]+$/);
  });

  it('the replay of the records gives starts, checks and closes; the importer\'s close only where no record gives it (no 11, 12)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    for (const d of res.replay) {
      expect(d).toMatchObject({ mode: 'derived', source: 'reconciler' });
      expect(d.id).toMatch(new RegExp(`^im-${c.slice(0, 12)}-`));
    }
    const g = replay(spec, simulate(draftsOf(res, c))).groups.main;
    const work = (t: string) => [g.tasks[t]?.work, g.tasks[t]?.result];
    expect(work('koine/0.3/G00/T03')).toEqual(['COMPLETE', 'PASS']);
    expect(work('kalyx/0.2/F00/T00')).toEqual(['COMPLETE', 'QUALIFIED']);
    expect(work('koine/0.3/A05/T01')).toEqual(['IN PROGRESS', 'NOT RUN']);
    expect(work('koine/0.3/C00/T05')).toEqual(['BLOCKED', 'NOT RUN']);
    // A05/T00's close record predates `result`: the result is the page's, an effective claim of the importer
    expect(res.claims.filter(x => x.claim === 'close').map(x => [x.subject, x.values, x.record])).toEqual([
      ['koine/0.3/A05/T00', { result: 'PASS' }, 'progress/history/koine/2026-12-05-a05-t00-close.md'],
    ]);
    expect(work('koine/0.3/A05/T00')).toEqual(['COMPLETE', 'PASS']);
    // the replay against the page: a row the records do not give is a candidate, and its difference goes there
    const b = r.merge(r.edit('progress/projects/kyto-0.1.md', '| kyto/0.1/E00/T01 | PLANNED |', '| kyto/0.1/E00/T01 | IN PROGRESS |'));
    const later = await imported(r, b);
    expect(candidatesOf(later, 'kyto/0.1/E00/T01').find(x => x.field === 'work')?.reason).toMatch(/the replayed records give PLANNED, the page IN PROGRESS/);
    const events = simulate(draftsOf(later, b));
    const page = renderStatus({ spec, names }, 'kyto', '0.1', events);
    const diffs = compareRendered({ ts: TS, project: 'kyto', commit: b, ...pagesOf(r, later, 'kyto'), rendered: page, renderedPath: renderedPath('kyto', '0.1'), candidates: later.candidates });
    expect(diffs.filter(d => d.id === 'kyto/0.1/E00/T01').map(d => d.destination)).toEqual([candidatesOf(later, 'kyto/0.1/E00/T01').find(x => x.field === 'work')!.reason]);
    expect(unexplained(diffs)).toEqual([]);
    // COMPLETE on the page without a close record: no close is imported (its work state and result differ, one candidate)
    const c2 = r.merge(r.edit('progress/projects/kalyx-0.2.md', '| kalyx/0.2/F01/T00 | PLANNED | NOT RUN |', '| kalyx/0.2/F01/T00 | COMPLETE | PASS |'));
    const third = await imported(r, c2);
    expect(third.claims.some(x => x.subject === 'kalyx/0.2/F01/T00')).toBe(false);
    const reason = candidatesOf(third, 'kalyx/0.2/F01/T00').find(x => x.field === 'result')!.reason;
    expect(reason).toMatch(/no close record of the task/);
    const kalyx = renderStatus({ spec, names }, 'kalyx', '0.2', simulate(draftsOf(third, c2)));
    const d2 = compareRendered({ ts: TS, project: 'kalyx', commit: c2, ...pagesOf(r, third, 'kalyx'), rendered: kalyx, renderedPath: renderedPath('kalyx', '0.2'), candidates: third.candidates });
    expect(d2.map(d => [d.id, d.kind, d.destination])).toEqual([['kalyx/0.2/F01/T00', 'cells', reason]]);
  });

  it('a commit the plan view does not know holds the import, and nothing is written (no 11)', LIMIT, async () => {
    const r = new Repo();
    const unknown: ReconcilePlan = { ...plan, criteria: () => undefined };
    const res = await importAt({ spec, tree: new GitTree(r.work, r.head()), git: new CliGit(r.work), planAt: () => unknown, effectiveDay: () => undefined });
    expect(res.hold?.code).toBe('plan-unknown');
    // the bundle's plan view (the command's stand-in for koine/0.3/A03/T01)
    const data = tmp();
    writeFileSync(path.join(data, 'core.json'), JSON.stringify({ entities: [{ kind: 'task', id: 'koine/0.3/A05/T00', criteria: ['koine/0.3/A05/T00#D1', 'koine/0.3/A05/T00#D2'], cancelled: false }] }));
    expect(bundlePlan(data).criteria('koine/0.3/A05/T00')).toEqual(['D1', 'D2']);
    expect(bundlePlan(data).criteria('koine/0.3/A05/T01')).toBeUndefined();
  });
});

describe('the command (D1: no 21)', () => {
  it('writes the events, candidates, held closes, rendered pages and differences, with the SHA-256 of its script, its inputs and its outputs', { timeout: 180_000 }, async () => {
    const r = new Repo();
    const out = path.join(tmp(), 'out');
    const data = tmp();
    // the bundle's plan view stands in for koine/0.3/A03/T01's: the samples' tasks and their criteria
    const all = (await imported(r)).facts.filter(f => f.fact === 'task.row').map(f => String(f.value.id));
    writeFileSync(path.join(data, 'core.json'), JSON.stringify({ entities: all.map(id => ({ kind: 'task', id, criteria: plan.criteria(id)!.map(c => `${id}#${c}`) })) }));
    const atlas = fileURLToPath(new URL('../../', import.meta.url));
    let code = 0;
    let stdout = '';
    try {
      stdout = execFileSync(path.join(atlas, 'node_modules', '.bin', 'tsx'), ['ledger/import/main.ts', '--repo', r.work, '--out', out, '--data', data], { cwd: atlas, encoding: 'utf8', timeout: 170_000 });
    } catch (e) {
      code = (e as { status: number }).status;
      stdout = String((e as { stdout: string }).stdout);
    }
    const summary = JSON.parse(stdout) as { commit: string; unexplained: number; script: Record<string, string>; inputs: { path: string; sha256: string }[]; outputs: Record<string, string>; hold?: unknown };
    expect(code).toBe(0);
    expect(summary.hold).toBeUndefined();
    expect(summary.unexplained).toBe(0);
    expect(summary.commit).toBe(r.head());
    expect(Object.keys(summary.script)).toContain('ledger/import/importer.ts');
    for (const [name, sha] of Object.entries(summary.outputs)) expect(createHash('sha256').update(readFileSync(path.join(out, name))).digest('hex')).toBe(sha);
    expect(Object.keys(summary.outputs).sort()).toEqual(['candidates.tsv', 'differences.tsv', 'events.jsonl', 'held.json', ...PROJECTS.map(p => `render/${p}-${STAGES[p]}.md`)].sort());
    for (const i of summary.inputs) expect(createHash('sha256').update(r.read(i.path)).digest('hex')).toBe(i.sha256);
    expect(readFileSync(path.join(out, 'candidates.tsv'), 'utf8').split('\n')[0]).toBe('project\tsubject\tfield\tvalue\tsource\tvalue_source\treason');
  });
});

describe('the rendered page and the comparison (D1: no 15, 18, 19)', () => {
  it('each sample\'s rendered page equals its page in the seven tables but for the differences each with where it goes (no 19, 20)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    const events = simulate(draftsOf(res, c));
    const all = [];
    for (const p of res.projects) {
      const page = renderStatus({ spec, names }, p.project, p.stage, events);
      // the head says it is generated and not authoritative (no 18)
      expect(page.split('\n').slice(0, 5).some(l => l.includes(RENDER_MARK))).toBe(true);
      // the exception sections and the head's lines are not rendered (no 15)
      for (const not of ['版本检查点', '样件登记', '每周运行', '下一步']) expect(page).not.toContain(not);
      all.push(...compareRendered({ ts: TS, project: p.project, commit: c, ...pagesOf(r, res, p.project), rendered: page, renderedPath: renderedPath(p.project, p.stage), candidates: res.candidates, recorded: res.carry.recorded }));
    }
    expect(unexplained(all)).toEqual([]);
    // what differs: the rows that wait for a backfill record (等补记录), and T57's recorded_in against 记入 (the known difference, D4)
    expect(all.filter(d => d.kind !== 'recorded_in').map(d => [d.project, d.table, d.id, d.kind])).toEqual([
      ['koine', 'open-findings', 'DD-201', 'extra'], ['koine', 'disposed-findings', 'DD-201', 'missing'],
      ['krepi', 'open-findings', 'KD-05', 'extra'], ['krepi', 'disposed-findings', 'KD-05', 'missing'],
    ]);
    for (const d of all.filter(x => x.kind !== 'recorded_in')) expect(d.destination).toMatch(/^等补记录/);
    expect(all.filter(d => d.kind === 'recorded_in').map(d => [d.id, d.page, d.rendered, d.destination])).toEqual([
      ['OD-D274', 'progress/history/koine/2026-12-05-a05-t00-close.md', 'progress/history/koine/2026-12-05-g00-t04-start.md', T57_DESTINATION],
      ['OD-M12', 'progress/history/kyto/2026-11-20-e00-t00-close.md', '-', T57_DESTINATION],
    ]);
  });

  it('three differences of writing are taken out, and only these (OD-D285 question 2)', () => {
    const page = 'progress/projects/koine-0.3.md';
    // white space at a cell's ends, a relative link's target from either page, inline code's backticks
    expect(normalCell('  `koine/0.3/A05/T01`  ', page)).toBe('koine/0.3/A05/T01');
    expect(normalCell('[开工](../history/koine/x.md#a)', page)).toBe(normalCell('[开工](../../progress/history/koine/x.md#a)', renderedPath('koine', '0.3')));
    expect(toRoot('[开工](../history/koine/x.md#a) [同页](#发现登记) [外](https://example.invalid/a)', page)).toBe('[开工](/progress/history/koine/x.md#a) [同页](#发现登记) [外](https://example.invalid/a)');
    expect(fromRoot('[开工](/progress/history/koine/x.md#a)', renderedPath('koine', '0.3'))).toBe('[开工](../../progress/history/koine/x.md#a)');
    // anything else is a difference
    expect(normalCell('已开工', page)).not.toBe(normalCell('已开工。', page));
    const header = '| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n';
    const original = `# p\n\n## 任务\n\n${header}| \`koine/0.3/A05/T01\` | IN PROGRESS | NOT RUN | [开工](../history/koine/x.md) |\n`;
    const same = `# r\n\n## 任务\n\n${header}|koine/0.3/A05/T01|  IN PROGRESS  |NOT RUN|[开工](../../progress/history/koine/x.md)|\n`;
    const other = `# r\n\n## 任务\n\n${header}| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN | [开工](../../progress/history/koine/y.md) |\n`;
    const cmp = (rendered: string) => compareRendered({ ts: TS, project: 'koine', commit: '0'.repeat(40), pages: new Map([[page, original]]), index: page, rendered, renderedPath: renderedPath('koine', '0.3'), candidates: [] });
    expect(cmp(same)).toEqual([]);
    expect(cmp(other).map(d => [d.kind, d.destination])).toEqual([['cells', UNEXPLAINED]]);
  });

  it('the export writes status.md through `render` from the imported facts, and T60 from the imported slots (no 16, 18)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    const events = simulate(draftsOf(res, c));
    const p = replay(spec, events);
    const view: ExportView = {
      columns: t => TS.names(t), stages: new Map(Object.entries(STAGES)), planTasks: () => undefined, inActiveSlot: () => undefined,
      render: exportRenderer(() => ({ spec, names })),
    };
    const snap = snapshotFiles(spec, p, Extras.from(spec, events), view, events);
    const status = snap.files.get('snapshot/koine-0.3/status.md')!;
    expect(status).toBe(renderStatus({ spec, names }, 'koine', '0.3', events));
    expect(snap.files.get('snapshot/koine-0.3/slots.tsv')).toBe(`slots\tdecision\tdate\tseq\n6\tOD-D274\t2026-12-05\t${p.groups.main.slots.koine.seq}\n`);
    expect(snap.files.get('snapshot/kyto-0.1/slots.tsv')).toBeUndefined();
    // the decisions imported are T57's rows (asked and answered)
    expect(snap.files.get('snapshot/koine-0.3/decisions.tsv')!.split('\n').slice(1, -1).map(l => l.split('\t').slice(0, 2))).toEqual([['OD-D274', '已决定'], ['OD-D285', '已决定'], ['OD-D290', '待决']]);
  });
});

/** The agent writing into the stand-in ledger, with the effectivity table of main's head (`head.rows`). */
function ledger(rows: Record<string, string>) {
  const dir = tmp();
  const server = new FakeServer();
  const { privateKey } = generateKeyPairSync('ed25519');
  const store = new Store(path.join(dir, 'state'));
  const head = { rows: { ...rows } };
  let t = 0;
  let mirror: Mirror | undefined;
  const agent = new Agent({
    spec, store, server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan({ slots: [], complete: [] }),
    effectivity: p => (Object.hasOwn(head.rows, p) ? (head.rows[p] as '影子') : undefined),
    now: () => `2026-12-06T12:${String(t++ % 60).padStart(2, '0')}:00Z`, newId: () => `agent-im-${String(++t).padStart(6, '0')}`,
    mirrored: (p, c) => mirror?.mirrored(p, c),
  });
  return { server, store, agent, head, setMirror: (m: Mirror) => (mirror = m) };
}

describe('the import through the agent (D1: no 2, 12)', () => {
  it('writes the facts, the replay and the claims; the same import again writes nothing new', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    const l = ledger(Object.fromEntries(PROJECTS.map(p => [p, '影子'])));
    const out = await l.agent.runInternal('importer', IMPORTER_ACTOR, events => importDrafts({ spec, commit: c, projects: res.projects, facts: res.facts, replay: res.replay, claims: res.claims }, events));
    expect(Array.isArray(out) && out.every(o => o.status === 'stored')).toBe(true);
    const ev = l.server.events;
    expect(ev.filter(e => e.type === 'genesis').every(e => e.source === 'importer' && e.mode === 'derived')).toBe(true);
    expect(ev.filter(e => String(e.id).startsWith('im-')).every(e => e.source === 'reconciler' && e.mode === 'derived')).toBe(true);
    expect(ev.filter(e => e.type === 'claim.confirm' && e.source === 'importer').map(e => e.subject)).toEqual(['koine/0.3/A05/T00', 'DD-205', 'MD-26']);
    // the importer's close is guarded against its genesis row, written before it (OD-D285 question 4)
    const close = ev.find(e => e.source === 'importer' && e.subject === 'koine/0.3/A05/T00')!;
    const row = ev.find(e => e.type === 'genesis' && (e.payload.value as Record<string, unknown>).id === 'koine/0.3/A05/T00')!;
    expect(row.seq).toBeLessThan(close.seq);
    expect(String(close.note)).toMatch(/^导入：koine@/);
    const n = ev.length;
    const again = await l.agent.runInternal('importer', IMPORTER_ACTOR, events => importDrafts({ spec, commit: c, projects: res.projects, facts: res.facts, replay: res.replay, claims: res.claims }, events));
    expect(Array.isArray(again) && again.every(o => o.status === 'skipped')).toBe(true);
    expect(l.server.events.length).toBe(n);
  });
});

describe('the continuous mirror (D2: no 23–27) and the held closes (DD-224)', () => {
  /** main with the koine sample, its import commit (`since`) adding koine's row, the agent, the mirror and the reconciler. */
  function world(o: { before?: (r: Repo) => void } = {}) {
    const r = new Repo({}, {}, { remote: true });
    o.before?.(r);
    const since = r.table({ koine: '影子' });
    const l = ledger({ koine: '影子' });
    let mirrorState: MirrorState | undefined;
    let reconcileState: ReconcileState | undefined;
    const cli = () => new CliGit(r.clone!);
    let reconciler: Reconciler | undefined;
    const mirror = new Mirror({
      spec: () => spec, repo: r.clone!, git: cli(), write: compute => l.agent.runInternal('importer', IMPORTER_ACTOR, compute), planAt, effectiveDay: () => undefined,
      state: { load: () => mirrorState, save: s => (mirrorState = JSON.parse(JSON.stringify(s)) as MirrorState) }, since,
      target: () => {
        const t = reconciler?.reconciledThrough();
        return typeof t === 'string' ? t : undefined;
      },
      now: () => '2026-12-06T12:00:00Z',
    });
    l.setMirror(mirror);
    reconciler = new Reconciler({
      spec: () => spec, git: cli(), events: () => l.store.mirror(), write: compute => l.agent.runInternal('reconciler', RECONCILER_ACTOR, compute),
      planAt, findingsAt: () => ({ assignees: () => undefined }), effectiveDay: () => undefined,
      state: { load: () => reconcileState, save: s => (reconcileState = JSON.parse(JSON.stringify(s)) as ReconcileState) },
      imported: () => mirror.held(), since, now: () => '2026-12-06T12:00:00Z',
    });
    /** One round as the agent runs it: the mirror, then the reconciler, then the mirror up to it. */
    const round = async () => {
      await mirror.tick();
      await reconciler!.tick();
      return mirror.tick();
    };
    const after = (n: number) => l.server.events.slice(n);
    return { r, l, mirror, reconciler, since, round, after, state: () => mirrorState };
  }

  it('the first round imports at the start commit; the reconciler waits for it (DD-224)', LIMIT, async () => {
    const w = world();
    expect(await w.reconciler.tick()).toMatchObject({ stopped: 'import' });
    await w.round();
    expect(w.state()).toMatchObject({ start: w.since, imported: { koine: w.since }, through: w.since });
    expect(genesisFacts(spec, w.l.server.events).get('koine')!.size).toBeGreaterThan(20);
    expect(genesisFacts(spec, w.l.server.events).has('kalyx')).toBe(false);
    // its state lost, the import is not done again over a ledger that holds its facts
    const n = w.l.server.events.length;
    const lost = new Mirror({
      spec: () => spec, repo: w.r.clone!, git: new CliGit(w.r.clone!), write: compute => w.l.agent.runInternal('importer', IMPORTER_ACTOR, compute), planAt, effectiveDay: () => undefined,
      state: { load: () => undefined, save: () => undefined }, since: w.since, target: () => undefined, now: () => '2026-12-06T12:00:00Z',
    });
    expect(await lost.tick()).toMatchObject({ stopped: 'state-lost' });
    expect(lost.held()).toBeUndefined();
    expect(w.l.server.events.length).toBe(n);
  });

  it('after a merge only what differs is written: one changed row is one event (no 23)', LIMIT, async () => {
    const w = world();
    await w.round();
    const n = w.l.server.events.length;
    w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    await w.round();
    const written = w.after(n);
    expect(written.map(e => [e.type, (e.payload as Record<string, unknown>).fact])).toEqual([['genesis', 'task.row']]);
    expect((written[0].payload as { value: { cells: string[] } }).value.cells[3]).toMatch(/^批 1 开了；/);
    // a merged record: its replay, `derived` (the reconciler's own events are shadow)
    const m = w.l.server.events.length;
    w.r.merge({ 'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n' });
    await w.round();
    const derived = w.after(m).filter(e => e.mode === 'derived');
    expect(derived.map(e => [e.type, e.subject, e.source])).toEqual([
      ['claim.confirm', 'koine/0.3/A05/T01', 'reconciler'], ['record.merged', 'progress/history/koine/2026-12-07-a05-t01-batch1.md', 'reconciler'],
    ]);
    expect(w.after(m).filter(e => e.mode === 'shadow').map(e => e.type)).toEqual(['claim.confirm', 'record.merged']);
  });

  it('each prefix\'s floor rises with the numbers a merge brings (no 24); a row gone is removed', LIMIT, async () => {
    const w = world();
    await w.round();
    const n = w.l.server.events.length;
    const page = w.r.read('progress/projects/koine-0.3.md');
    const row = '| DD-240 | 2026-12-07 | OPEN | `koine/0.3/A05/T01` 批 1 | （中）新登记的发现 | 由 `koine/0.3/A05/T02` 承接 | `koine/0.3/A05/T02` |\n';
    w.r.merge({ 'progress/projects/koine-0.3.md': page.replace(/^(\| DD-224 .*\n)/m, `$1${row}`) });
    await w.round();
    const written = w.after(n).map(e => e.payload as { fact: string; value: Record<string, unknown> });
    expect(written.map(p => p.fact).sort()).toEqual(['finding.row', 'id.floor']);
    expect(written.find(p => p.fact === 'id.floor')!.value).toEqual({ prefix: 'DD', max: 240 });
    expect(written.find(p => p.fact === 'finding.row')!.value).toMatchObject({ id: 'DD-240', after: 'DD-224' });
    // the row taken out again: removed, the floor stays
    const m = w.l.server.events.length;
    w.r.merge({ 'progress/projects/koine-0.3.md': page });
    await w.round();
    expect(w.after(m).map(e => (e.payload as { value: Record<string, unknown> }).value)).toEqual([{ id: 'DD-240', removed: true }]);
    expect(replay(spec, w.l.server.events).groups.main.leases.DD.floor).toBe(240);
  });

  it('the cutover pull request\'s merge is imported again before the cutover; after it the project is not mirrored; after a rollback it is (no 25–27)', LIMIT, async () => {
    const w = world();
    await w.round();
    // the cutover pull request registers DD-245 in git; its merge still reads 影子 on its first parent
    const cut = w.r.merge({
      'docs/governance/tracking.md': tracking({ koine: '台账' }),
      'progress/projects/koine-0.3.md': w.r.read('progress/projects/koine-0.3.md').replace('（中）对账器首次启动', '（中）对账器首次启动（DD-245 由切换 PR 登记）'),
    });
    w.l.head.rows = { koine: '台账' };
    const cutover = { type: 'cutover', subject: 'koine', project: 'koine', payload: { stage: '0.3', commit: cut, deadline: '2027-01-05' } };
    const submit = () => w.l.agent.handle({ op: 'submit', cwd: '/w/worktrees/koine/0.3-c01-t00', actor: ACTOR, events: [cutover] });
    // before the mirror reached it: refused
    expect(await submit()).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'not-mirrored' }] });
    const n = w.l.server.events.length;
    await w.round();
    expect(w.mirror.mirrored('koine', cut)).toBe(true);
    expect(w.after(n).some(e => e.type === 'genesis' && (e.payload as { value: Record<string, unknown> }).value.max === 245)).toBe(true);
    expect(await submit()).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    // after the cutover: not mirrored (its records are the reconciler's, in ledger mode)
    const m = w.l.server.events.length;
    w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 未开工 |', '| 未开工（切换后改）|'));
    await w.round();
    expect(w.after(m).filter(e => e.source === 'importer' || e.mode === 'derived')).toEqual([]);
    // the rollback: 已回退 is 影子 again, the mirror resumes after it
    w.r.table({ koine: '已回退' });
    w.l.head.rows = { koine: '已回退' };
    await w.round();
    const k = w.l.server.events.length;
    w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 未开工（切换后改）|', '| 未开工（回退后改）|'));
    await w.round();
    expect(w.after(k).filter(e => e.type === 'genesis').map(e => (e.payload as { fact: string }).fact)).toEqual(['task.row']);
  });

  it('a close merged before the import with a criterion not yet effective is confirmed when a later batch checks it (DD-224)', LIMIT, async () => {
    const close = '---\nkind: close\ndate: 2026-12-06\ntask: koine/0.3/A05/T01\nbatch: 2\ncriteria_checked: [D2]\ncloses: true\nresult: PASS\n---\n\n本批勾选：D2\n';
    let closeCommit = '';
    const w = world({ before: r => (closeCommit = r.merge({ 'progress/history/koine/2026-12-06-a05-t01-close.md': close })) });
    await w.round();
    // the import lists it (record, merge commit, result), the reconciler reads it into held at its first start
    expect(w.mirror.held()).toEqual([{ commit: closeCommit, record: 'progress/history/koine/2026-12-06-a05-t01-close.md', subject: 'koine/0.3/A05/T01', values: { result: 'PASS' } }]);
    expect(w.reconciler.status()?.held).toEqual(w.mirror.held());
    const n = w.l.server.events.length;
    // batch 1, merged after the import, checks D1: the close is confirmed in this commit, by the reconciler and by the mirror
    w.r.merge({ 'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n' });
    await w.round();
    const closes = w.after(n).filter(e => e.type === 'claim.confirm' && (e.payload as { claim: string }).claim === 'close');
    expect(closes.map(e => [e.mode, e.subject, (e.payload as { record: string }).record, (e.payload as { commit: string }).commit])).toEqual([
      ['shadow', 'koine/0.3/A05/T01', 'progress/history/koine/2026-12-06-a05-t01-close.md', closeCommit],
      ['derived', 'koine/0.3/A05/T01', 'progress/history/koine/2026-12-06-a05-t01-close.md', closeCommit],
    ]);
    expect(w.reconciler.status()?.held).toEqual([]);
    // the hourly self-check computes the same events again from the start, with the import's held close
    expect(await w.reconciler.selfCheck()).toEqual({ ok: true, problems: [] });
  });
});
