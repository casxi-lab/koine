// The importer, the renderer, the comparison and the continuous mirror (koine/0.3/A05/T02 batch 1:
// D1 and D2; the start record's inventory, progress/data/koine-0.3/a05-t02-inventory.tsv, rows no
// 1–27, and DD-224 by the plan change of 2026-12-06). The samples are the five projects' status pages
// in tests/fixtures/import/ (护栏 8), cut down from koine@b1769d4a with synthetic rows added, with the
// records the replay reads;
// each test commits them, with koine's own metadata.md and a tracking.md whose effectivity table it
// chooses, into a temporary repository. Through the agent, events go to the in-memory stand-in of the
// server (agent-fixture.ts); the mirror and the reconciler follow a temporary main merged into with
// `--no-ff`, as GitHub merges. Review 1's items are named where a test asserts them (M1–M5, L1, L2, L4).

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Agent, type Kept } from '../../ledger/agent/agent.ts';
import { agentExportView } from '../../ledger/agent/export-view.ts';
import { Store } from '../../ledger/agent/store.ts';
import { Extras, RENDER_MARK, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { compareRendered, normalCell, unexplained, UNEXPLAINED } from '../../ledger/import/compare.ts';
import { resolveDirs, type AnswerSource } from '../../ledger/import/answers.ts';
import { adrFloor, importAt, IMPORTER_ACTOR, parseConfirmed, RECORDED_ELSEWHERE, RECORDED_NONE, RESERVED_FINDING, type Confirmed, type ImportResult } from '../../ledger/import/importer.ts';
import { fromRoot, toRoot } from '../../ledger/import/links.ts';
import { simulate } from '../../ledger/import/main.ts';
import { PlanSource, viewOn } from '../../ledger/plan.ts';
import { stagePlanText } from './plan-fixture.ts';
import { alternate, ANSWERS_UNREAD, founded, Mirror, UNEXPECTED, type MirrorDeps, type MirrorState } from '../../ledger/import/mirror.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { exportRenderer, renderedPath, renderStatus } from '../../ledger/import/render.ts';
import { catFile, GitTree } from '../../ledger/import/tree.ts';
import { importDrafts } from '../../ledger/import/write.ts';
import type { CommitTable, ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { CliGit } from '../../ledger/reconcile/git.ts';
import { Reconciler, RECONCILER_ACTOR, type ReconcileState } from '../../ledger/reconcile/reconcile.ts';
import { reconcileViews } from '../../ledger/reconcile/views.ts';
import { tableSpec, useTableSpecOutsideRuns } from '../../extractor/lib/spec.ts';
import { configureIds, idKeys } from '../../shared/ids.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { genesisFacts } from '../../shared/ledger/genesis.ts';
import { guard, type LedgerState } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { activeSlots, nextSteps, type PlanStage } from '../../shared/ledger/next.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { ACTOR, FakeServer, gitStub, hideObject, KRINO_METADATA, missingFromBatch, samplePlan, spec } from './agent-fixture.ts';

// The replay of shared/ledger/projection.ts, counted (DD-242: the mirror starts a followed commit from a copy of the
// projection the agent keeps, not from a replay); it replays as before.
vi.mock('../../shared/ledger/projection.ts', async importOriginal => {
  const m = await importOriginal<typeof import('../../shared/ledger/projection.ts')>();
  return { ...m, replay: vi.fn(m.replay) };
});
const replays = () => vi.mocked(replay).mock.calls.length;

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

// koine's docs/governance/metadata.md pinned at koine@a5d29ea6 (tests/fixtures/ledger/metadata.md; 0.3's DD-234): the
// importer reads its numbers as floors (no 14), so the live page, which rules write larger numbers into, would move them.
const METADATA = readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8');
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

/**
 * The stage plans of the samples' current stages (koine/0.3/A03/T01: the replay reads the plan at each
 * commit): every task the sample status pages list, with the criteria of CRITERIA (else D1, D2).
 */
async function planPages(): Promise<Record<string, string>> {
  const ids = (await imported(new Repo())).facts.filter(f => f.fact === 'task.row').map(f => String(f.value.id));
  return Object.fromEntries(PROJECTS.map(p => [`plans/${p}-${STAGES[p]}.md`, stagePlanText(p, STAGES[p], ids.filter(id => id.startsWith(`${p}/${STAGES[p]}/`)).map(id => ({ id, criteria: plan.criteria(id) as string[] })))]));
}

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

const imported = (r: Repo, commit = r.head(), o: { projects?: string[]; confirmed?: Confirmed[]; answers?: AnswerSource } = {}) =>
  importAt({ spec, tree: new GitTree(r.work, commit), git: new CliGit(r.work), projects: o.projects, planAt, effectiveDay: () => undefined, confirmed: o.confirmed, answers: o.answers });

/**
 * An artifacts directory with answer files of the samples' decided decisions (koine/0.3/A05/T03 D1): OD-D274 in one
 * file, OD-K61 in two whose later one is certain; the directories given are `koine-03` and `krepi` (this level).
 */
function answersDir(): { src: AnswerSource; art: string; file: (p: string) => string } {
  const art = tmp();
  const put = (p: string, v: Record<string, unknown>) => {
    mkdirSync(path.dirname(path.join(art, p)), { recursive: true });
    writeFileSync(path.join(art, p), `${JSON.stringify(v, null, 2)}\n`);
  };
  const answer = (id: string, number: string[], before: string) => ({
    answer_id: id, number, task: '-', tool: 'AskUserQuestion', asked_by: '样例会话', answered_before: before,
    answers: [{ header: '样例', question: '样例题？', options: [{ label: '推荐 (Recommended)', description: '样例' }], answer: '推荐 (Recommended)' }],
  });
  put('koine-03/owner-answers-od-d274.json', answer('OD-D274', ['OD-D274'], '2026-12-05T18:00:00Z'));
  put('krepi/owner-answers-krepi-349.json', answer('krepi-349', ['OD-K61'], '2026-12-01T10:00Z'));
  put('krepi/owner-answers-krepi-350.json', answer('krepi-350', ['OD-K61'], '2026-12-01T11:00Z'));
  const file = (p: string) => readFileSync(path.join(art, p), 'utf8');
  return { src: resolveDirs(art, [{ dir: 'koine-03', recursive: false }, { dir: 'krepi', recursive: false }]), art, file };
}
const sha256Of = (text: string) => createHash('sha256').update(text).digest('hex');
/** Whether this process is kept out of a file or directory chmod 000 (not when it runs as root). */
const permsHold = typeof process.getuid === 'function' && process.getuid() !== 0;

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

  // koine/0.3/A05/T04 D2 (its design table, progress/data/koine-0.3/a05-t04-design.tsv, rows 5–8): the closed stage's
  // page of the sample (kalyx-0.1.md, in the shape of kalyx 0.2's and kosmo 0.1's): CD-90 OPEN in the open table,
  // CD-91 DEFERRED and CD-92 ABSORBED under 已处置, a task row and a decided row.
  const closedRow = (res: ImportResult, id: string) => {
    const v = factOf(res, 'finding.row', id)?.value;
    return v && { stage: v.stage, table: v.table, state: v.state, closed_stage: v.closed_stage, assignees: v.assignees, page: v.page };
  };
  const rowsWith = (kalyx: string | undefined, koine = '影子') =>
    Object.fromEntries(PROJECTS.filter(p => p !== 'kalyx' || kalyx !== undefined).map(p => [p, p === 'kalyx' ? kalyx! : p === 'koine' ? koine : '影子']));

  it('a closed stage\'s page of a project in 影子: its open rows and the DEFERRED rows under 已处置, with their old stage; nothing else of the page (koine/0.3/A05/T04 D2, rows 5, 6)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    expect(res.projects.find(p => p.project === 'kalyx')!.closed).toEqual(['progress/projects/kalyx-0.1.md']);
    expect(res.projects.find(p => p.project === 'koine')!.closed).toEqual(['progress/projects/koine-0.2.md']);
    for (const p of ['kosmo', 'krepi', 'kyto']) expect(res.projects.find(x => x.project === p)!.closed).toEqual([]);
    const page = 'progress/projects/kalyx-0.1.md';
    expect(closedRow(res, 'CD-90')).toEqual({ stage: 'kalyx/0.1', table: 'open', state: 'OPEN', closed_stage: true, assignees: ['kalyx/0.2/F01/T00'], page });
    expect(closedRow(res, 'CD-91')).toEqual({ stage: 'kalyx/0.1', table: 'disposed', state: 'DEFERRED', closed_stage: true, assignees: [], page });
    const line = (id: string) => r.read(page).split('\n').findIndex(l => l.startsWith(`| ${id} `)) + 1;
    for (const id of ['CD-90', 'CD-91']) expect(factOf(res, 'finding.row', id)!.source).toBe(`koine@${c.slice(0, 8)}:${page}:${line(id)}`);
    // the other disposed rows, the decision tables and the task table of a closed page are not read
    expect(factOf(res, 'finding.row', 'CD-92')).toBeUndefined();
    expect(factOf(res, 'decision.row', 'OD-C01')).toBeUndefined();
    expect(factOf(res, 'task.row', 'kalyx/0.1/F00/T00')).toBeUndefined();
    // a DEFERRED row no record names: as for a current page, a candidate and no effective claim (importer.ts findingRow)
    expect(candidatesOf(res, 'CD-91').map(x => [x.field, x.value])).toEqual([['state', 'DEFERRED']]);
    expect(res.claims.some(x => x.subject === 'CD-91')).toBe(false);
    expect(candidatesOf(res, 'CD-90')).toEqual([]);
  });

  it('the effectivity table of the same commit decides: 已回退 reads as 影子, 台账 or no row reads none; koine\'s closed stages give their open rows only, whatever its row (rows 7, 8)', LIMIT, async () => {
    const ids = (res: ImportResult) => ['CD-90', 'CD-91'].filter(id => factOf(res, 'finding.row', id) !== undefined);
    const back = await imported(new Repo(rowsWith('已回退')));
    expect(ids(back)).toEqual(['CD-90', 'CD-91']);
    expect(closedRow(back, 'CD-91')).toMatchObject({ stage: 'kalyx/0.1', table: 'disposed', state: 'DEFERRED', closed_stage: true });
    for (const rows of [rowsWith('台账'), rowsWith(undefined)]) {
      const res = await imported(new Repo(rows));
      expect(res.projects.find(p => p.project === 'kalyx')!.closed).toEqual([]);
      expect(ids(res)).toEqual([]);
    }
    // koine (ADR-0082 decisions 15–17): DD-150 of the open table, never the DEFERRED DD-116 under 已处置
    for (const koine of ['影子', '台账']) {
      const res = await imported(new Repo(rowsWith('影子', koine)));
      expect(res.projects.find(p => p.project === 'koine')!.closed).toEqual(['progress/projects/koine-0.2.md']);
      expect(closedRow(res, 'DD-150')).toMatchObject({ stage: 'koine/0.2', table: 'open', state: 'OPEN', closed_stage: true });
      expect(factOf(res, 'finding.row', 'DD-116')).toBeUndefined();
    }
  });

  it('reads the 承接任务 column outside a run as in one: the command and the mirror install no spec (koine/0.3/A02/T02)', LIMIT, async () => {
    // tests/lib/spec-setup.ts installs a spec and the id keys for every test file; ledger:import and the mirror run with
    // neither, as a process that has not configured them: the column takes the founded projects of the commit's spec.
    const r = new Repo();
    const inRun = await imported(r);
    const spec0 = tableSpec(), keys0 = idKeys();
    useTableSpecOutsideRuns(undefined);
    configureIds({ repos: [], findings: [], decisions: [] });
    let outside: ImportResult;
    try {
      expect(tableSpec()).toBeUndefined();
      outside = await imported(r);
    } finally {
      useTableSpecOutsideRuns(spec0);
      configureIds(keys0);
    }
    expect(factOf(outside, 'finding.row', 'KD-300')!.value.assignees).toEqual(['krepi/0.1/F00/T01', 'krepi/0.1/V00/T01']);
    expect(outside.facts.filter(f => f.fact === 'finding.row' && (f.value.assignees as string[]).length > 0).length).toBeGreaterThan(0);
    expect(outside.candidates.filter(c => c.field === 'assignees')).toEqual(inRun.candidates.filter(c => c.field === 'assignees'));
    expect(jcs(draftsOf(outside, r.head()))).toBe(jcs(draftsOf(inRun, r.head())));
    expect(jcs(outside.candidates)).toBe(jcs(inRun.candidates));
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
    // T57's recorded_in against 记入, one candidate per decided row they differ on, of two reasons (review 1 M5)
    expect(res.candidates.filter(c => c.field === 'recorded_in').map(c => [c.subject, c.value, c.value_source, c.reason])).toEqual([
      ['OD-D274', 'progress/history/koine/2026-12-05-g00-t04-start.md', '记入', RECORDED_ELSEWHERE],
      ['OD-M12', '—', '记入', RECORDED_NONE],
    ]);
    expect(RECORDED_NONE).toMatch(/^等补记录：没有记录的头列出它/);
    expect(RECORDED_ELSEWHERE).toBe('OD-D287：先列出者为记入处，页上记入格不同，切换前改页或确认');
  });

  it('a stop of kosmo or kyto may be a criterion\'s prerequisite; the values the project confirms flow back at the next import (review 1 M3)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    const KY = 'kyto/0.1/E00/T02';
    const KA = 'kalyx/0.2/F01/T01';
    // kyto's stop record: a task.stop for now, and the candidate wait.reason that says it may be a prerequisite
    expect(factOf(res, 'task.stop', KY)!.value).toEqual({ task: KY, record: 'progress/history/kyto/2026-11-30-e00-t02-stop.md', rule: '—', until: '—' });
    expect(candidatesOf(res, KY).map(x => [x.field, x.value_source])).toEqual([['wait.reason', 'progress/history/kyto/2026-11-30-e00-t02-stop.md']]);
    expect(candidatesOf(res, KY)[0].reason).toMatch(/^可能是判据级前提：是则台账记 wait\.set prerequisite、不记 task\.stop/);
    // koine's stop (no prerequisite reading) and kalyx's owner pause: the rule and until, the decision
    expect(candidatesOf(res, 'koine/0.3/C00/T05').map(x => x.field)).toEqual(['stop.until']);
    expect(factOf(res, 'task.pause', KA)!.value).toEqual({ task: KA, record: 'progress/history/kalyx/2026-12-01-f01-t01-owner-pause.md', decision: '—' });
    expect(candidatesOf(res, KA).map(x => x.field)).toEqual(['pause.decision']);
    // a BLOCKED row's values name the record the candidate named (its value_source; verification 1 N2)
    const STOP = 'progress/history/kyto/2026-11-30-e00-t02-stop.md';
    const C05 = 'progress/history/koine/2026-12-05-c00-t05-stop.md';
    const PAUSE = 'progress/history/kalyx/2026-12-01-f01-t01-owner-pause.md';
    const confirmed = parseConfirmed([
      'subject\tfield\tvalue\trecord',
      `${KY}\twait.reason\tprerequisite\t${STOP}`, `${KY}\twait.on\tkyto/0.1/H01/T01\t${STOP}`, `${KY}\twait.until\t样件到货\t${STOP}`, `${KY}\twait.criteria\tD1\t${STOP}`,
      `koine/0.3/C00/T05\tstop.rule\t6\t${C05}`, `koine/0.3/C00/T05\tstop.until\t下一批勾选\t${C05}`,
      `${KA}\tpause.decision\tOD-C21\t${PAUSE}`,
      'koine/0.3/G00/T04\twait.on\tkoine\t-', 'koine/0.3/G00/T04\twait.until\tOD-D290 答复\t-',
      'UD-02\torigin\tprogress/history/kosmo/2026-11-08-founding.md\t-',
      '',
    ].join('\n'));
    const again = await imported(r, c, { confirmed });
    // the prerequisite is a wait, not a stop (metadata.md, 等待原因); the task stays BLOCKED by it
    expect(factOf(again, 'task.stop', KY)).toBeUndefined();
    expect(factOf(again, 'wait.set', KY)!.value).toEqual({ task: KY, reason: 'prerequisite', criteria: ['D1'], on: 'kyto/0.1/H01/T01', until: '样件到货' });
    expect(candidatesOf(again, KY)).toEqual([]);
    const g = replay(spec, simulate(draftsOf(again, c))).groups.main;
    expect([g.tasks[KY].work, g.tasks[KY].stopped, g.tasks[KY].wait?.reason]).toEqual(['BLOCKED', false, 'prerequisite']);
    // the stop's rule and until, the pause's decision, the wait's on and until, the intro's source
    expect(factOf(again, 'task.stop', 'koine/0.3/C00/T05')!.value).toMatchObject({ rule: 6, until: '下一批勾选' });
    expect(factOf(again, 'task.pause', KA)!.value.decision).toBe('OD-C21');
    expect(factOf(again, 'wait.set', 'koine/0.3/G00/T04')!.value).toMatchObject({ reason: 'owner-decision', on: 'koine', until: 'OD-D290 答复' });
    expect(factOf(again, 'finding.row', 'UD-02')!.value.origin).toBe('progress/history/kosmo/2026-11-08-founding.md');
    for (const id of ['koine/0.3/C00/T05', KA, 'UD-02']) expect(candidatesOf(again, id)).toEqual([]);
    expect(candidatesOf(again, 'koine/0.3/G00/T04').map(x => x.field)).toEqual(['wait']);
    // a reason the spec does not know is not taken
    const odd = await imported(r, c, { confirmed: parseConfirmed(`subject\tfield\tvalue\trecord\n${KY}\twait.reason\tsomething\t${STOP}\n`) });
    expect(factOf(odd, 'task.stop', KY)).toBeDefined();
    expect(factOf(odd, 'wait.set', KY)).toBeUndefined();
  });

  /** `project` in 影子, its page and records kyto's samples under its numbers (`finding`, `decision`): what the import makes of E00/T02's stop, for it and kyto. */
  async function stopsAsKyto(project: string, finding: string, decision: string, metadata: string) {
    const renamed = (p: string) => readFileSync(path.join(SAMPLES, p), 'utf8').replaceAll('kyto', project).replaceAll('MD-', `${finding}-`).replaceAll('OD-M', decision);
    const r = new Repo(undefined, {
      'docs/governance/metadata.md': metadata,
      'docs/governance/tracking.md': tracking({ koine: '台账', kyto: '影子' }).replace('| kyto | 0.1 | 影子 |', `| kyto | 0.1 | 影子 |\n| ${project} | 0.1 | 影子 |`),
      'progress/README.md': readFileSync(path.join(SAMPLES, 'progress/README.md'), 'utf8').replace(/^(\| casξ · )kyto( \|.*)$/m, l => `${l}\n${l.replaceAll('kyto', project)}`),
      [`progress/projects/${project}-0.1.md`]: renamed('progress/projects/kyto-0.1.md'),
      ...Object.fromEntries(readdirSync(path.join(SAMPLES, 'progress/history/kyto')).map(f => [`progress/history/${project}/${f}`, renamed(`progress/history/kyto/${f}`)])),
    });
    const res = await importAt({ spec: ledgerSpec(tableSpecOf(metadata, '0'.repeat(40))), tree: new GitTree(r.work, r.head()), git: new CliGit(r.work), projects: [project, 'kyto'], planAt, effectiveDay: () => undefined });
    const stops = (p: string) => {
      const task = `${p}/0.1/E00/T02`;
      return [factOf(res, 'task.stop', task)!.value, candidatesOf(res, task).map(c => [c.field, c.value_source, c.reason.slice(0, 9)])];
    };
    return { own: stops(project), kyto: stops('kyto') };
  }

  it('a stop of krino may be a criterion\'s prerequisite too: the candidate asks for wait.reason; the fact is the task.stop as before (koine/0.3/A05/T11 D3)', LIMIT, async () => {
    const STOP = 'progress/history/krino/2026-11-30-e00-t02-stop.md';
    const { own, kyto } = await stopsAsKyto('krino', 'FD', 'OD-F', KRINO_METADATA);
    expect(own).toEqual([{ task: 'krino/0.1/E00/T02', record: STOP, rule: '—', until: '—' }, [['wait.reason', STOP, '可能是判据级前提：']]]);
    expect(kyto).toEqual(JSON.parse(JSON.stringify(own).replaceAll('krino', 'kyto')));
  });

  it('and one of kamp, by its TS-18 cell of 读法表 (DD-510; koine/0.4/A05/T01)', LIMIT, async () => {
    const STOP = 'progress/history/kamp/2026-11-30-e00-t02-stop.md';
    const metadata = KRINO_METADATA.replace(/^\| `kamp` \| kamp \|.*$/m, '| `kamp` | kamp | `WD` | `W` | `C`、`P`、`E` | `[A-Z]{1}[0-9]{2}` |');
    const { own } = await stopsAsKyto('kamp', 'WD', 'OD-W', metadata);
    expect(own).toEqual([{ task: 'kamp/0.1/E00/T02', record: STOP, rule: '—', until: '—' }, [['wait.reason', STOP, '可能是判据级前提：']]]);
  });

  it('a confirmed value holds only while the page still says it: a BLOCKED row\'s while its stop record is the one confirmed, a reason only if wait.set writes it (verification 1 N2)', LIMIT, async () => {
    const r = new Repo();
    const KY = 'kyto/0.1/E00/T02';
    const STOP = 'progress/history/kyto/2026-11-30-e00-t02-stop.md';
    const confirmed = parseConfirmed(`subject\tfield\tvalue\trecord\n${KY}\twait.reason\tprerequisite\t${STOP}\n`);
    expect(factOf(await imported(r, r.head(), { confirmed }), 'wait.set', KY)!.value.reason).toBe('prerequisite');
    // the row IN PROGRESS again: the wait does not outlive the page (no wait.set, not BLOCKED)
    const b = r.merge(r.edit('progress/projects/kyto-0.1.md', `| ${KY} | BLOCKED | NOT RUN | 判据级前提未满足；`, `| ${KY} | IN PROGRESS | NOT RUN | 前提已满足；`));
    const res = await imported(r, b, { confirmed });
    expect(factOf(res, 'wait.set', KY)).toBeUndefined();
    expect(replay(spec, simulate(draftsOf(res, b))).groups.main.tasks[KY].work).toBe('IN PROGRESS');
    // BLOCKED again by a later stop record: the confirmation was for the earlier one, so a stop and its candidate
    const later = 'progress/history/kyto/2026-12-04-e00-t02-stop.md';
    const c2 = r.merge({
      [later]: '---\nkind: stop\ndate: 2026-12-04\ntask: kyto/0.1/E00/T02\nbatch: 2\ncriteria_unchecked: 1\n---\n\n本批未勾选（第 1 次）\n',
      ...r.edit('progress/projects/kyto-0.1.md', `| ${KY} | IN PROGRESS | NOT RUN | 前提已满足；`, `| ${KY} | BLOCKED | NOT RUN | 又停下；`),
    });
    const res2 = await imported(r, c2, { confirmed });
    expect(factOf(res2, 'wait.set', KY)).toBeUndefined();
    expect(factOf(res2, 'task.stop', KY)!.value.record).toBe(later);
    expect(candidatesOf(res2, KY).map(x => [x.field, x.value_source])).toEqual([['wait.reason', later]]);
    // a confirmation without the record does not hold on a row with a stop record
    const bare = parseConfirmed(`subject\tfield\tvalue\n${KY}\twait.reason\tprerequisite\n`);
    expect(factOf(await imported(r, c2, { confirmed: bare }), 'wait.set', KY)).toBeUndefined();
    // a reason wait.set does not write (not-in-slot, owner-pause, stopped) is not taken
    for (const reason of ['not-in-slot', 'owner-pause', 'stopped']) {
      const odd = await imported(r, c2, { confirmed: parseConfirmed(`subject\tfield\tvalue\trecord\n${KY}\twait.reason\t${reason}\t${later}\n`) });
      expect(factOf(odd, 'wait.set', KY)).toBeUndefined();
    }
  });

  it('a row PLANNED on the page whose start record merged goes to the reserved rows\' finding (review 1 M4)', LIMIT, async () => {
    const r = new Repo();
    const b = r.merge(r.edit('progress/projects/koine-0.3.md', '| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN |', '| koine/0.3/A05/T01 | PLANNED | NOT RUN |'));
    const res = await imported(r, b);
    const reason = candidatesOf(res, 'koine/0.3/A05/T01').find(x => x.field === 'work')!.reason;
    expect(reason.startsWith(`${RESERVED_FINDING}，承接 koine/0.3/A03/T01：`)).toBe(true);
    const page = renderStatus({ spec, names }, 'koine', '0.3', simulate(draftsOf(res, b)));
    const diffs = compareRendered({ ts: TS, project: 'koine', commit: b, ...pagesOf(r, res, 'koine'), rendered: page, renderedPath: renderedPath('koine', '0.3'), candidates: res.candidates });
    expect(diffs.filter(d => d.id === 'koine/0.3/A05/T01').map(d => [d.kind, d.destination])).toEqual([['cells', reason]]);
  });

  it('a task the importer closes is not handed over as held as well (review 1 L1)', LIMIT, async () => {
    const r = new Repo();
    // A05/T01's close checks D2 only (D1 never checked), and the page reads COMPLETE PASS
    const close = '---\nkind: close\ndate: 2026-12-06\ntask: koine/0.3/A05/T01\nbatch: 2\ncriteria_checked: [D2]\ncloses: true\nresult: PASS\n---\n\n本批勾选：D2\n';
    const b = r.merge({
      'progress/history/koine/2026-12-06-a05-t01-close.md': close,
      ...r.edit('progress/projects/koine-0.3.md', '| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN |', '| koine/0.3/A05/T01 | COMPLETE | PASS |'),
    });
    const res = await imported(r, b);
    expect(res.claims.filter(x => x.claim === 'close').map(x => x.subject)).toContain('koine/0.3/A05/T01');
    expect(res.held.map(h => h.subject)).not.toContain('koine/0.3/A05/T01');
    expect(res.carry.held.map(h => h.subject)).not.toContain('koine/0.3/A05/T01');
    // the page not COMPLETE: no close of the importer, the close is held (DD-224)
    const c2 = r.merge(r.edit('progress/projects/koine-0.3.md', '| koine/0.3/A05/T01 | COMPLETE | PASS |', '| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN |'));
    const res2 = await imported(r, c2);
    expect(res2.held.map(h => h.subject)).toEqual(['koine/0.3/A05/T01']);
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

  it('a commit the plan view does not know holds the import, and nothing is written (no 11); the plan read at each commit does not hold it (koine/0.3/A03/T01)', LIMIT, async () => {
    const r = new Repo();
    const unknown: ReconcilePlan = { ...plan, criteria: () => undefined };
    const res = await importAt({ spec, tree: new GitTree(r.work, r.head()), git: new CliGit(r.work), planAt: () => unknown, effectiveDay: () => undefined });
    expect(res.hold?.code).toBe('plan-unknown');
    // The plan view of ledger/plan.ts, read at each commit the replay judges (the command's `--data` stand-in is gone).
    const withPlans = new Repo(undefined, await planPages());
    const src = new PlanSource(withPlans.work);
    const real = await importAt({
      spec, tree: new GitTree(withPlans.work, withPlans.head()), git: new CliGit(withPlans.work), planAt: (c, st, ev) => src.view(spec, c, st, ev), planReady: c => src.load(c), effectiveDay: () => undefined,
    });
    expect(real.hold).toBeUndefined();
    expect(src.view(spec, withPlans.head(), replay(spec, [])).criteria('koine/0.3/A05/T01')).toEqual(['D1', 'D2']);
  });
});

/** `f` started with a stand-in first on PATH in git's place: a shell script of `body`. */
function gitAs<T>(body: string, f: () => T): T {
  const dir = tmp();
  writeFileSync(path.join(dir, 'git'), `#!/bin/sh\n${body}\n`);
  chmodSync(path.join(dir, 'git'), 0o755);
  const before = process.env.PATH;
  process.env.PATH = `${dir}${path.delimiter}${before}`;
  try {
    return f();
  } finally {
    process.env.PATH = before;
  }
}

describe('reading a commit (tree.ts)', () => {
  it('cat-file is killed past its time limit, and the read fails (review 1 L4)', LIMIT, async () => {
    const r = new Repo();
    const blob = git(r.work, 'rev-parse', 'HEAD:docs/governance/metadata.md');
    // a git that never answers: it cannot end before its limit (DD-443; a git that ended is read, however late: exec.test.ts)
    await expect(gitAs('exec sleep 600', () => catFile(r.work, [blob], 300))).rejects.toThrow('git cat-file --batch: killed (SIGKILL): its time limit of 300 ms passed');
    expect((await catFile(r.work, [blob])).get(blob)).toBe(METADATA);
  });

  it('cat-file ends with 0 and fewer answers than names, or one cut short: the read fails, no text of it is given (DD-511)', LIMIT, async () => {
    const [a, b] = ['a'.repeat(40), 'b'.repeat(40)];
    const read = (out: string) => gitAs(`printf '${out}'`, () => catFile('.', [a, b])).then(m => Object.fromEntries(m), String);
    const whole = `${a} blob 3\\nabc\\n`;
    const none = (header: string) => `GitReadError: git cat-file --batch: exit 0: no whole answer for ${b}: ${JSON.stringify(header)}`;
    expect(await read(`${whole}${b} blob 2\\nxy\\n`)).toEqual({ [a]: 'abc', [b]: 'xy' });
    expect(await read(`${whole}${b} missing\\n`)).toEqual({ [a]: 'abc' });
    expect(await read(whole)).toBe(none(''));
    expect(await read(`${whole}${b} blo`)).toBe(none(`${b} blo`));
    expect(await read(`${whole}${b} blob 2\\nx`)).toBe(none(`${b} blob 2`));
    expect(await read(`${whole}${b} blob 2\\nxy`)).toBe(none(`${b} blob 2`));
  });

  it('cat-file answers `missing` for a path with a space: it is left out, and the names after it keep their own texts', LIMIT, async () => {
    const r = new Repo();
    const at = (p: string) => `HEAD:${p}`;
    const page = at('docs/governance/metadata.md');
    expect([...(await catFile(r.work, [at('no such page.md'), page]))]).toEqual([[page, METADATA]]);
  });
});

describe('a file git lists and does not read is no file that is not there (koine/0.3/A05/T09 D1 (i), (v), D2; DD-453, DD-457)', () => {
  const TRACKING = 'docs/governance/tracking.md';
  const STOP = 'progress/history/koine/2026-12-05-c00-t05-stop.md';
  /** What a read of `file` at `commit` that fails says: the path, the commit and the blob. */
  const unread = (file: string, commit: string, blob: string) => `${file} at ${commit.slice(0, 8)}: ls-tree lists its blob ${blob}, and cat-file does not read it`;

  it('(i) the import with tracking.md\'s object gone: importAt throws, no effectivity table read as none', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const h = hideObject(r.work, `${c}:${TRACKING}`);
    await expect(imported(r)).rejects.toThrow(unread(TRACKING, c, h.id));
    expect(await new GitTree(r.work, c).list('docs/governance')).toContainEqual({ path: TRACKING, blob: h.id });
  });

  it('(i) the import with a stop record cat-file --batch does not find: importAt throws, its task.stop not left out', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const blob = git(r.work, 'rev-parse', `${c}:${STOP}`);
    const g = missingFromBatch(tmp(), blob);
    try {
      await expect(imported(r)).rejects.toThrow(unread(STOP, c, blob));
      expect(g.fired()).toBe(true);
    } finally {
      g.back();
    }
  });

  it('(v) the page with the highest DD number gone: the grep throws, and so does importAt, no lower floor', LIMIT, async () => {
    const r = new Repo(undefined, { 'docs/a.md': 'DD-997\n', 'docs/b.md': 'DD-998\n' });
    const c = r.head();
    const grep = () => new GitTree(r.work, c).grep('DD-99[78]', ['docs']);
    const h = hideObject(r.work, `${c}:docs/b.md`);
    await expect(imported(r)).rejects.toThrow(new RegExp(`^git grep .*: error: '${c}:docs/b\\.md': unable to read ${h.id}$`, 's'));
    await expect(grep()).rejects.toThrow(h.id);
    h.back();
    expect((await grep()).map(l => l.path)).toEqual(['docs/a.md', 'docs/b.md']);
    expect(factOf(await imported(r), 'id.floor', 'DD')!.value.max).toBe(998);
  });

  it('a file the commit does not list is not there still: tracking.md before it, an empty file, a symbolic link, a submodule; and a grep without a match', LIMIT, async () => {
    const r = new Repo(undefined, { 'docs/empty.md': '' });
    const c = r.head();
    git(r.work, 'rm', '-q', TRACKING);
    symlinkSync('empty.md', path.join(r.work, 'docs/link.md'));
    git(r.work, 'add', '-A');
    git(r.work, 'update-index', '--add', '--cacheinfo', `160000,${c},docs/sub`);
    git(r.work, 'commit', '-q', '-m', 'no tracking.md');
    const tree = new GitTree(r.work, r.head());
    expect(await tree.read(TRACKING)).toBeUndefined();
    expect([...(await tree.readMany(['docs/empty.md', 'docs/link.md', 'docs/sub', 'docs/none.md']))]).toEqual([['docs/empty.md', ''], ['docs/link.md', 'empty.md']]);
    const res = await imported(r, r.head(), { projects: ['koine'] });
    expect(res.hold).toBeUndefined();
    expect(res.facts.length).toBeGreaterThan(20);
    expect(await tree.grep('DD-99[78]', ['docs', 'no-such-dir'])).toEqual([]);
  });

  it.runIf(permsHold)('a grep whose stderr is a warning only gives its lines', LIMIT, async () => {
    const r = new Repo(undefined, { 'docs/a.md': 'DD-997\n' });
    const c = r.head();
    const before = process.env.XDG_CONFIG_HOME;
    const config = tmp();
    mkdirSync(path.join(config, 'git'), { mode: 0 });
    process.env.XDG_CONFIG_HOME = config;
    try {
      expect(spawnSync('git', ['-C', r.work, 'grep', '-n', 'DD-997', c, '--', 'docs'], { encoding: 'utf8' }).stderr).toMatch(/^warning: unable to access /);
      expect(await new GitTree(r.work, c).grep('DD-99[78]', ['docs'])).toEqual([{ path: 'docs/a.md', line: 1, text: 'DD-997' }]);
    } finally {
      if (before === undefined) delete process.env.XDG_CONFIG_HOME;
      else process.env.XDG_CONFIG_HOME = before;
      chmodSync(path.join(config, 'git'), 0o700);
    }
  });
});

describe('the command (D1: no 21)', () => {
  it('writes the events, candidates, held closes, rendered pages and differences, with the SHA-256 of its script, its inputs and its outputs', { timeout: 180_000 }, async () => {
    // The stage plans the replay reads at each commit (koine/0.3/A03/T01's plan view): the samples' tasks and their criteria.
    const r = new Repo(undefined, await planPages());
    const out = path.join(tmp(), 'out');
    const data = tmp();
    const confirmedFile = path.join(data, 'confirmed.tsv');
    writeFileSync(confirmedFile, 'subject\tfield\tvalue\nCD-26\tto_project\tkrepi\n');
    const atlas = fileURLToPath(new URL('../../', import.meta.url));
    let code = 0;
    let stdout = '';
    try {
      stdout = execFileSync(path.join(atlas, 'node_modules', '.bin', 'tsx'), ['ledger/import/main.ts', '--repo', r.work, '--out', out, '--confirmed', confirmedFile], { cwd: atlas, encoding: 'utf8', timeout: 170_000 });
    } catch (e) {
      code = (e as { status: number }).status;
      stdout = String((e as { stdout: string }).stdout);
    }
    const summary = JSON.parse(stdout) as {
      commit: string; unexplained: number; script: Record<string, string>; inputs: { path: string; sha256: string }[]; outputs: Record<string, string>; hold?: unknown;
      given: { confirmed?: string }; atlas: { commit: string; dirty: boolean } | null; answers: Record<string, unknown>;
    };
    expect(code).toBe(0);
    expect(summary.hold).toBeUndefined();
    expect(summary.unexplained).toBe(0);
    expect(summary.commit).toBe(r.head());
    expect(Object.keys(summary.script)).toContain('ledger/import/importer.ts');
    for (const [name, sha] of Object.entries(summary.outputs)) expect(createHash('sha256').update(readFileSync(path.join(out, name))).digest('hex')).toBe(sha);
    expect(Object.keys(summary.outputs).sort()).toEqual(['candidates.tsv', 'differences.tsv', 'events.jsonl', 'held.json', ...PROJECTS.map(p => `render/${p}-${STAGES[p]}.md`)].sort());
    for (const i of summary.inputs) expect(createHash('sha256').update(r.read(i.path)).digest('hex')).toBe(i.sha256);
    // the command writes a whole import (`whole`): the findings' rows after the replay's events (DD-384; koine/0.3/A05/T07 batch 3, review 1 R1-1)
    const events = readFileSync(path.join(out, 'events.jsonl'), 'utf8').trimEnd().split('\n').map(l => JSON.parse(l) as { type: string; source: string; payload: { fact?: string } });
    const replayed = events.findLastIndex(e => e.source === 'reconciler');
    expect(replayed).toBeGreaterThan(-1);
    expect(events.findIndex(e => e.type === 'genesis' && e.payload.fact === 'finding.row')).toBeGreaterThan(replayed);
    // the confirmed values, and the atlas code's commit (review 1 L2)
    const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
    expect(summary.given).toEqual({ confirmed: sha(confirmedFile) });
    expect(summary.atlas?.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(typeof summary.atlas?.dirty).toBe('boolean');
    expect(readFileSync(path.join(out, 'candidates.tsv'), 'utf8').split('\n')[0]).toBe('project\tsubject\tfield\tvalue\tsource\tvalue_source\treason');
    // no answer directory given: none read, the summary says so, every count 0, no report written (koine/0.3/A05/T03 d1 no 2, 33)
    const zero = { nonconforming: 0, conflict: 0, 'sha-mismatch': 0, 'no-file': 0, filled: 0, latest: 0, undecidable: 0 };
    expect(summary.answers).toEqual({ given: '未给目录', files: 0, conforming: 0, results: Object.fromEntries(PROJECTS.map(p => [p, zero])) });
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
    // what differs: the rows that wait for a backfill record (等补记录), and T57's recorded_in against 记入, each going where its candidate says (review 1 M5)
    expect(all.filter(d => d.kind !== 'recorded_in').map(d => [d.project, d.table, d.id, d.kind])).toEqual([
      ['koine', 'open-findings', 'DD-201', 'extra'], ['koine', 'disposed-findings', 'DD-201', 'missing'],
      ['krepi', 'open-findings', 'KD-05', 'extra'], ['krepi', 'disposed-findings', 'KD-05', 'missing'],
    ]);
    for (const d of all.filter(x => x.kind !== 'recorded_in')) expect(d.destination).toMatch(/^等补记录/);
    expect(all.filter(d => d.kind === 'recorded_in').map(d => [d.id, d.page, d.rendered, d.destination])).toEqual([
      ['OD-D274', 'progress/history/koine/2026-12-05-a05-t00-close.md', 'progress/history/koine/2026-12-05-g00-t04-start.md', RECORDED_ELSEWHERE],
      ['OD-M12', 'progress/history/kyto/2026-11-20-e00-t00-close.md', '-', RECORDED_NONE],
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
    // T57's difference without a candidate is unexplained (review 1 M5)
    const decided = `# p\n\n## 待负责人决定\n\n### 已决定\n\n| 编号 | 决定日期 | 结论 | 记入 |\n| --- | --- | --- | --- |\n| OD-D1 | 2026-12-01 | 是 | [记录](../history/koine/x.md) |\n`;
    const t57 = compareRendered({ ts: TS, project: 'koine', commit: '0'.repeat(40), pages: new Map([[page, decided]]), index: page, rendered: decided.replace('../history', '../../progress/history'), renderedPath: renderedPath('koine', '0.3'), candidates: [], recorded: {} });
    expect(t57.map(d => [d.kind, d.destination])).toEqual([['recorded_in', UNEXPLAINED]]);
  });

  it('each section\'s intro is on the rendered page as the status page writes it, its links relative to the rendered page (DD-241)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const res = await imported(r);
    const events = simulate(draftsOf(res, c));
    const facts = (project: string) => [...(genesisFacts(spec, events).get(project)?.values() ?? [])].filter(f => f.fact === 'section.intro').map(f => [f.key, f.source.replace(/^koine@[0-9a-f]+:/, '')]);
    // the three samples whose intros the extractor reads: kosmo's sources of UD-01 and UD-02, kyto's and krepi's
    // decisions in prose, krepi's list of milestone pages; koine's two intros say what the tables are
    expect(facts('kosmo')).toEqual([['open-findings', 'progress/projects/kosmo-0.1.md:45']]);
    expect(facts('kyto')).toEqual([['open-decisions', 'progress/projects/kyto-0.1.md:35']]);
    expect(facts('krepi').map(([k]) => k)).toEqual(['tasks', 'open-decisions']);
    expect(facts('koine')).toEqual([['open-decisions', 'progress/projects/koine-0.3.md:43'], ['open-findings', 'progress/projects/koine-0.3.md:58']]);
    const kosmo = renderStatus({ spec, names }, 'kosmo', '0.1', events);
    expect(kosmo).toContain('## 发现登记\n\n执行中发现的问题登记在此。UD-01、UD-02 是立项时发现的（[立项记录](../../progress/history/kosmo/2026-11-08-founding.md)）。\n\n| 编号 |');
    const kyto = renderStatus({ spec, names }, 'kyto', '0.1', events);
    expect(kyto).toContain('记在 [开工记录](../../progress/history/kyto/2026-11-19-e00-t00-start.md)。\n\n暂无。\n\n| 编号 |');
    const krepi = renderStatus({ spec, names }, 'krepi', '0.1', events);
    expect(krepi).toContain('## 任务\n\n- [krepi/0.1/F00 仓库与工程基座](../../progress/projects/krepi-0.1-f00.md)\n- [krepi/0.1/V00 证明工程、CI 门与声明](../../progress/projects/krepi-0.1-v00.md)\n\n### krepi/0.1/F00\n');
    expect(krepi).toContain('OD-K01（CI runner 与分支保护）已由 [ADR-0099](../../docs/decisions/0099-import-sample.md) 作出结论');
    // a section without an intro has none
    expect(renderStatus({ spec, names }, 'koine', '0.3', events)).toContain('## 里程碑\n\n| ID |');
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
    expect(snap.files.get('snapshot/koine-0.3/slots.tsv')).toBe(`slots\tdecision\tdate\tseq\n6\tOD-D274\t2026-12-05\t${p.groups.main.slots.koine['0.3'].seq}\n`);
    expect(snap.files.get('snapshot/kyto-0.1/slots.tsv')).toBeUndefined();
    // the decisions imported are T57's rows (asked and answered)
    expect(snap.files.get('snapshot/koine-0.3/decisions.tsv')!.split('\n').slice(1, -1).map(l => l.split('\t').slice(0, 2))).toEqual([['OD-D274', '已决定'], ['OD-D285', '已决定'], ['OD-D290', '待决']]);
  });

  it('the rendered page\'s task table takes T56\'s work state, the active-slot function\'s: an idle reserved row is PLANNED on both (DD-352)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const events = simulate(draftsOf(await imported(r), c));
    const p = replay(spec, events);
    const reserved = 'koine/0.3/A05/T01';
    // started on the page and in the projection, no batch in flight
    expect(p.groups.main.tasks[reserved].work).toBe('IN PROGRESS');
    // the stage's plan with it as a reserved row that no OPEN finding names: idle, so PLANNED and out of the slots (next.ts)
    const ids = Object.keys(p.groups.main.tasks).filter(t => t.startsWith('koine/0.3/')).sort();
    const plan: PlanStage = { project: 'koine', stage: '0.3', records: [], tasks: ids.map((id, i) => ({ id, queue: i + 1, deps: [], criteria: ['D1'], ...(id === reserved ? { reserved: true } : {}) })) };
    const koine = (project: string, stage: string) => project === 'koine' && stage === '0.3';
    const view: ExportView = {
      columns: t => TS.names(t), stages: new Map(Object.entries(STAGES)), inActiveSlot: () => undefined,
      planTasks: (project, stage) => (koine(project, stage) ? ids : undefined),
      slots: (project, stage, input) => (koine(project, stage) ? activeSlots(plan, ledgerFacts(spec, input.group, project, factsIndex(spec, input.events), stage), spec) : undefined),
      render: exportRenderer(() => ({ spec, names })),
    };
    const snap = snapshotFiles(spec, p, Extras.from(spec, events), view, events);
    const t56 = snap.files.get('snapshot/koine-0.3/tasks.tsv')!.split('\n');
    const col = t56[0].split('\t');
    const work = new Map(t56.slice(1, -1).map(l => l.split('\t')).map(f => [f[col.indexOf('task')], f[col.indexOf('work_state')]]));
    expect([work.get(reserved), t56.find(l => l.startsWith(`${reserved}\t`))!.split('\t')[col.indexOf('slot')]]).toEqual(['PLANNED', '否']);
    // every task row of the rendered page says T56's work state; the rest of the page is the one without T56
    const status = snap.files.get('snapshot/koine-0.3/status.md')!;
    const rows = status.split('\n').filter(l => ids.some(id => l.startsWith(`| ${id} |`)));
    expect(rows.map(l => [l.split(' | ')[0].slice(2), l.split(' | ')[1]]).sort()).toEqual(ids.map(id => [id, work.get(id)]));
    const before = renderStatus({ spec, names }, 'koine', '0.3', events);
    expect(before).toContain(`| ${reserved} | IN PROGRESS |`);
    expect(status).toBe(before.replace(`| ${reserved} | IN PROGRESS |`, `| ${reserved} | PLANNED |`));
    // without T56 (the plan view unwired, as in the case above) the projection's, as before
    expect(exportRenderer(() => ({ spec, names }))('koine', '0.3', new Map(), { group: p.groups.main, events })).toBe(before);
  });
});

describe('the answer files (koine/0.3/A05/T03 D1; d1 no 13–20, 33, 34)', () => {
  it('a decided row takes its answer file\'s path and SHA-256; the drafts differ from an import without directories only there (no 13, 14, 20, 33)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const a = answersDir();
    const without = await imported(r);
    const res = await imported(r, c, { answers: a.src });
    // the decided rows: OD-D274 (one file), OD-K61 (two, the later certain), the others no file
    expect(res.answers!.decisions.map(d => [d.project, d.decision, d.result, d.file])).toEqual([
      ['kalyx', 'OD-C20', 'no-file', null], ['koine', 'OD-D274', 'filled', 'koine-03/owner-answers-od-d274.json'], ['koine', 'OD-D285', 'no-file', null],
      ['kosmo', 'OD-U80', 'no-file', null], ['krepi', 'OD-K60', 'no-file', null], ['krepi', 'OD-K61', 'latest', 'krepi/owner-answers-krepi-350.json'], ['kyto', 'OD-M12', 'no-file', null],
    ]);
    expect(factOf(res, 'decision.row', 'OD-D274')!.value).toEqual({
      ...factOf(without, 'decision.row', 'OD-D274')!.value, file: 'koine-03/owner-answers-od-d274.json', sha256: sha256Of(a.file('koine-03/owner-answers-od-d274.json')),
    });
    // without directories: no row has the two items (OD-D389), and the report is not made
    expect(without.answers).toBeUndefined();
    expect(without.facts.filter(f => f.fact === 'decision.row').some(f => 'file' in f.value || 'sha256' in f.value)).toBe(false);
    // what differs: the two decided rows' facts, and only their two items (and the ids, which digest the content)
    const before = draftsOf(without, c);
    const after = draftsOf(res, c);
    expect(after.length).toBe(before.length);
    const changed = after.map((d, i) => [d, before[i]] as const).filter(([x, y]) => jcs(x) !== jcs(y));
    expect(changed.map(([x]) => (x.payload.value as { id: string }).id).sort()).toEqual(['OD-D274', 'OD-K61']);
    for (const [x, y] of changed) {
      const { file: _f, sha256: _s, ...rest } = x.payload.value as Record<string, unknown>;
      expect({ ...x, id: y.id, payload: { ...x.payload, value: rest } }).toEqual(y);
    }
    // T57 (projection, both languages alike: tests/fixtures/ledger/projection.json): answer_file and sha256
    const events = simulate(after);
    const p = replay(spec, events);
    expect(p.groups.main.decisions['OD-D274']).toMatchObject({ state: 'answered', file: 'koine-03/owner-answers-od-d274.json', sha256: sha256Of(a.file('koine-03/owner-answers-od-d274.json')) });
    expect(p.groups.main.decisions['OD-D285']).toMatchObject({ state: 'answered', file: null, sha256: null });
    const view: ExportView = { columns: t => TS.names(t), stages: new Map(Object.entries(STAGES)), planTasks: () => undefined, inActiveSlot: () => undefined };
    const t57 = snapshotFiles(spec, p, Extras.from(spec, events), view, events).files.get('snapshot/koine-0.3/decisions.tsv')!.split('\n');
    const col = t57[0].split('\t');
    const row = t57.find(l => l.startsWith('OD-D274\t'))!.split('\t');
    expect([row[col.indexOf('answer_file')], row[col.indexOf('sha256')]]).toEqual(['koine-03/owner-answers-od-d274.json', sha256Of(a.file('koine-03/owner-answers-od-d274.json'))]);
    expect(t57.find(l => l.startsWith('OD-D285\t'))!.split('\t')[col.indexOf('answer_file')]).toBe('-');
  });

  it('the rendered pages with answer files are those without, and compare with the pages as before: unexplained 0 (no 34)', LIMIT, async () => {
    const r = new Repo();
    const c = r.head();
    const a = answersDir();
    const without = simulate(draftsOf(await imported(r), c));
    const res = await imported(r, c, { answers: a.src });
    const events = simulate(draftsOf(res, c));
    const all = [];
    for (const p of res.projects) {
      const page = renderStatus({ spec, names }, p.project, p.stage, events);
      expect(page).toBe(renderStatus({ spec, names }, p.project, p.stage, without));
      all.push(...compareRendered({ ts: TS, project: p.project, commit: c, ...pagesOf(r, res, p.project), rendered: page, renderedPath: renderedPath(p.project, p.stage), candidates: res.candidates, recorded: res.carry.recorded }));
    }
    expect(unexplained(all)).toEqual([]);
  });

  /** The command ledger:import, its exit code and its output. */
  const run = (args: string[]) => {
    const atlas = fileURLToPath(new URL('../../', import.meta.url));
    const tsx = path.join(atlas, 'node_modules', '.bin', 'tsx');
    try {
      return { code: 0, out: execFileSync(tsx, ['ledger/import/main.ts', ...args], { cwd: atlas, encoding: 'utf8', timeout: 170_000, stdio: ['ignore', 'pipe', 'pipe'] }), err: '' };
    } catch (e) {
      const x = e as { status: number; stdout: string; stderr: string };
      return { code: x.status, out: String(x.stdout), err: String(x.stderr) };
    }
  };

  it('the command: with directories, answers.tsv and answer-files.tsv and the summary\'s counts; a directory outside the artifacts directory is a usage error (no 1, 17–19)', { timeout: 180_000 }, async () => {
    const r = new Repo(undefined, await planPages());
    const a = answersDir();
    const out = path.join(tmp(), 'out');
    const bad = run(['--repo', r.work, '--out', path.join(tmp(), 'o'), '--answers', tmp(), '--artifacts', a.art]);
    expect(bad.code).toBe(2);
    expect(bad.err).toMatch(/is not a directory in the artifacts directory/);
    const ok = run(['--repo', r.work, '--out', out, '--project', 'koine', '--project', 'krepi', '--answers', 'koine-03', '--answers-recursive', 'krepi', '--artifacts', a.art]);
    expect(ok.code).toBe(0);
    const summary = JSON.parse(ok.out) as { answers: Record<string, unknown>; outputs: Record<string, string> };
    expect(summary.answers).toMatchObject({
      given: [{ dir: 'koine-03', recursive: false }, { dir: 'krepi', recursive: true }], files: 3, conforming: 3, copies: {},
      results: { koine: { filled: 1, 'no-file': 1 }, krepi: { latest: 1, 'no-file': 1 } },
    });
    expect(Object.keys(summary.outputs)).toEqual(expect.arrayContaining(['answers.tsv', 'answer-files.tsv']));
    expect(readFileSync(path.join(out, 'answers.tsv'), 'utf8').split('\n').slice(0, 3)).toEqual([
      'project\tdecision\tresult\tfile\tsha256\tothers\treason',
      `koine\tOD-D274\tfilled\tkoine-03/owner-answers-od-d274.json\t${sha256Of(a.file('koine-03/owner-answers-od-d274.json'))}\t-\t-`,
      'koine\tOD-D285\tno-file\t-\t-\t-\tno answer file read names it',
    ]);
    expect(readFileSync(path.join(out, 'answer-files.tsv'), 'utf8').split('\n')[1]).toBe(`koine-03\tkoine-03/owner-answers-od-d274.json\t${sha256Of(a.file('koine-03/owner-answers-od-d274.json'))}\tyes\t-\t-\tOD-D274\tOD-D274`);
  });

  it.skipIf(!permsHold)('the command: a subdirectory that does not list is listed, not thrown; the decisions read through that directory given are undecidable; exit 0 (review 1 M2, L4)', { timeout: 180_000 }, async () => {
    const r = new Repo(undefined, await planPages());
    const a = answersDir();
    const locked = path.join(a.art, 'krepi', 'locked');
    mkdirSync(locked);
    chmodSync(locked, 0o000);
    try {
      const out = path.join(tmp(), 'out');
      const res = run(['--repo', r.work, '--out', out, '--project', 'koine', '--project', 'krepi', '--answers', 'koine-03', '--answers-recursive', 'krepi', '--artifacts', a.art]);
      expect(res.err).not.toMatch(/EACCES/);
      expect(res.code).toBe(0);
      const summary = JSON.parse(res.out) as { answers: Record<string, unknown> };
      expect(summary.answers).toMatchObject({ files: 3, unread: 1, results: { koine: { filled: 1, 'no-file': 1 }, krepi: { undecidable: 1, latest: 0, 'no-file': 1 } } });
      expect(readFileSync(path.join(out, 'answer-files.tsv'), 'utf8').split('\n')).toContain('krepi/**\tkrepi/locked/\t-\tno\t-\tunreadable: EACCES\t-\t-');
      expect(readFileSync(path.join(out, 'answers.tsv'), 'utf8').split('\n')).toContain(
        'krepi\tOD-K61\tundecidable\t-\t-\tkrepi/owner-answers-krepi-349.json;krepi/owner-answers-krepi-350.json\tkrepi/** has entries not read (answer-files.tsv): the latest is not certain',
      );
    } finally {
      chmodSync(locked, 0o755);
    }
  });
});

describe('T56\'s batch for a task the import gives no batch event (0.3\'s DD-277; koine/0.3/A05/T03 D2)', () => {
  /** The samples imported at main with the plan of each commit, and the export through the agent's view (the plan read at main). */
  async function exportedSamples() {
    const r = new Repo(undefined, await planPages());
    const c = r.head();
    const src = new PlanSource(r.work);
    const res = await importAt({ spec, tree: new GitTree(r.work, c), git: new CliGit(r.work), planAt: (x, st, ev) => src.view(spec, x, st, ev), planReady: x => src.load(x), effectiveDay: () => undefined });
    expect(res.hold).toBeUndefined();
    const events = simulate(draftsOf(res, c));
    const p = replay(spec, events);
    const plan = await src.load(c);
    const columns = Object.fromEntries(['T56', 'T57', 'T58', 'T59', 'T60', 'T61'].map(t => [t, TS.names(t)])) as Record<'T56', string[]>;
    const view = agentExportView({ main: () => ({ spec, columns: columns as never, stages: new Map(Object.entries(STAGES)), plan, table: TS }), taken: () => [], recordedIn: () => undefined });
    const files = snapshotFiles(spec, p, Extras.from(spec, events), view, events).files;
    const batchOf = (task: string) => {
      const [project, stage] = task.split('/');
      const lines = files.get(`snapshot/${project}-${stage}/tasks.tsv`)!.split('\n');
      const head = lines[0].split('\t');
      return lines.find(l => l.startsWith(`${task}\t`))!.split('\t')[head.indexOf('batch')];
    };
    return { events, p, plan, batchOf };
  }

  it('the tasks whose batch records merged before the import read their last batch, not -: kosmo/0.1/F07/T01 and krepi/0.1/F00/T01 1, koine/0.3/G00/T03 2, koine/0.3/A05/T00 1', LIMIT, async () => {
    const x = await exportedSamples();
    // the import gives none of them a batch event
    for (const t of ['kosmo/0.1/F07/T01', 'krepi/0.1/F00/T01', 'koine/0.3/G00/T03', 'koine/0.3/A05/T00']) expect(x.p.groups.main.tasks[t]?.batch ?? null).toBeNull();
    expect(['kosmo/0.1/F07/T01', 'krepi/0.1/F00/T01', 'koine/0.3/G00/T03', 'koine/0.3/A05/T00'].map(x.batchOf)).toEqual(['1', '1', '2', '1']);
    // a task with no batch record and no event: -
    expect(x.batchOf('koine/0.3/A05/T01')).toBe('-');
  });

  it('the same batch as the next-step function and the guard: krepi/0.1/F00/T01 reads 1, the function opens batch 2, the guard lets batch 2 open and refuses 3', LIMIT, async () => {
    const x = await exportedSamples();
    const T = 'krepi/0.1/F00/T01';
    expect(x.batchOf(T)).toBe('1');
    const stage = x.plan.stages.find(s => s.project === 'krepi' && s.stage === '0.1')!;
    const step = nextSteps(stage, ledgerFacts(spec, x.p.groups.main, 'krepi', factsIndex(spec, x.events), '0.1')).tasks.get(T)!.step;
    expect(step).toMatchObject({ kind: 'open-batch', batch: 2 });
    const judge = (batch: number) => guard({
      spec, state: x.p, plan: viewOn(spec, x.plan, x.p, x.events), effectivity: () => '台账', writer: 'krepi',
    }, { type: 'batch.open', project: 'krepi', subject: T, mode: 'ledger', source: 'session', actor: ACTOR, payload: { batch, criteria: ['D2'] } as Record<string, unknown> })?.reason ?? null;
    expect(judge(2)).toBeNull();
    expect(judge(3)).toBe(`${T}'s next batch is 2, not 3`);
  });
});

type LedgerEventLike = { type: string; subject: string; mode?: string; payload: unknown };

/** The agent writing into the stand-in ledger, with the effectivity table of main's head (`head.rows`). */
function ledger(rows: Record<string, string>) {
  const dir = tmp();
  const server = new FakeServer();
  const { privateKey } = generateKeyPairSync('ed25519');
  const store = new Store(path.join(dir, 'state'));
  const head = { rows: { ...rows } };
  let t = 0;
  let mirror: Mirror | undefined;
  let reconciler: Reconciler | undefined;
  const agent = new Agent({
    spec, store, server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan({ slots: [], complete: [] }),
    // the reconciler's state with the mirror's alarm beside it, and the mirror's, as ledger/agent/main.ts wires them
    reconcileStatus: () => {
      const st = reconciler?.status();
      const alarm = mirror?.alarmNow();
      return st && alarm ? { ...st, mirror: alarm } : st;
    },
    importStatus: () => mirror?.status(),
    effectivity: p => (Object.hasOwn(head.rows, p) ? (head.rows[p] as '影子') : undefined),
    now: () => `2026-12-06T12:${String(t++ % 60).padStart(2, '0')}:00Z`, newId: () => `agent-im-${String(++t).padStart(6, '0')}`,
    mirrored: (p, c) => mirror?.mirrored(p, c),
  });
  /** The mirror's alarm in the two cells of the agent's `status`: `import.alarm` and `reconcile.mirror`. */
  const alarms = async () => {
    const a = (await agent.handle({ op: 'status', actor: { session: 'project', label: 'x' } }, '/w/worktrees/koine/0.3-x')) as unknown as Record<string, Record<string, unknown> | undefined>;
    return [a.import?.alarm, a.reconcile?.mirror] as ({ code: string; reason: string } | undefined)[];
  };
  return { server, store, agent, head, alarms, setMirror: (m: Mirror, r?: Reconciler) => ((mirror = m), (reconciler = r)) };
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
  /**
   * main with the koine sample, its import commit (`since`) adding koine's row, the agent, the mirror
   * and the reconciler; `pair()` makes another mirror and reconciler with empty states (both state
   * files lost) on the same ledger and clone.
   */
  function world(o: { before?: (r: Repo) => void; confirmed?: Confirmed[]; answers?: AnswerSource; rows?: Record<string, string>; on?: { r: Repo; since: string }; mirror?: (r: Repo) => Partial<MirrorDeps> } = {}) {
    // `on`: the main of another world, with a ledger, an agent and states of its own. `mirror`: what the mirror has otherwise.
    const r = o.on?.r ?? new Repo({}, {}, { remote: true });
    o.before?.(r);
    const rows = o.rows ?? { koine: '影子' };
    const since = o.on?.since ?? r.table(rows);
    const l = ledger(rows);
    const logs: string[] = [];
    const cli = () => new CliGit(r.clone!);
    const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
    const pair = () => {
      const st: { mirror?: MirrorState; reconcile?: ReconcileState } = {};
      let reconciler: Reconciler | undefined;
      const mirror = new Mirror({
        spec: () => spec, repo: r.clone!, git: cli(), write: compute => l.agent.runInternal('importer', IMPORTER_ACTOR, compute), planAt, effectiveDay: () => undefined,
        state: { load: () => st.mirror, save: s => (st.mirror = copy(s)) }, since,
        target: () => {
          const t = reconciler?.reconciledThrough();
          return typeof t === 'string' ? t : undefined;
        },
        confirmed: o.confirmed ? () => o.confirmed! : undefined, answers: o.answers, now: () => '2026-12-06T12:00:00Z', log: m => logs.push(m), ...o.mirror?.(r),
      });
      reconciler = new Reconciler({
        spec: () => spec, git: cli(), events: () => l.store.mirror(), write: compute => l.agent.runInternal('reconciler', RECONCILER_ACTOR, compute),
        planAt, findingsAt: () => ({ assignees: () => undefined }), effectiveDay: () => undefined,
        state: { load: () => st.reconcile, save: s => (st.reconcile = copy(s)) },
        imported: () => mirror.held(), mirroredThrough: () => mirror.through(), since, now: () => '2026-12-06T12:00:00Z',
      });
      l.setMirror(mirror, reconciler);
      /** One round as the agent runs it (ledger/agent/main.ts): the two in turn until neither moves (review 1 M1). */
      const round = () => alternate(mirror, reconciler!);
      /** The same with a tick of the mirror that throws a log line, as ledger/agent/main.ts runs it. */
      const agentRound = () => alternate({ tick: () => mirror.tick().catch(e => (logs.push(`ledger import: ${(e as Error).message}`), { imported: [], mirrored: 0 })) }, reconciler!);
      return { mirror, reconciler, st, round, agentRound };
    };
    const p = pair();
    const after = (n: number) => l.server.events.slice(n);
    return { r, l, logs, mirror: p.mirror, reconciler: p.reconciler, since, round: p.round, agentRound: p.agentRound, after, state: () => p.st.mirror, reconcileState: () => p.st.reconcile, pair };
  }

  it('the first round imports at the start commit; the reconciler waits for it (DD-224)', LIMIT, async () => {
    const w = world();
    expect(await w.reconciler.tick()).toMatchObject({ stopped: 'import' });
    await w.round();
    expect(w.state()).toMatchObject({ start: w.since, imported: { koine: w.since }, through: w.since });
    expect(genesisFacts(spec, w.l.server.events).get('koine')!.size).toBeGreaterThan(20);
    expect(genesisFacts(spec, w.l.server.events).has('kalyx')).toBe(false);
    // its state lost: not imported whole again over a ledger that holds its facts, but written again where it lacks (nothing here; review 1 M2, verification 1 N1)
    const n = w.l.server.events.length;
    const lost = new Mirror({
      spec: () => spec, repo: w.r.clone!, git: new CliGit(w.r.clone!), write: compute => w.l.agent.runInternal('importer', IMPORTER_ACTOR, compute), planAt, effectiveDay: () => undefined,
      state: { load: () => undefined, save: () => undefined }, since: w.since, target: () => undefined, now: () => '2026-12-06T12:00:00Z',
    });
    // nothing mirrored after the start: the import there written again, all of it held already (verification 1 N1)
    expect(await lost.tick()).toEqual({ imported: ['koine'], mirrored: 0 });
    expect(lost.held()).toEqual(w.mirror.held());
    expect(lost.through()).toBe(w.since);
    expect(w.l.server.events.length).toBe(n);
  });

  it('both state files lost (import.json, reconcile.json): rebuilt from the ledger and main, writing nothing, and both go on (review 1 M2)', LIMIT, async () => {
    const w = world();
    await w.round();
    const batch = w.r.merge({ 'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n' });
    // a commit the mirror writes and the reconciler does not (a page only): after the rebuild the mirror is ahead
    const page = w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    await w.round();
    const was = { mirror: w.state()!, reconcile: w.reconcileState()! };
    expect([was.mirror.through, was.reconcile.through]).toEqual([page, page]);
    const n = w.l.server.events.length;
    const q = w.pair();
    await q.round();
    expect(w.l.server.events.length).toBe(n);
    expect(q.st.mirror).toEqual(was.mirror);
    expect(q.reconciler.status()?.held).toEqual(w.reconciler.status()?.held);
    expect(q.st.reconcile?.through).toBe(page);
    expect(batch).not.toBe(page);
    // and both go on: a later merge is mirrored and reconciled once
    const m = w.l.server.events.length;
    w.r.merge({ 'progress/history/koine/2026-12-08-a05-t01-batch2.md': '---\nkind: batch\ndate: 2026-12-08\ntask: koine/0.3/A05/T01\nbatch: 2\ncriteria_checked: [D2]\n---\n\n本批勾选：D2\n' });
    await q.round();
    expect(w.after(m).map(e => [e.type, e.mode])).toEqual([['claim.confirm', 'shadow'], ['record.merged', 'shadow'], ['claim.confirm', 'derived'], ['record.merged', 'derived']]);
    expect(await q.reconciler.selfCheck()).toEqual({ ok: true, problems: [] });
  });

  /** A mirror on the world's ledger whose next write stops after `keep` drafts (the agent stopped; Infinity: never), on the state store `st`. */
  function cutMirror(w: ReturnType<typeof world>, keep: number, st: { s?: MirrorState }, target: () => string | undefined = () => undefined) {
    let cut = keep !== Infinity;
    return new Mirror({
      spec: () => spec, repo: w.r.clone!, git: new CliGit(w.r.clone!), planAt, effectiveDay: () => undefined,
      write: async compute => {
        if (!cut) return w.l.agent.runInternal('importer', IMPORTER_ACTOR, compute);
        let n = 0;
        const out = await w.l.agent.runInternal('importer', IMPORTER_ACTOR, evs => {
          const d = compute(evs);
          n = d?.length ?? 0;
          return d?.slice(0, keep);
        });
        if (n === 0) return out;
        cut = false;
        throw new Error('the agent stopped');
      },
      state: { load: () => st.s, save: x => (st.s = JSON.parse(JSON.stringify(x)) as MirrorState) }, since: w.since, target, now: () => '2026-12-06T12:00:00Z',
    });
  }

  it('an import cut short is written whole at the next round; a commit after it written in part stops the rebuild with state-lost (verification 1 N1)', LIMIT, async () => {
    // the import at the start: 40 drafts written, then the agent stops
    const w = world();
    const st: { s?: MirrorState } = {};
    expect(await cutMirror(w, 40, st).tick()).toMatchObject({ stopped: UNEXPECTED });
    expect(st.s).toBeUndefined();
    const lacks = async () => {
      const have = new Set(w.l.store.mirror().map(e => e.id));
      return importDrafts({ spec, ...(await imported(w.r, w.since, { projects: ['koine'] })) }, w.l.store.mirror()).filter(d => !have.has(d.id)).map(d => d.id);
    };
    expect((await lacks()).length).toBeGreaterThan(0);
    // the next round (no state, the ledger holds part of the import): written whole, then the state as after an import
    const next = cutMirror(w, Infinity, st);
    expect(await next.tick()).toEqual({ imported: ['koine'], mirrored: 0 });
    expect(await lacks()).toEqual([]);
    expect(st.s).toMatchObject({ start: w.since, through: w.since, imported: { koine: w.since } });

    // after the start: the mirror writes part of a commit, then the agent stops; with the state lost, no rebuild
    const v = world();
    await v.round();
    v.r.merge({
      'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n',
      ...v.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'),
    });
    expect(await v.reconciler.tick()).toMatchObject({ reconciled: 1 });
    const vs: { s?: MirrorState } = { s: JSON.parse(JSON.stringify(v.state())) as MirrorState };
    const cut = cutMirror(v, 1, vs, () => v.reconciler.reconciledThrough() as string);
    expect(await cut.tick()).toMatchObject({ stopped: UNEXPECTED });
    const n = v.l.server.events.length;
    const lost = cutMirror(v, Infinity, {});
    expect(await lost.tick()).toMatchObject({ stopped: 'state-lost' });
    expect(lost.held()).toBeUndefined();
    expect(lost.alarmNow()?.reason).toMatch(/lacks 2 of the mirror's events/);
    expect(v.l.server.events.length).toBe(n);
    // with its state kept, the mirror whose write was cut short writes the rest at its next round (DD-471)
    expect(vs.s?.alarm).toMatchObject({ code: UNEXPECTED, reason: `${v.r.head().slice(0, 8)}: the agent stopped` });
    expect(await cut.tick()).toEqual({ imported: [], mirrored: 1 });
    expect(v.l.server.events.length).toBe(n + 2);
    expect(vs.s).not.toHaveProperty('alarm');
  });

  it('a confirmed wait of an IN PROGRESS row holds at the import commit only; the mirror does not write it again (verification 1 N2)', LIMIT, async () => {
    const T = 'koine/0.3/A05/T01';
    const w = world({ confirmed: parseConfirmed(`subject\tfield\tvalue\n${T}\twait.reason\tmerge\n${T}\twait.on\tkoine#961\n`) });
    await w.round();
    const waitOf = () => genesisFacts(spec, w.l.server.events).get('koine')!.get(`wait.set\u0000${T}`)?.value;
    expect(waitOf()).toMatchObject({ reason: 'merge', on: 'koine#961' });
    expect(replay(spec, w.l.server.events).groups.main.tasks[T].wait?.reason).toBe('merge');
    const n = w.l.server.events.length;
    w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    await w.round();
    expect(w.after(n).filter(e => e.type === 'genesis').map(e => (e.payload as { fact: string; value: Record<string, unknown> }).value)).toContainEqual({ task: T, removed: true });
    expect(waitOf()).toBeUndefined();
  });

  it('main rewritten under the last commit mirrored stops the mirror with main-rewritten, and the reconciler shows it (verification 1 N4, N5)', LIMIT, async () => {
    const w = world();
    await w.round();
    // the mirror's state says it went past where main is now
    const ahead = w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    await new CliGit(w.r.clone!).fetch();
    const st: { s?: MirrorState } = { s: { ...(JSON.parse(JSON.stringify(w.state())) as MirrorState), through: ahead } };
    const m = cutMirror(w, Infinity, st, () => w.since);
    expect(await m.tick()).toEqual({ imported: [], mirrored: 0, stopped: 'main-rewritten' });
    expect(m.alarmNow()?.code).toBe('main-rewritten');
    expect(st.s?.through).toBe(ahead);
  });

  it('a read of git that fails while the mirror follows a commit (`show` of tracking.md on its first parent exiting 128 once): the mirror stays before it; the next round mirrors it (koine/0.3/A05/T08 D2, design row 6)', LIMIT, async () => {
    const w = world();
    await w.round();
    const c = w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    expect(await w.reconciler.tick()).toMatchObject({ reconciled: 1 });
    const stub = gitStub(tmp());
    const st: { s?: MirrorState } = { s: JSON.parse(JSON.stringify(w.state())) as MirrorState };
    const m = new Mirror({
      spec: () => spec, repo: w.r.clone!, git: new CliGit(w.r.clone!, stub.script), write: compute => w.l.agent.runInternal('importer', IMPORTER_ACTOR, compute),
      planAt, effectiveDay: () => undefined, state: { load: () => st.s, save: x => (st.s = JSON.parse(JSON.stringify(x)) as MirrorState) }, since: w.since,
      target: () => w.reconciler.reconciledThrough() as string, now: () => '2026-12-06T12:00:00Z',
    });
    const n = w.l.server.events.length;
    stub.fail(128, `show ${w.since}:docs/governance/tracking.md`);
    const t = await m.tick();
    expect(stub.fired()).toBe(true);
    expect(st.s?.through).toBe(w.since);
    // an alarm with the commit, not a throw (koine/0.3/A05/T09 D4)
    expect(t).toEqual({ imported: [], mirrored: 0, stopped: 'git' });
    expect(m.alarmNow()).toMatchObject({ code: 'git', reason: `${c.slice(0, 8)}: git show ${w.since}:docs/governance/tracking.md: exit 128: fatal: injected read failure (test)` });
    expect(w.l.server.events.length).toBe(n);
    expect(await m.tick()).toEqual({ imported: [], mirrored: 1 });
    expect(m.alarmNow()).toBeUndefined();
    expect(st.s?.through).toBe(c);
    expect(w.after(n).map(e => [e.type, e.mode])).toEqual([['genesis', 'derived']]);
  });

  /** A ledger's events without what differs from run to run (the signature and the chain: the agent's key is new each time; `at`: its clock). */
  const bare = (evs: readonly LedgerEvent[]) => evs.map(({ sig: _s, hash: _h, prev: _p, at: _a, ...e }) => e);
  const PAGE = 'progress/projects/koine-0.3.md';

  it('the status page of the next commit listed and not read: the mirror stays before it, no fact written `removed`; the page back, it writes what a ledger without the failure holds (koine/0.3/A05/T09 D1 (ii), D2, D3; DD-453)', LIMIT, async () => {
    const w = world();
    await w.round();
    const n = w.l.server.events.length;
    const c = w.r.merge(w.r.edit(PAGE, '| 已开工，未勾选；', '| 批 1 开了；'));
    git(w.r.clone!, 'fetch', '-q', 'origin');
    const h = hideObject(w.r.clone!, `${c}:${PAGE}`);
    await w.round();
    expect(w.after(n).filter(e => e.type === 'genesis')).toEqual([]);
    expect([w.state()?.through, w.reconcileState()?.through]).toEqual([w.since, c]);
    expect(w.state()?.alarm).toMatchObject({ code: 'git', reason: expect.stringContaining(`${c.slice(0, 8)}: git cat-file --batch: exit 0: ${PAGE} at ${c.slice(0, 8)}: ls-tree lists its blob ${h.id}`) });
    h.back();
    await w.round();
    expect(w.state()?.through).toBe(c);
    expect(w.state()).not.toHaveProperty('alarm');
    const good = world({ on: w });
    await good.round();
    expect(bare(w.l.server.events)).toEqual(bare(good.l.server.events));
    expect(w.state()).toEqual(good.state());
  });

  it('a read of git that fails is an alarm in both cells of the agent\'s status, logged once, until the mirror moves on (koine/0.3/A05/T09 D1 (vi), D4; DD-455)', LIMIT, async () => {
    const w = world();
    await w.agentRound();
    // a round that reads everything raises none, and keeps nothing more in its state
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
    expect(Object.keys(w.state()!).sort()).toEqual(['carry', 'held', 'imported', 'last', 'start', 'through']);
    const c = w.r.merge(w.r.edit(PAGE, '| 已开工，未勾选；', '| 批 1 开了；'));
    expect(await w.reconciler.tick()).toMatchObject({ reconciled: 1 });
    const h = hideObject(w.r.clone!, `${w.since}:docs/governance/tracking.md`);
    const k = w.logs.length;
    await w.agentRound();
    const [first] = await w.l.alarms();
    await w.agentRound();
    const why = { code: 'git', reason: expect.stringMatching(new RegExp(`^${c.slice(0, 8)}: git show ${w.since}:docs/governance/tracking\\.md: exit 128: `)) };
    expect(await w.l.alarms()).toEqual([expect.objectContaining(why), expect.objectContaining(why)]);
    expect((await w.l.alarms())[0]).toEqual(first);
    expect(w.logs.slice(k)).toEqual([expect.stringMatching(/^ledger import: "git" "/)]);
    expect(w.state()?.through).toBe(w.since);
    // the reconciler waits at the commit after it, and `reconcile.mirror` says why
    w.r.merge(w.r.edit(PAGE, '| 批 1 开了；', '| 批 1 合并了；'));
    expect(await w.reconciler.tick()).toMatchObject({ stopped: 'mirror' });
    h.back();
    await w.agentRound();
    expect([w.state()?.through, w.reconcileState()?.through]).toEqual([w.r.head(), w.r.head()]);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
  });

  it('an effectivity table that does not read on a commit of main: the reconciler\'s alarm code in both cells of the agent\'s status, logged once, until the mirror reads it (DD-471)', LIMIT, async () => {
    let repaired = false;
    const w = world({
      mirror: r => {
        const g = new CliGit(r.clone!);
        const show = g.show.bind(g);
        g.show = async (c, p) => (repaired ? (await show(c, p))?.replace('| 0.3 | 暗 |', '| 0.3 | 影子 |') : show(c, p));
        return { git: g };
      },
    });
    await w.agentRound();
    const [n, k] = [w.l.server.events.length, w.logs.length];
    const c = w.r.table({ koine: '暗' });
    await w.agentRound();
    await w.agentRound();
    const why = { code: 'effectivity', reason: expect.stringMatching(new RegExp(`^${c.slice(0, 8)}: the effectivity table does not read: .*暗`)) };
    expect(await w.l.alarms()).toEqual([expect.objectContaining(why), expect.objectContaining(why)]);
    expect(w.logs.slice(k)).toEqual([expect.stringMatching(/^ledger import: "effectivity" "/)]);
    expect([w.state()?.through, w.reconcileState()?.through, w.l.server.events.length]).toEqual([w.since, c, n]);
    repaired = true;
    await w.agentRound();
    expect(w.state()?.through).toBe(c);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
  });

  it('any other error thrown at the first import, while a commit\'s events are computed or in the rebuild: the alarm `unexpected` in both cells, logged once, nothing written, gone when the mirror moves on (DD-471)', LIMIT, async () => {
    let broken = true;
    const w = world({
      mirror: () => ({
        planAt: () => {
          if (broken) throw new TypeError('no plan in this test');
          return plan;
        },
      }),
    });
    /** Two rounds stopped there: one alarm, one line in the log, and none of the mirror's events. */
    const stopped = async (at: string, round = w.agentRound) => {
      const [n, k] = [w.l.server.events.length, w.logs.length];
      await round();
      await round();
      const why = expect.objectContaining({ code: UNEXPECTED, reason: `${at}: no plan in this test` });
      expect(await w.l.alarms()).toEqual([why, why]);
      expect(w.logs.slice(k)).toEqual([`ledger import: "${UNEXPECTED}" "${at}: no plan in this test"`]);
      expect(w.after(n).filter(e => e.mode === 'derived')).toEqual([]);
    };
    await stopped(`the import at ${w.since.slice(0, 8)}`);
    expect(w.state()).toBeUndefined();
    broken = false;
    await w.agentRound();
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
    // a commit followed: thrown inside the agent's write, whose queue goes on
    const c = w.r.merge(w.r.edit(PAGE, '| 已开工，未勾选；', '| 批 1 开了；'));
    broken = true;
    await stopped(c.slice(0, 8));
    expect([w.state()?.through, w.reconcileState()?.through]).toEqual([w.since, c]);
    broken = false;
    await w.agentRound();
    expect(w.state()?.through).toBe(c);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
    // the state lost
    broken = true;
    const again = w.pair();
    await stopped(`rebuilding the import's state at ${w.since.slice(0, 8)}`, again.agentRound);
    expect(again.st.mirror).toBeUndefined();
    broken = false;
    await again.agentRound();
    expect(again.st.mirror?.through).toBe(c);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
  });

  it('a state that does not save, of the import or of a commit followed: the alarm `unexpected`, logged once, goes when it saves, main where it was (DD-471; review 1 L1, verification 1 L1)', LIMIT, async () => {
    const st: { s?: MirrorState } = {};
    let full = 1; // how many saves fail
    const save = (x: MirrorState) => {
      if (full > 0) {
        full--;
        throw new Error('no space left on device');
      }
      st.s = JSON.parse(JSON.stringify(x)) as MirrorState;
    };
    const w = world({ mirror: () => ({ state: { load: () => st.s, save } }) });
    expect(await w.mirror.tick()).toMatchObject({ stopped: UNEXPECTED });
    expect(st.s?.alarm).toMatchObject({ code: UNEXPECTED, reason: `the import at ${w.since.slice(0, 8)}: no space left on device` });
    await w.agentRound();
    await w.agentRound();
    expect(st.s).toMatchObject({ through: w.since });
    expect(st.s).not.toHaveProperty('alarm');
    const c = w.r.merge(w.r.edit(PAGE, '| 已开工，未勾选；', '| 批 1 开了；'));
    full = 1;
    await w.agentRound();
    const [n, why] = [w.l.server.events.length, expect.objectContaining({ code: UNEXPECTED, reason: `${c.slice(0, 8)}: no space left on device` })];
    expect(st.s?.through).toBe(c);
    expect(await w.l.alarms()).toEqual([why, why]);
    await w.agentRound();
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
    expect(st.s).not.toHaveProperty('alarm');
    expect(w.l.server.events.length).toBe(n);
    // no save for some rounds: the alarm's own does not either, which the first round throws
    const d = w.r.merge(w.r.edit(PAGE, '| 批 1 开了；', '| 已开工，未勾选；'));
    const k = w.logs.length;
    full = Infinity;
    for (let i = 0; i < 3; i++) await w.agentRound();
    expect(w.logs.slice(k)).toEqual([`ledger import: "${UNEXPECTED}" "${d.slice(0, 8)}: no space left on device"`, 'ledger import: no space left on device']);
    full = 0;
    await w.agentRound();
    expect(st.s?.through).toBe(d);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
  });

  it('a clone git complains of on stderr and still reads whole (an empty commit-graph, an alternate that is not there, a broken pack index left behind): the grep gives its lines, the import and the mirror go on, no alarm (koine/0.3/A05/T09 D3)', LIMIT, async () => {
    const w = world();
    const objects = path.join(w.r.clone!, '.git', 'objects');
    for (const d of ['info', 'pack']) mkdirSync(path.join(objects, d), { recursive: true });
    writeFileSync(path.join(objects, 'info', 'commit-graph'), '');
    writeFileSync(path.join(objects, 'info', 'alternates'), '/no/such/objects\n');
    for (const x of ['idx', 'pack']) writeFileSync(path.join(objects, 'pack', `pack-${'1'.repeat(40)}.${x}`), '');
    await w.agentRound();
    const c = w.r.merge(w.r.edit(PAGE, '| 已开工，未勾选；', '| 批 1 开了；'));
    await w.agentRound();
    expect([await w.l.alarms(), w.logs]).toEqual([[undefined, undefined], [expect.stringMatching(/^ledger import: koine imported at /)]]);
    expect([w.state()?.through, w.reconcileState()?.through]).toEqual([c, c]);
    // git says all three, in the clone as the rounds left it, and exits 0
    const g = spawnSync('git', ['-C', w.r.clone!, 'grep', '-n', 'DD-231', c, '--', 'progress'], { encoding: 'utf8' });
    expect([g.status, ...['commit-graph file', '/no/such/objects', 'index file'].map(x => g.stderr.split('\n').some(l => l.startsWith('error: ') && l.includes(x)))]).toEqual([0, true, true, true]);
    expect((await new GitTree(w.r.clone!, c).grep('DD-231', ['progress'])).map(l => `${c}:${l.path}:${l.line}:${l.text}`)).toEqual(g.stdout.trimEnd().split('\n'));
  });

  it('the first import, and the rebuild of a lost state, with a read of git that fails: the alarm in both cells, gone once they are written (koine/0.3/A05/T09 D1 (vi), D4; DD-455)', LIMIT, async () => {
    const w = world();
    git(w.r.clone!, 'fetch', '-q', 'origin');
    const h = hideObject(w.r.clone!, `${w.since}:docs/governance/tracking.md`);
    await w.agentRound();
    await w.agentRound();
    const s8 = w.since.slice(0, 8);
    const why = { code: 'git', reason: expect.stringMatching(new RegExp(`^the import at ${s8}: git show ${w.since}:docs/governance/tracking\\.md: exit 128: `)) };
    expect(await w.l.alarms()).toEqual([expect.objectContaining(why), expect.objectContaining(why)]);
    expect(w.logs).toHaveLength(1);
    expect(w.l.server.events).toEqual([]);
    h.back();
    await w.agentRound();
    expect(w.state()?.through).toBe(w.since);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
    // the state lost after a commit is mirrored: its page not read holds the rebuild
    const c = w.r.merge(w.r.edit(PAGE, '| 已开工，未勾选；', '| 批 1 开了；'));
    await w.agentRound();
    const n = w.l.server.events.length;
    const page = hideObject(w.r.clone!, `${c}:${PAGE}`);
    const again = w.pair();
    await again.agentRound();
    const held = { code: 'git', reason: expect.stringMatching(new RegExp(`^rebuilding the import's state at ${c.slice(0, 8)}: git cat-file --batch: exit 0: ${PAGE} at .*${page.id}`)) };
    expect(await w.l.alarms()).toEqual([expect.objectContaining(held), expect.objectContaining(held)]);
    expect(again.st.mirror).toBeUndefined();
    page.back();
    await again.agentRound();
    expect(again.st.mirror?.through).toBe(c);
    expect(await w.l.alarms()).toEqual([undefined, undefined]);
    expect(w.l.server.events.length).toBe(n);
  });

  it('the reconciler takes a commit only once the mirror holds the one before it; a check reopened after the import does not close the task (review 1 M1)', LIMIT, async () => {
    const T = 'koine/0.3/A05/T01';
    const batch1 = `---\nkind: batch\ndate: 2026-12-06\ntask: ${T}\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n`;
    const reopen = `---\nkind: plan-change\ndate: 2026-12-07\ntasks: [${T}]\ncriteria_reopened: [{task: ${T}, after_batch: 1, criteria: [D1]}]\n---\n\n# 计划变更记录\n`;
    const close = `---\nkind: close\ndate: 2026-12-07\ntask: ${T}\nbatch: 2\ncriteria_checked: [D2]\ncloses: true\nresult: PASS\n---\n\n本批勾选：D2\n`;
    const closes = (evs: readonly LedgerEventLike[]) => evs.filter(e => e.type === 'claim.confirm' && (e.payload as { claim: string }).claim === 'close' && e.subject === T).map(e => e.mode);
    for (const oneRound of [false, true]) {
      // D1 checked before the import (main group), reopened after it, then the close checks D2 only
      const w = world({ before: r => void r.merge({ 'progress/history/koine/2026-12-06-a05-t01-batch1.md': batch1 }) });
      await w.round();
      const n = w.l.server.events.length;
      w.r.merge({ 'progress/history/koine/2026-12-07-a05-t01-plan-change.md': reopen });
      if (!oneRound) await w.round();
      w.r.merge({ 'progress/history/koine/2026-12-07-a05-t01-close.md': close });
      if (oneRound) {
        // the mechanism: the reconciler stops after one commit, until the mirror holds it
        expect(await w.reconciler.tick()).toEqual({ reconciled: 1, closed: 0, stopped: 'mirror' });
        expect(await w.mirror.tick()).toMatchObject({ mirrored: 1 });
      }
      await w.round();
      expect(closes(w.after(n))).toEqual([]);
      expect(w.reconciler.status()?.held.map(h => h.subject)).toEqual([T]);
      expect(await w.reconciler.selfCheck()).toEqual({ ok: true, problems: [] });
    }
  });

  it('a followed commit starts from a copy of the projection the agent keeps, not a replay; its drafts are a replay\'s, byte for byte, and the kept projection is left as it was (DD-242)', LIMIT, async () => {
    const w = world();
    await w.round();
    const n = w.l.server.events.length;
    w.r.merge({
      'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n',
      ...w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'),
    });
    expect(await w.reconciler.tick()).toMatchObject({ reconciled: 1 });
    const seen: { replays: number; same: boolean; keptAlike: boolean; drafts: number }[] = [];
    const st: { s?: MirrorState } = { s: JSON.parse(JSON.stringify(w.state())) as MirrorState };
    const m = new Mirror({
      spec: () => spec, repo: w.r.clone!, git: new CliGit(w.r.clone!), planAt, effectiveDay: () => undefined,
      write: compute => w.l.agent.runInternal('importer', IMPORTER_ACTOR, (evs, kept: Kept) => {
        const before = jcs(kept.state);
        const r0 = replays();
        const drafts = compute(evs, kept);
        const used = replays() - r0;
        // the same commit computed on a replay of the same events, as before DD-242
        const again = compute(evs);
        seen.push({ replays: used, same: jcs(drafts) === jcs(again), keptAlike: jcs(kept.state) === before, drafts: drafts?.length ?? 0 });
        return drafts;
      }),
      state: { load: () => st.s, save: x => (st.s = JSON.parse(JSON.stringify(x)) as MirrorState) }, since: w.since,
      target: () => w.reconciler.reconciledThrough() as string, now: () => '2026-12-06T12:00:00Z',
    });
    expect(await m.tick()).toEqual({ imported: [], mirrored: 1 });
    expect(seen).toEqual([{ replays: 0, same: true, keptAlike: true, drafts: 3 }]);
    expect(w.after(n).map(e => [e.type, e.mode])).toEqual([['claim.confirm', 'shadow'], ['record.merged', 'shadow'], ['genesis', 'derived'], ['claim.confirm', 'derived'], ['record.merged', 'derived']]);
  });

  it('the merge of an instantiation with the close record of a task of the old stage: mirrored on the plan of the stage the table gives, not held with plan-unknown (koine/0.3/A05/T10 D1 (vi), D4; DD-381)', LIMIT, async () => {
    const T = 'koine/0.3/A05/T01';
    const w = world({ before: r => void r.merge({ 'plans/koine-0.3.md': stagePlanText('koine', '0.3', [{ id: T, criteria: ['D1', 'D2'] }]) }) });
    await w.round();
    const n = w.l.server.events.length;
    const next = (text: string) => text.replaceAll('koine/0.3/', 'koine/0.4/').replaceAll('koine-0.3', 'koine-0.4').replaceAll('koine 0.3', 'koine 0.4');
    const c = w.r.merge({
      'progress/README.md': next(w.r.read('progress/README.md')), 'progress/projects/koine-0.4.md': next(w.r.read('progress/projects/koine-0.3.md')),
      'plans/koine-0.4.md': stagePlanText('koine', '0.4', [{ id: 'koine/0.4/A00/T00' }]), 'docs/governance/tracking.md': tracking({ koine: '影子' }).replace('| koine | 0.3 |', '| koine | 0.4 |'),
      'progress/history/koine/2026-12-07-a05-t01-close.md': `---\nkind: close\ndate: 2026-12-07\ntask: ${T}\nbatch: 1\ncriteria_checked: [D1, D2]\ncloses: true\nresult: PASS\n---\n\n本批勾选：D1、D2\n`,
    });
    expect(await w.reconciler.tick()).toMatchObject({ reconciled: 1 });
    // the mirror with the views the agent wires (ledger/reconcile/views.ts)
    const st: { s?: MirrorState } = { s: JSON.parse(JSON.stringify(w.state())) as MirrorState };
    const m = new Mirror({
      spec: () => spec, repo: w.r.clone!, git: new CliGit(w.r.clone!), write: compute => w.l.agent.runInternal('importer', IMPORTER_ACTOR, compute), ...reconcileViews(w.r.clone!, () => spec, () => undefined), effectiveDay: () => undefined,
      state: { load: () => st.s, save: x => (st.s = JSON.parse(JSON.stringify(x)) as MirrorState) }, since: w.since, target: () => w.reconciler.reconciledThrough() as string, now: () => '2026-12-06T12:00:00Z',
    });
    expect(await m.tick()).toEqual({ imported: [], mirrored: 1 });
    expect([st.s?.through, st.s?.alarm]).toEqual([c, undefined]);
    const replayed = w.after(n).filter(e => e.mode === 'derived' && e.type === 'claim.confirm').map(e => [e.subject, (e.payload as { claim: string }).claim]);
    expect(replayed).toEqual([[T, 'checked'], [T, 'close']]);
    expect(replay(spec, w.l.server.events).groups.main.tasks[T]).toMatchObject({ closed: true, result: 'PASS' });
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

  it('a closed stage\'s rows the ledger lacks are written at the next commit followed, nothing removed; a DEFERRED row moved back is one changed row (koine/0.3/A05/T04 D2, row 9)', LIMIT, async () => {
    // The ledger without the closed page's two rows (as the importer before koine/0.3/A05/T04 wrote it): the page
    // comes after the import commit; the mirror reads it with the importer's stagePages (readAt), no condition of its own.
    const PAGE = 'progress/projects/kalyx-0.1.md';
    const sample = readFileSync(path.join(SAMPLES, PAGE), 'utf8');
    const w = world({
      rows: { kalyx: '影子' },
      before: r => {
        git(r.work, 'rm', '-q', PAGE);
        git(r.work, 'commit', '-q', '-m', 'the closed page later');
        git(r.work, 'push', '-q', 'origin', 'main');
      },
    });
    await w.round();
    const findings = () => replay(spec, w.l.server.events).groups.main.findings;
    expect(Object.hasOwn(findings(), 'CD-57')).toBe(true);
    expect(['CD-90', 'CD-91'].filter(id => Object.hasOwn(findings(), id))).toEqual([]);
    const n = w.l.server.events.length;
    w.r.merge({ [PAGE]: sample });
    await w.round();
    const genesis = (k: number) => w.after(k).filter(e => e.type === 'genesis').map(e => e.payload as { fact: string; value: Record<string, unknown> });
    const written = genesis(n);
    expect(written.map(p => `${p.fact} ${String(p.value.id ?? p.value.prefix)}`).sort()).toEqual(['finding.row CD-90', 'finding.row CD-91', 'id.floor CD']);
    expect(written.some(p => p.value.removed === true)).toBe(false);
    expect(written.find(p => p.value.id === 'CD-91')!.value).toMatchObject({ stage: 'kalyx/0.1', table: 'disposed', state: 'DEFERRED', closed_stage: true });
    expect(findings()['CD-90']).toMatchObject({ stage: 'kalyx/0.1', state: 'OPEN', assignees: ['kalyx/0.2/F01/T00'] });
    // CD-91 moved back to the open table (OPEN, assigned to a task of the current stage): one changed row
    const m = w.l.server.events.length;
    const moved = sample
      .replace(/^\| CD-91 .*\n/m, '')
      .replace(/^(\| CD-90 .*\n)/m, '$1| CD-91 | 2026-11-11 | OPEN | `kalyx/0.1/F00/T00` 批 1 | 已关闭阶段的 DEFERRED | 解除条件已满足：由 `kalyx/0.2/F01/T00` 承接；移回本表 | `kalyx/0.2/F01/T00` |\n');
    w.r.merge({ [PAGE]: moved });
    await w.round();
    const again = genesis(m);
    expect(again.map(p => `${p.fact} ${String(p.value.id)}`)).toEqual(['finding.row CD-91']);
    expect(again[0].value).toMatchObject({ table: 'open', state: 'OPEN', after: 'CD-90', assignees: ['kalyx/0.2/F01/T00'], closed_stage: true, stage: 'kalyx/0.1' });
  });

  it('an answer file corrected after the import: the rebuild does not stop with state-lost, and the next commit followed writes the corrected file (koine/0.3/A05/T03 d1 no 40)', LIMIT, async () => {
    const a = answersDir();
    const w = world({ answers: a.src });
    await w.round();
    const rowOf = () => {
      const v = genesisFacts(spec, w.l.server.events).get('koine')!.get('decision.row\u0000OD-D274')!.value;
      return [v.file, v.sha256];
    };
    expect(rowOf()).toEqual(['koine-03/owner-answers-od-d274.json', sha256Of(a.file('koine-03/owner-answers-od-d274.json'))]);
    // a commit the mirror writes (a page), so the rebuild computes that commit again
    const page = w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    await w.round();
    expect(w.state()!.through).toBe(page);
    // the file corrected (its SHA-256 changes), then both state files lost
    const fixed = a.file('koine-03/owner-answers-od-d274.json').replace('样例会话', '样例会话（更正）');
    writeFileSync(path.join(a.art, 'koine-03/owner-answers-od-d274.json'), fixed);
    const n = w.l.server.events.length;
    const q = w.pair();
    await q.round();
    expect(q.mirror.alarmNow()).toBeUndefined();
    expect(q.st.mirror?.through).toBe(page);
    expect(w.l.server.events.length).toBe(n);
    // the next commit followed writes the decided row again with the corrected file; T57 reads it
    w.r.merge({ 'progress/history/koine/2026-12-08-a05-t01-batch2.md': '---\nkind: batch\ndate: 2026-12-08\ntask: koine/0.3/A05/T01\nbatch: 2\ncriteria_checked: [D2]\n---\n\n本批勾选：D2\n' });
    await q.round();
    expect(rowOf()).toEqual(['koine-03/owner-answers-od-d274.json', sha256Of(fixed)]);
    expect(replay(spec, w.l.server.events as LedgerEvent[]).groups.main.decisions['OD-D274'].sha256).toBe(sha256Of(fixed));
  });

  it.skipIf(!permsHold)('an answer file that does not read holds the import, then a commit followed, with the alarm answers-unread and nothing written; read again, the mirror goes on (review 1 M2)', LIMIT, async () => {
    const a = answersDir();
    const later = path.join(a.art, 'krepi', 'owner-answers-krepi-350.json');
    const w = world({ answers: a.src });
    const n0 = w.l.server.events.length;
    chmodSync(later, 0o000);
    try {
      await w.round();
      expect(w.state()).toBeUndefined();
      expect(w.l.server.events.length).toBe(n0);
      expect(w.mirror.status()).toEqual({ alarm: { code: ANSWERS_UNREAD, reason: expect.stringContaining('krepi/owner-answers-krepi-350.json (unreadable: EACCES)'), at: '2026-12-06T12:00:00Z' } });
      expect(await w.reconciler.tick()).toMatchObject({ stopped: 'import' });
    } finally {
      chmodSync(later, 0o644);
    }
    await w.round();
    expect(w.state()).toMatchObject({ through: w.since });
    expect(w.mirror.alarmNow()).toBeUndefined();
    // a commit followed while the file does not read: held there, nothing of it written
    const page = w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    chmodSync(later, 0o000);
    try {
      const n = w.l.server.events.length;
      await w.round();
      expect(w.state()!.through).toBe(w.since);
      expect(w.mirror.alarmNow()).toMatchObject({ code: ANSWERS_UNREAD, reason: expect.stringContaining(`${page.slice(0, 8)}: 1 entry of the answer directories not read`) });
      expect(w.l.server.events.length).toBe(n);
    } finally {
      chmodSync(later, 0o644);
    }
    await w.round();
    expect(w.state()!.through).toBe(page);
    expect(w.mirror.alarmNow()).toBeUndefined();
  });

  it('a session writes while the answer files are read (DD-469): answered before the reading ends, and what the mirror writes is computed after it, on the ledger that holds it', LIMIT, async () => {
    const a = answersDir();
    // The directories given, telling when the first and the last of them is read.
    const told: string[] = [];
    let first: (() => void) | undefined, last: (() => void) | undefined;
    const telling = (dir: string, tell: () => void) => ({ recursive: false, get dir() { tell(); return dir; } });
    const w = world({ answers: { artifacts: a.src.artifacts, dirs: [telling('koine-03', () => first?.()), telling('krepi', () => last?.())] } });
    await w.round();
    const page = w.r.merge(w.r.edit('progress/projects/koine-0.3.md', '| 已开工，未勾选；', '| 批 1 开了；'));
    expect(await w.reconciler.tick()).toMatchObject({ reconciled: 1 });
    const n = w.l.server.events.length;
    let answer: unknown;
    first = () => {
      first = undefined;
      told.push('sent');
      // Another writer's event of the subject the mirror writes (the facts' project), and a session's request.
      w.l.server.inject({
        id: 'other-000001', type: 'slots.set', project: 'koine', subject: 'koine', expect: 0, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-06T12:00:00Z',
        payload: { slots: 5, decision: 'OD-D274', date: '2026-12-06', stage: '0.3' }, sig: `${'A'.repeat(86)}==`,
      });
      void w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'notice.send', subject: 'koine', payload: { to: ['krepi'], about: 'koine#901', kind: 'consult' } }] }, '/w/worktrees/koine/0.3-x')
        .then(r => { answer = r; told.push('answered'); });
    };
    last = () => {
      last = undefined;
      told.push('last directory');
    };
    const run = w.l.agent.runInternal.bind(w.l.agent);
    w.l.agent.runInternal = (source, actor, compute) => run(source, actor, (events, kept) => {
      told.push(`computed on ${events.length - n} more, projection at ${kept.state.seq - n}`);
      return compute(events, kept);
    });
    expect(await w.mirror.tick()).toEqual({ imported: [], mirrored: 1 });
    expect(answer).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: n + 2 }] });
    expect(told).toEqual(['sent', 'answered', 'last directory', 'computed on 2 more, projection at 2']);
    // its drafts stored at once, none refused for a stale `expect`
    expect(w.after(n + 2).map(e => [e.type, e.subject, e.expect])).toEqual([['genesis', 'koine', n + 1]]);
    expect([w.state()!.through, w.mirror.alarmNow()]).toEqual([page, undefined]);
  });

  it('an intro the page adds, changes or drops while in the shadow period is written, written again or removed (DD-241)', LIMIT, async () => {
    const w = world();
    await w.round();
    const intro = (n: number) => w.after(n).map(e => e.payload as { fact: string; value: Record<string, unknown> }).filter(p => p.fact === 'section.intro').map(p => p.value);
    const page = w.r.read('progress/projects/koine-0.3.md');
    const was = '执行中发现的问题登记在此（TS-08；样例）。';
    // added to 里程碑, changed in 发现登记 (a link rebased to the root)
    const n = w.l.server.events.length;
    const edited = page.replace('## 里程碑\n', '## 里程碑\n\n里程碑行照计划。\n').replace(was, '登记照 [文档元数据](../../docs/governance/metadata.md#发现)。');
    w.r.merge({ 'progress/projects/koine-0.3.md': edited });
    await w.round();
    expect(intro(n)).toEqual([
      { section: 'milestones', page: 'progress/projects/koine-0.3.md', lines: ['里程碑行照计划。'] },
      { section: 'open-findings', page: 'progress/projects/koine-0.3.md', lines: ['登记照 [文档元数据](/docs/governance/metadata.md#发现)。'] },
    ]);
    // dropped
    const m = w.l.server.events.length;
    w.r.merge({ 'progress/projects/koine-0.3.md': edited.replace('\n里程碑行照计划。\n', '') });
    await w.round();
    expect(intro(m)).toEqual([{ section: 'milestones', removed: true }]);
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
    const submit = () => w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [cutover] }, '/w/worktrees/koine/0.3-c01-t00');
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

  /** koine's status page as the cutover pull request writes it: the pointer page, one sentence a section (metadata.md, 指向页). */
  const POINTER = (() => {
    const one = '本节的内容在 atlas 台账（[渲染页](https://example.invalid/ledger)）。';
    return ['# koine 0.3 阶段：当前状态', '', '本页是指向页：工作态在 atlas 台账。', '',
      ...['里程碑', '任务', '活动位数', '下一步', '待负责人决定'].flatMap(h => [`## ${h}`, '', one, '']),
      '### 已决定', '', one, '', '## 发现登记', '', one, '', '### 已处置', '', one, ''].join('\n');
  })();
  const BATCH1 = '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\nfindings: [DD-245]\n---\n\n本批勾选：D1\n';
  /** What the ledger's main group holds of koine's pages: the imported facts but the floors, the findings and the decisions. */
  const holds = (w: { l: { server: { events: readonly unknown[] } } }) => {
    const events = w.l.server.events as Parameters<typeof replay>[1];
    const g = replay(spec, events).groups.main;
    const facts = [...(genesisFacts(spec, events).get('koine')?.values() ?? [])].filter(f => f.fact !== 'id.floor');
    return { facts: facts.map(f => `${f.fact} ${f.key} ${jcs(f.value)}`).sort(), findings: Object.keys(g.findings).filter(id => id.startsWith('DD-')).sort(), decisions: Object.keys(g.decisions).sort() };
  };

  it('the cutover pull request\'s merge, its status page the pointer page: only the floors and the records are read there, no row or intro is removed (DD-264)', LIMIT, async () => {
    const w = world();
    await w.round();
    const was = holds(w);
    expect(was.facts.length).toBeGreaterThan(20);
    const n = w.l.server.events.length;
    // the cutover pull request: the pointer page, the row 台账, and a batch record that registers DD-245 in git
    const cut = w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '台账' }), 'progress/projects/koine-0.3.md': POINTER, 'progress/history/koine/2026-12-07-a05-t01-batch1.md': BATCH1 });
    w.l.head.rows = { koine: '台账' };
    await w.round();
    expect(w.mirror.mirrored('koine', cut)).toBe(true);
    const written = w.after(n).filter(e => String(e.id).includes(cut.slice(0, 12)));
    // the floor the record raises, and the record replayed (derived); not one fact of the page removed or rewritten
    expect(written.filter(e => e.type === 'genesis').map(e => e.payload)).toEqual([expect.objectContaining({ fact: 'id.floor', value: { prefix: 'DD', max: 245 } })]);
    expect(written.filter(e => e.mode === 'derived' && e.source === 'reconciler').map(e => [e.type, e.subject])).toEqual([
      ['claim.confirm', 'koine/0.3/A05/T01'], ['record.merged', 'progress/history/koine/2026-12-07-a05-t01-batch1.md'],
    ]);
    expect(holds(w)).toEqual(was);
    // the cutover goes in, and its state is the page's of the first parent
    const cutover = { type: 'cutover', subject: 'koine', project: 'koine', payload: { stage: '0.3', commit: cut, deadline: '2027-01-05' } };
    expect(await w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [cutover] }, '/w/worktrees/koine/0.3-c01-t00')).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    expect(renderStatus({ spec, names }, 'koine', '0.3', w.l.server.events as Parameters<typeof renderStatus>[3])).toContain('| DD-224 |');
  });

  it('a project founded on the ledger (its row first appears and reads 台账): nothing of it is written, its cutover names that commit alone, and a state lost is rebuilt the same (koine/0.4/A05/T02 D2)', LIMIT, async () => {
    const w = world();
    await w.round();
    const n = w.l.server.events.length;
    const born = w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '影子', kyto: '台账' }), 'progress/projects/kyto-0.1.md': POINTER.replaceAll('koine 0.3', 'kyto 0.1') });
    w.l.head.rows = { koine: '影子', kyto: '台账' };
    await w.round();
    expect([w.after(n), w.mirror.alarmNow(), w.state()?.founded, w.state()?.imported.kyto]).toEqual([[], undefined, { kyto: born }, undefined]);
    /** Another mirror with no state, on the same ledger and main: it writes nothing and has the state of the one that walked. */
    const rebuilt = async () => {
      const count = w.l.server.events.length;
      const lost = w.pair();
      await lost.round();
      expect(w.l.server.events.length).toBe(count);
      expect(lost.st.mirror).toEqual(w.state());
      expect(lost.mirror.mirrored('kyto', born)).toBe(true);
    };
    await rebuilt();
    const later = w.r.merge(BATCH_AFTER);
    await w.round();
    await rebuilt();
    const submit = (commit: string) => w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'cutover', subject: 'kyto', project: 'kyto', payload: { stage: '0.1', commit, deadline: '2027-01-05' } }] }, '/w/worktrees/koine/kyto-founding');
    for (const commit of [w.since, later]) expect(await submit(commit)).toMatchObject({ ok: false, outcomes: [{ code: 'not-mirrored' }] });
    expect(await submit(born)).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
  });

  it('a project whose row reads 影子 first is imported, never founded: its cutover needs the commit imported again; two projects founded by one commit each count at it (koine/0.4/A05/T02 D2)', () => {
    const table = (rows: Record<string, LedgerState>): CommitTable => ({ effectivity: p => rows[p], stage: () => '0.1', projects: () => Object.keys(rows) });
    const none = () => false;
    const [a, b] = ['a'.repeat(40), 'b'.repeat(40)];
    expect(founded({}, a, table({}), table({ kyto: '台账', kosmo: '台账', koine: '影子' }), none)).toEqual({ kyto: a, kosmo: a });
    expect(founded({ kyto: a }, b, table({ kyto: '台账' }), table({ kyto: '台账', koine: '影子' }), none)).toEqual({ kyto: a });
    // 影子 before, or imported, or taken back
    expect(founded({}, b, table({ kyto: '影子' }), table({ kyto: '台账' }), none)).toEqual({});
    expect(founded({}, b, table({}), table({ kyto: '台账' }), p => p === 'kyto')).toEqual({});
    expect(founded({ kyto: a }, b, table({ kyto: '台账' }), table({}), none)).toEqual({});
  });

  it('a project with neither an imported fact nor a cutover has no rendered page (koine/0.4/A05/T02 D2)', () => {
    const lease = [{ seq: 1, id: 'founding-000001', type: 'id.lease', project: 'kyto', subject: 'MD', payload: { from: 1, to: 5 }, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-07T08:00:00Z' }] as unknown as Parameters<typeof replay>[1];
    expect(exportRenderer(() => ({ spec, names }))('kyto', '0.1', new Map(), { group: replay(spec, lease).groups.main, events: lease })).toBeUndefined();
  });

  it('a founding taken back before its cutover and merged again counts at the later commit, walked on or rebuilt (koine/0.4/A05/T02 D2)', LIMIT, async () => {
    const w = world();
    await w.round();
    const found = () => w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '影子', kyto: '台账' }), 'progress/projects/kyto-0.1.md': POINTER.replaceAll('koine 0.3', 'kyto 0.1') });
    const first = found();
    await w.round();
    w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '影子' }) });
    await w.round();
    const again = found();
    w.l.head.rows = { koine: '影子', kyto: '台账' };
    await w.round();
    expect([w.mirror.mirrored('kyto', first), w.mirror.mirrored('kyto', again)]).toEqual([false, true]);
    w.r.merge(BATCH_AFTER);
    await w.round();
    const lost = w.pair();
    await lost.round();
    expect(lost.st.mirror).toEqual(w.state());
    const submit = (commit: string) => w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'cutover', subject: 'kyto', project: 'kyto', payload: { stage: '0.1', commit, deadline: '2027-01-05' } }] }, '/w/worktrees/koine/kyto-founding');
    expect(await submit(first)).toMatchObject({ outcomes: [{ code: 'not-mirrored' }] });
    expect(await submit(again)).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
  });

  it('(i) a project founded on the ledger, never imported: its cutover at the founding commit goes in, and the export renders its page (koine/0.4/A05/T02 D1)', LIMIT, async () => {
    const w = world();
    await w.round();
    const born = w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '影子', kyto: '台账' }), 'progress/projects/kyto-0.1.md': POINTER.replaceAll('koine 0.3', 'kyto 0.1') });
    w.l.head.rows = { koine: '影子', kyto: '台账' };
    await w.round();
    const cutover = { type: 'cutover', subject: 'kyto', project: 'kyto', payload: { stage: '0.1', commit: born, deadline: '2027-01-05' } };
    const answer = await w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [cutover] }, '/w/worktrees/koine/kyto-founding');
    // the page of an export that holds the event, whether or not the agent took it above
    const events = [{ ...cutover, seq: 1, id: 'founding-000001', mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-07T08:00:00Z' }] as unknown as Parameters<typeof replay>[1];
    const page = exportRenderer(() => ({ spec, names }))('kyto', '0.1', new Map(), { group: replay(spec, events).groups.main, events });
    expect({ cutover: (answer.outcomes as { status: string; code?: string }[]).map(o => o.code ?? o.status), page: page?.split('\n')[0] ?? 'no page' })
      .toEqual({ cutover: ['stored'], page: `# kyto 0.1 阶段：当前状态（${RENDER_MARK}）` });
  });

  it('the rollback pull request\'s merge is read: the page it renders back is mirrored at that commit, its records are not replayed there (DD-264)', LIMIT, async () => {
    const w = world();
    await w.round();
    const page = w.r.read('progress/projects/koine-0.3.md');
    const cut = w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '台账' }), 'progress/projects/koine-0.3.md': POINTER });
    w.l.head.rows = { koine: '台账' };
    await w.round();
    const submit = (type: string, commit: string) =>
      w.l.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type, subject: 'koine', project: 'koine', payload: { stage: '0.3', commit, ...(type === 'cutover' ? { deadline: '2027-01-05' } : {}) } }] }, '/w/worktrees/koine/0.3-c01-t00');
    expect(await submit('cutover', cut)).toMatchObject({ ok: true });
    // the rollback pull request: the page rendered back (here: the page before the cutover with a finding registered
    // in the ledger meanwhile, DD-246, and a task row changed), the row 已回退, and a record merged with it
    const row = '| DD-246 | 2026-12-08 | OPEN | `koine/0.3/A05/T01` 批 1 | （中）切换之后在台账中登记 | 由 `koine/0.3/A05/T02` 承接 | `koine/0.3/A05/T02` |\n';
    const back = page.replace(/^(\| DD-224 .*\n)/m, `$1${row}`).replace('| 已开工，未勾选；', '| 回退时渲染；');
    const k = w.l.server.events.length;
    const rb = w.r.merge({ 'docs/governance/tracking.md': tracking({ koine: '已回退' }), 'progress/projects/koine-0.3.md': back, 'progress/history/koine/2026-12-07-a05-t01-batch1.md': BATCH1 });
    w.l.head.rows = { koine: '已回退' };
    await w.round();
    expect(w.mirror.mirrored('koine', rb)).toBe(true);
    const here = w.after(k).filter(e => String(e.id).includes(rb.slice(0, 12)));
    // the page's differences, written at the rollback's merge (ig-), and none of its records replayed by the mirror (im-)
    expect(here.filter(e => String(e.id).startsWith('im-'))).toEqual([]);
    expect(here.filter(e => e.type === 'genesis').map(e => (e.payload as { fact: string; value: { id?: string } }).value.id ?? (e.payload as { fact: string }).fact).sort())
      .toEqual(['DD-246', 'id.floor', 'koine/0.3/A05/T01']);
    // after the rollback the rendered page is the page as git has it at the rollback, not the facts of the cutover
    expect(await submit('rollback', rb)).toMatchObject({ ok: true });
    const rendered = renderStatus({ spec, names }, 'koine', '0.3', w.l.server.events as Parameters<typeof renderStatus>[3]);
    expect(rendered).toContain('| DD-246 | 2026-12-08 | OPEN |');
    expect(rendered).toContain('| 回退时渲染；');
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

  it('a commit whose first fact is stored and not read back: the next of its subject is not lost, the commit is written whole once the link is back (DD-404; koine/0.3/A05/T06 D1 (a), design row 3)', LIMIT, async () => {
    const w = world();
    await w.round();
    // a page-only commit: two task rows change, two genesis facts of koine (one subject), the mirror's only events there
    const page = 'progress/projects/koine-0.3.md';
    const text = w.r.read(page).replace('| 已开工，未勾选；', '| 批 1 开了；').replace('| 未开工 |', '| 下一个 |');
    const c = w.r.merge({ [page]: text });
    // the link drops right after the first of them is stored (the client's 5-s timeout and 30-s backoff)
    const post = w.l.server.post.bind(w.l.server);
    let drop = true;
    w.l.server.post = async (events: readonly Record<string, unknown>[]) => {
      const a = await post(events);
      if (drop && a.results.some(r => r.status === 201)) {
        drop = false;
        w.l.server.online = false;
      }
      return a;
    };
    await w.round();
    w.l.server.online = true;
    await w.l.agent.refresh();
    await w.round();
    const rows = (events: readonly LedgerEvent[]) => events.filter(e => String(e.id).startsWith(`ig-${c.slice(0, 12)}-`)).map(e => (e.payload.value as { id: string }).id).sort();
    expect(rows(w.l.server.events)).toEqual(['koine/0.3/A05/T01', 'koine/0.3/A05/T02']);
    const cells = (id: string) => (genesisFacts(spec, w.l.server.events).get('koine')!.get(`task.row\u0000${id}`)!.value.cells as string[])[3];
    expect([cells('koine/0.3/A05/T01'), cells('koine/0.3/A05/T02')]).toEqual([expect.stringContaining('批 1 开了'), '下一个']);
    expect(w.state()?.through).toBe(c);
    expect(w.l.store.project('koine').rejections).toEqual([]);
  });

  /** A batch record of koine, merged after a project enters 影子: the reconciler takes it only once the mirror holds the commit before. */
  const BATCH_AFTER = { 'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n' };

  it('a project whose row first appears on a commit the mirror follows, the link dropping after its first fact: imported whole at the next round, the mirror and the reconciler go on as without the drop (DD-404; koine/0.3/A05/T06 batch 1 review 1 R1-1)', LIMIT, async () => {
    const run = async (drop: boolean) => {
      const w = world();
      await w.round();
      // kalyx enters 影子 at a later commit: the mirror imports it whole there
      const c = w.r.table({ koine: '影子', kalyx: '影子' });
      w.l.head.rows = { koine: '影子', kalyx: '影子' };
      // the link drops right after the first of its facts is stored (the client's 5-s timeout and 30-s backoff)
      const post = w.l.server.post.bind(w.l.server);
      let armed = drop;
      w.l.server.post = async (events: readonly Record<string, unknown>[]) => {
        const a = await post(events);
        if (armed && a.results.some(r => r.status === 201)) {
          armed = false;
          w.l.server.online = false;
        }
        return a;
      };
      await w.round();
      const cut = { through: w.state()?.through === c, kalyx: genesisFacts(spec, w.l.server.events).get('kalyx')?.size ?? 0 };
      const b = w.r.merge(BATCH_AFTER);
      w.l.server.online = true;
      await w.l.agent.refresh();
      await w.round();
      return { w, c, b, cut, ids: w.l.server.events.map(e => String(e.id)).sort() };
    };
    const control = await run(false);
    const dropped = await run(true);
    // cut short: the mirror stays before c with one fact of kalyx stored, the import's state not saved
    expect([control.cut.through, dropped.cut]).toEqual([true, { through: false, kalyx: 1 }]);
    // the next round: the ledger holds kalyx's facts of c only, so the import there is written whole, not state-lost;
    // then the batch record is reconciled and mirrored
    for (const x of [control, dropped]) {
      expect(x.w.state()).toMatchObject({ through: x.b, imported: { koine: x.w.since, kalyx: x.c } });
      expect(x.w.mirror.alarmNow()).toBeUndefined();
      expect(x.w.reconcileState()).toMatchObject({ through: x.b, alarms: {} });
      expect(new Set(x.ids).size).toBe(x.ids.length);
    }
    expect(dropped.ids).toEqual(control.ids);
    expect(genesisFacts(spec, dropped.w.l.server.events).get('kalyx')!.size).toBe(genesisFacts(spec, control.w.l.server.events).get('kalyx')!.size);
    expect(dropped.w.l.store.project('kalyx').rejections).toEqual([]);
  });

  it('a project whose row first appears on a commit the mirror follows, the ledger holding its facts imported at another commit: state-lost, nothing of it written, and the reconciler waits (koine/0.3/A05/T06 batch 1 review 1 R1-1)', LIMIT, async () => {
    const w = world();
    await w.round();
    const c = w.r.table({ koine: '影子', kalyx: '影子' });
    w.l.head.rows = { koine: '影子', kalyx: '影子' };
    // one fact of kalyx under an id of the start commit: an import of another commit, which this mirror's state does not hold
    const res = await imported(w.r, c, { projects: ['kalyx'] });
    const other = importDrafts({ spec, commit: w.since, projects: res.projects, facts: res.facts, replay: [], claims: [] }, []).slice(0, 1);
    expect(await w.l.agent.runInternal('importer', IMPORTER_ACTOR, () => other)).toMatchObject([{ status: 'stored' }]);
    w.r.merge(BATCH_AFTER);
    await w.round();
    expect(w.state()).toMatchObject({ through: w.since, imported: { koine: w.since } });
    expect(w.state()?.imported).not.toHaveProperty('kalyx');
    expect(w.mirror.alarmNow()).toMatchObject({ code: 'state-lost', reason: expect.stringContaining('the ledger holds facts of kalyx imported at another commit') });
    // nothing of the mirror's at c (`ig-`, `im-`, `ic-` and its first 12 hex digits)
    expect(w.l.server.events.filter(e => new RegExp(`^(?:ig|im|ic)-${c.slice(0, 12)}-`).test(String(e.id)))).toEqual([]);
    expect(genesisFacts(spec, w.l.server.events).get('kalyx')!.size).toBe(1);
    expect(await w.reconciler.tick()).toMatchObject({ reconciled: 0, stopped: 'mirror' });
    expect(w.reconcileState()?.through).toBe(c);
  });

  // koine/0.3/A05/T07 D1 (a) and D2 (DD-384; its design table, progress/data/koine-0.3/a05-t07-design.tsv, rows 3 and 8):
  // a whole import and the mirror give a row the page's state, whatever an old record disposed of it.
  describe('a whole import and the old records\' dispositions (DD-384; koine/0.3/A05/T07 D1 (a), D2, design rows 3, 8)', () => {
    const KYTO = 'progress/projects/kyto-0.1.md';
    const CLOSED = 'progress/projects/kalyx-0.1.md';
    // The shapes of kyto's MD-26 and of kalyx 0.2's and kosmo 0.1's twelve rows (the task row's (a)): MD-26 DEFERRED on
    // kyto's page, which the old close record's `resolves` lists (the sample has it ABSORBED); CD-90 OPEN on kalyx's
    // closed page, which an old batch record's `defers` lists (as kalyx/0.2/F08/T00's close deferred that stage's rows).
    const kyto = readFileSync(path.join(SAMPLES, KYTO), 'utf8').replace('| MD-26 | 2026-11-19 | ABSORBED |', '| MD-26 | 2026-11-19 | DEFERRED |');
    const closed = readFileSync(path.join(SAMPLES, CLOSED), 'utf8');
    const OLD = { 'progress/history/kalyx/2026-12-02-f00-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-02\ntask: kalyx/0.2/F00/T01\nbatch: 1\ncriteria_checked: [D1]\ndefers: [CD-90]\n---\n\n本批勾选：D1\n' };
    const ROWS = { kalyx: '影子', kyto: '影子' };
    const without = (text: string, id: string) => text.replace(new RegExp(`^\\| ${id} .*\\n`, 'm'), '');
    const findings = (w: ReturnType<typeof world>) => replay(spec, w.l.server.events).groups.main.findings;
    const states = (f: ReturnType<typeof findings>) => [f['MD-26']?.state, f['CD-90']?.state];
    // A finding but for the seqs of its events (the two paths write them at other places of the ledger).
    const bare = (f: ReturnType<typeof findings>[string] | undefined) => f && { ...f, seq: 0, registered: 0 };

    it('D1 (a): the old records merged before the import do not change a row from the page\'s state: the whole import gives what the mirror gives a row it writes later', LIMIT, async () => {
      // the whole import: the two rows on the pages at the import commit, the old records merged before it
      const whole = world({ rows: ROWS, before: r => r.merge({ ...OLD, [KYTO]: kyto }) });
      await whole.round();
      // the mirror: the same records, the two rows not yet on the pages at the import commit, written by the next commit
      const later = world({ rows: ROWS, before: r => r.merge({ ...OLD, [KYTO]: without(kyto, 'MD-26'), [CLOSED]: without(closed, 'CD-90') }) });
      await later.round();
      expect(states(findings(later))).toEqual([undefined, undefined]);
      later.r.merge({ [KYTO]: kyto, [CLOSED]: closed });
      await later.round();
      // the old `resolves` and `defers` were replayed (the importer reads their keys), the pages say DEFERRED and OPEN
      const keys = (w: ReturnType<typeof world>, id: string) => w.l.server.events.filter(e => e.type === 'claim.confirm' && e.subject === id && e.source === 'reconciler')
        .map(e => Object.keys((e.payload as { values: Record<string, unknown> }).values));
      for (const w of [whole, later]) expect([keys(w, 'MD-26'), keys(w, 'CD-90')]).toEqual([[['resolves']], [['defers']]]);
      expect(states(findings(later))).toEqual(['DEFERRED', 'OPEN']);
      // the whole import: the page's states too (before the fix RESOLVED and DEFERRED: the rows were written before the
      // replay, which then disposed of them), the same findings as the mirror's but for the seqs
      expect(states(findings(whole))).toEqual(['DEFERRED', 'OPEN']);
      for (const id of ['MD-26', 'CD-90']) expect(bare(findings(whole)[id])).toEqual(bare(findings(later)[id]));
      // the command's events (ledger:import, main.ts: the same drafts of a whole import, simulated) give the same
      const res = await imported(whole.r, whole.since, { projects: ['kalyx', 'kyto'] });
      const cmd = replay(spec, simulate(importDrafts({ spec, commit: whole.since, projects: res.projects, facts: res.facts, replay: res.replay, claims: res.claims, whole: true }, []))).groups.main.findings;
      expect(states(cmd)).toEqual(['DEFERRED', 'OPEN']);
    });

    it('D2: a row RESOLVED on the page that a record lists stays RESOLVED, one no record lists stays OPEN, the others as the page has them', LIMIT, async () => {
      const w = world({ rows: Object.fromEntries(PROJECTS.map(p => [p, '影子'])) });
      await w.round();
      const f = findings(w);
      const state = (ids: string[]) => ids.map(id => f[id]?.state);
      // RESOLVED where a record's resolves gives it (DD-210, UD-01, KD-03, KD-07); OPEN until the backfill record (DD-201, KD-05)
      expect(state(['DD-210', 'UD-01', 'KD-03', 'KD-07'])).toEqual(['RESOLVED', 'RESOLVED', 'RESOLVED', 'RESOLVED']);
      expect(state(['DD-201', 'KD-05'])).toEqual(['OPEN', 'OPEN']);
      // the others as the page has them: an old resolves does not make the sample's ABSORBED MD-26 RESOLVED either
      expect(state(['DD-214', 'DD-205', 'MD-26', 'CD-90', 'CD-91', 'CD-57'])).toEqual(['ABSORBED', 'DEFERRED', 'ABSORBED', 'OPEN', 'DEFERRED', 'OPEN']);
    });

    it('D2: a record merged after the import disposes of a row DEFERRED or OPEN on the page as before: resolves, defers', LIMIT, async () => {
      const w = world();
      await w.round();
      expect([findings(w)['DD-205']?.state, findings(w)['DD-200']?.state]).toEqual(['DEFERRED', 'OPEN']);
      // the page as it was: only the record says so
      w.r.merge({ 'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\nresolves: [DD-205]\ndefers: [DD-200]\n---\n\n本批勾选：D1\n' });
      await w.round();
      expect([findings(w)['DD-205']?.state, findings(w)['DD-200']?.state]).toEqual(['RESOLVED', 'DEFERRED']);
      expect(w.mirror.alarmNow()).toBeUndefined();
    });

    it('the whole import writes the same events as before, in another order: the facts, the replay, the findings\' rows, the importer\'s claims; the mirror\'s commits as before', LIMIT, async () => {
      const w = world();
      await w.round();
      const part = (d: { type: string; source?: unknown; payload: unknown }) =>
        (d.type === 'genesis' ? ((d.payload as { fact: string }).fact === 'finding.row' ? 'rows' : 'facts') : d.source === 'reconciler' ? 'replay' : 'claims');
      const runs = (xs: readonly { type: string; source?: unknown; payload: unknown }[]) => xs.map(part).filter((x, i, a) => x !== a[i - 1]);
      expect(runs(w.l.server.events)).toEqual(['facts', 'replay', 'rows', 'claims']);
      const res = await imported(w.r, w.since, { projects: ['koine'] });
      const moved = importDrafts({ spec, commit: w.since, projects: res.projects, facts: res.facts, replay: res.replay, claims: res.claims, whole: true }, []);
      expect(runs(moved)).toEqual(['facts', 'replay', 'rows', 'claims']);
      expect(moved.map(d => d.id).sort()).toEqual(draftsOf(res, w.since).map(d => d.id).sort());
      expect(w.l.server.events.map(e => String(e.id)).sort()).toEqual(moved.map(d => d.id).sort());
      // a commit the mirror follows: a changed row before the replay of the commit's record, as before
      const n = w.l.server.events.length;
      w.r.merge({
        'progress/history/koine/2026-12-07-a05-t01-batch1.md': '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\ncriteria_checked: [D1]\nresolves: [DD-205]\n---\n\n本批勾选：D1\n',
        ...w.r.edit('progress/projects/koine-0.3.md', '| （中）判据引用作键 |', '| （中）判据引用作键（改） |'),
      });
      await w.round();
      expect(runs(w.after(n).filter(e => e.mode === 'derived'))).toEqual(['rows', 'replay']);
      expect(findings(w)['DD-205']?.state).toBe('RESOLVED');
    });
  });
});

describe('the floor of ADR numbers (koine/0.3/A03/T01 inventory no 20; OD-D301 question 4)', () => {
  const STAGES: Record<string, string> = { koine: '0.3', krepi: '0.1', kalyx: '0.2', kosmo: '0.1', kyto: '0.1', krino: '0.1' };
  const tracking = (rows: Record<string, string>) => ['# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |',
    ...Object.entries(rows).map(([p, st]) => `| ${p} | ${STAGES[p]} | ${st} |`), ''].join('\n');
  const tree = (rows: Record<string, string>) => ({
    commit: 'a'.repeat(40),
    read: async (p: string) => (p === 'docs/governance/tracking.md' ? tracking(rows) : undefined),
    list: async (dir: string) => (dir === 'docs/decisions' ? ['docs/decisions/0076-a.md', 'docs/decisions/0083-b.md', 'docs/decisions/README.md'].map(path => ({ path, blob: 'b' })) : []),
  }) as unknown as GitTree;
  const five = Object.fromEntries(['koine', 'krepi', 'kalyx', 'kosmo', 'kyto'].map(p => [p, '台账']));
  it('is written once the five read 台账 (the import of the last cutover): the highest ADR of docs/decisions/', async () => {
    expect(await adrFloor(tree(five), spec, TS)).toEqual({ prefix: 'ADR', max: 83, path: 'docs/decisions/0083-b.md', line: 1 });
    expect(await adrFloor(tree({ ...five, kyto: '影子' }), spec, TS)).toBeUndefined();
    expect(await adrFloor(tree({ koine: '台账' }), spec, TS)).toBeUndefined();
  });
  it('does not wait for krino, nor does krino make up for one of the five (koine/0.3/A05/T11 D2; OD-D661)', async () => {
    const max = async (rows: Record<string, string>) => (await adrFloor(tree(rows), spec, TS))?.max;
    expect({ 影子: await max({ ...five, krino: '影子' }), 台账: await max({ ...five, krino: '台账' }), 已回退: await max({ ...five, krino: '已回退' }) }).toEqual({ 影子: 83, 台账: 83, 已回退: 83 });
    expect(await max({ ...five, kosmo: '已回退', krino: '台账' })).toBeUndefined();
  });
});
