// The repository the tests of reading the export use (koine/0.3/A05/T02 D3): the importer's samples
// (tests/fixtures/import/, 护栏 8) with koine's metadata.md (a pinned copy, DD-234), a tracking.md whose effectivity table
// (T55) each test chooses, a small koine 0.3 stage plan for the sample's tasks, and the export of the
// imported samples on a `ledger` branch: the events the importer derives (ledger/import/, batch 1) as
// the export writes them, and the snapshot files snapshotFiles writes with the renderer of batch 1
// (status.md), so the rendered page is the one the agent would write.

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Extras, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { importAt } from '../../ledger/import/importer.ts';
import { simulate } from '../../ledger/import/main.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { exportRenderer } from '../../ledger/import/render.ts';
import { GitTree } from '../../ledger/import/tree.ts';
import { importDrafts } from '../../ledger/import/write.ts';
import type { ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { CliGit } from '../../ledger/reconcile/git.ts';
import { AddOrder, PlanCache, readPlan } from '../../ledger/plan.ts';
import { findingRows } from '../../shared/ledger/findings.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { branchFiles, chain, commitBranch, type EventDraft } from '../lib/ledger-branch.ts';
import { git, GIT_ENV } from '../lib/temp-repo.ts';
import { samplePlan, spec } from './agent-fixture.ts';

/**
 * koine's docs/governance/metadata.md pinned at koine@a5d29ea6 (tests/fixtures/ledger/metadata.md, the import tests'
 * copy; 0.3's DD-234): the sample repositories hold it, and the numbers the live page gains would move their floors,
 * definitions and diagnostics. Its krino row has the finding prefix and the decision letter only, as tests/lib/spec-setup.ts
 * says of its page.
 */
export const METADATA = readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8');
export const TS = tableSpecOf(METADATA, '0'.repeat(40));
const SAMPLES = fileURLToPath(new URL('../fixtures/import/', import.meta.url));
export const STAGES: Record<string, string> = { kalyx: '0.2', koine: '0.3', kosmo: '0.1', krepi: '0.1', kyto: '0.1' };

/** tracking.md with the effectivity table (T55): project → [stage, state]. */
export const tracking = (rows: Record<string, readonly [string, string]>) =>
  ['# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', ...Object.entries(rows).map(([p, [stage, state]]) => `| ${p} | ${stage} | ${state} |`), ''].join('\n');

/**
 * The sample's koine 0.3 tasks as a stage plan (T01, T02, T04), with `extra` task rows of A05 (a plan change) and the
 * reserved task `reserved` when given (the SR rule, and the queue with the 预留 column in place of 线).
 */
export function koinePlan(extra = '', reserved?: string): string {
  const task = (id: string, what: string) => `| ${id} | ${what} | — | D1：甲。<br>D2：乙。 | — | M；≤3 个 PR |`;
  const header = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';
  return [
    '# koine 0.3 阶段里程碑', '', '读导出的样例计划（koine/0.3/A05/T02 D3）。', '',
    '## 里程碑', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |',
    '| koine/0.3/G00 | 决策 | 本节 2 个任务全部 COMPLETE |', '| koine/0.3/A05 | 台账 | 本节任务全部 COMPLETE |', '| koine/0.3/C00 | 迁移 | `koine/0.3/C00/T05` COMPLETE |', '',
    '## 治理规则任务', '', '### koine/0.3/G00 决策', '', header, task('koine/0.3/G00/T03', '发现 ADR'), task('koine/0.3/G00/T04', '单份记录 ADR'), '',
    '## 工具任务', '', '### koine/0.3/A05 台账', '', header, task('koine/0.3/A05/T00', '服务端'), task('koine/0.3/A05/T01', '对账器'), task('koine/0.3/A05/T02', '导入'), ...(extra ? [extra] : []), '',
    '## 语料整治任务', '', '### koine/0.3/C00 迁移', '', header, task('koine/0.3/C00/T05', '回答的转换'), '',
    ...(reserved ? [`**SR：预留任务的规则**（适用 \`${reserved}\`）`, ''] : []),
    '## 推进队列', '', `| 位次 | Task ID | ${reserved ? '预留' : '线'} | 目标 |`, '| --- | --- | --- | --- |',
    ...['G00/T03', 'G00/T04', 'A05/T00', 'A05/T01', 'A05/T02', 'C00/T05', ...(extra ? ['A05/T03'] : [])].map((t, i) => `| ${i + 1} | \`koine/0.3/${t}\` | ${!reserved ? 'A' : reserved === `koine/0.3/${t}` ? '是' : '—'} | 样例 |`), '',
    '## 取消的任务', '', '无。', '',
  ].join('\n');
}

/**
 * The case of koine/0.3/A05/T06 D1 (e) (0.3's DD-408, design row 9), after koine's cutover: the close record of the started
 * G00/T04 merges (CLOSE, CLOSE_TEXT; the reconciler's events closeEvents), then a plan change adds G00/T05 to the same
 * milestone (planWithG00T05).
 */
export const CLOSE = 'progress/history/koine/2026-12-08-g00-t04-close.md';
export const CLOSE_TEXT = '---\nkind: close\ndate: 2026-12-08\ntask: koine/0.3/G00/T04\ncriteria_checked: [D1, D2]\ncloses: true\nresult: PASS\n---\n\n本批勾选：D1、D2\n\n# 关闭记录：koine/0.3/G00/T04\n';
/** What the reconciler writes when CLOSE merges at `commit` (ledger mode): the checked and close claims confirmed, the record merged. */
export const closeEvents = (commit: string): EventDraft[] => [
  { type: 'claim.confirm', project: 'koine', subject: 'koine/0.3/G00/T04', source: 'reconciler', payload: { claim: 'checked', record: CLOSE, values: { criteria_checked: ['D1', 'D2'] }, commit } },
  { type: 'claim.confirm', project: 'koine', subject: 'koine/0.3/G00/T04', source: 'reconciler', payload: { claim: 'close', record: CLOSE, values: { result: 'PASS' }, commit } },
  { type: 'record.merged', project: 'koine', subject: CLOSE, source: 'reconciler', payload: { commit } },
];
/** koinePlan with G00/T05 after G00/T04 (a plan change after the cutover), queued last. */
export function planWithG00T05(): string {
  const plan = koinePlan();
  const t04 = plan.split('\n').find(l => l.startsWith('| koine/0.3/G00/T04 |'))!;
  const last = plan.split('\n').filter(l => /^\| \d+ \| `koine\/0\.3\//.test(l)).at(-1)!;
  return plan.replace(t04, `${t04}\n${t04.replace('G00/T04 | 单份记录 ADR', 'G00/T05 | 新增的任务')}`)
    .replace(last, `${last}\n| ${Number(/^\| (\d+) /.exec(last)![1]) + 1} | \`koine/0.3/G00/T05\` | A | 样例 |`);
}

/**
 * The export's plan view of koine 0.3 at `commit` (koine/0.3/A05/T06 D1 (e), design row 9): planTasks, the plan's tasks
 * not cancelled (as ledger/agent/export-view.ts takes them), and an active-slot function that gives every task a slot
 * (as export.test.ts's view gives one), so the export writes tasks.tsv; no other project's or stage's.
 */
export async function planView(work: string, commit: string): Promise<Pick<ExportView, 'planTasks' | 'inActiveSlot'>> {
  const stage = (await readPlan(new GitTree(work, commit), new PlanCache(), new Map(), undefined, new AddOrder(work))).stages.find(x => x.project === 'koine' && x.stage === '0.3')!;
  const ids = stage.tasks.filter(t => !t.cancelled).map(t => t.id);
  return { planTasks: (p, s) => (p === 'koine' && s === '0.3' ? ids : p === 'koine' ? [] : undefined), inActiveSlot: () => true };
}

/** A switched stage's status page: the pointer page (metadata.md#指向页), the seven sections each a sentence. */
export function pointerPage(project: string, stage: string): string {
  const one = '本节的内容在 atlas 台账（[渲染页](https://example.invalid/ledger)）。';
  return [`# ${project} ${stage} 阶段：当前状态（指向页）`, '', '本页是指向页：工作态在 atlas 台账。', '',
    ...['里程碑', '任务', '活动位数', '下一步', '待负责人决定'].flatMap(h => [`## ${h}`, '', one, '']), '### 已决定', '', one, '', '## 发现登记', '', one, '', '### 已处置', '', one, ''].join('\n');
}

// ---- koine after its cutover: the next stage, or back in git (koine/0.3/A04/T07)

/** A task of the sample that is COMPLETE, queued third in its stage, and one that is IN PROGRESS. */
export const DONE = 'koine/0.3/A05/T00';
export const UNDONE = 'koine/0.3/A05/T01';

/** An event of koine as a session writes it while the project is in 台账. */
export const koineEvent = (type: string, subject: string, payload: Record<string, unknown>, o: Partial<EventDraft> = {}): EventDraft => ({ type, project: 'koine', subject, payload, mode: 'ledger', ...o });
/** A `finding.open` of koine 0.3 in 台账. */
export const openFinding = (id: string, severity: '高' | '中' | '低', text: string, o: Partial<EventDraft> = {}): EventDraft =>
  koineEvent('finding.open', id, { stage: 'koine/0.3', date: '2026-12-08', severity, origin: '`koine/0.3/A05/T01` 批 2', text, suggestion: '样例', assignees: [] }, o);

/** koine's `cutover` at `commit`, then what the ledger took of 0.3: a low and a medium finding, and a decision asked and answered. */
export const sinceCutover = (commit: string): EventDraft[] => [
  koineEvent('cutover', 'koine', { stage: '0.3', commit, deadline: '2027-01-06' }),
  koineEvent('id.lease', 'DD', { from: 232, to: 240 }),
  openFinding('DD-232', '低', '切换期间登记的低级发现'), openFinding('DD-233', '中', '切换期间登记的中级发现，见 PR #7'),
  koineEvent('id.lease', 'OD-D', { from: 291, to: 293 }),
  koineEvent('decision.open', 'OD-D291', { question: '甲还是乙', options: ['甲', '乙'], tasks: [UNDONE], criteria: [], asked_by: 'koine' }),
  koineEvent('decision.answer', 'OD-D291', { answer: '甲', answered_by: 'owner', file: 'owner-answers.json', sha256: 'a'.repeat(64) }, { at: '2026-12-08T20:00:00Z' }),
];

/** koinePlan's plan at `stage`, the 验收依赖 cells of `deps` (task → what it depends on) filled in. */
export const stagePlan = (stage: string, deps: Readonly<Record<string, string>> = {}): string => Object.entries(deps).reduce(
  (plan, [task, dep]) => plan.replace(new RegExp(`^\\| ${task} \\| ([^|]*) \\| — \\|`, 'm'), `| ${task} | $1 | \`${dep}\` |`),
  koinePlan().replaceAll('koine/0.3/', `koine/${stage}/`).replace('# koine 0.3', `# koine ${stage}`),
);

/** The instantiation pull request of koine `to` after `from` in 台账: the table's 阶段, the plan, the pointer page and the overview's links. */
export const instantiateKoine = (r: ReadRepo, from: string, to: string, plan: string): string => r.merge({
  'docs/governance/tracking.md': tracking({ koine: [to, '台账'] }), [`plans/koine-${to}.md`]: plan, [`progress/projects/koine-${to}.md`]: pointerPage('koine', to),
  'progress/README.md': r.read('progress/README.md').replace(`[koine ${from} 状态](projects/koine-${from}.md)；[${from} 阶段计划](../plans/koine-${from}.md)`, `[koine ${to} 状态](projects/koine-${to}.md)；[${to} 阶段计划](../plans/koine-${to}.md)`),
});

/**
 * The export as the agent writes it with koine at `stage` on the plan of `rev`: the samples imported at `at`, then
 * `drafts`; T56, T61 and the rendered page of that stage, the directories of koine's other stages left as they are on
 * the branch (导出、对账与重建, 旧阶段的快照).
 */
export async function exportKoine(r: ReadRepo, at: string, rev: string, stage: string, drafts: readonly EventDraft[]): Promise<void> {
  const files = (): Record<string, string> => Object.fromEntries(r.git('for-each-ref', '--format=%(refname)', 'refs/heads/ledger') === '' ? []
    : r.git('ls-tree', '-r', '--name-only', 'ledger').split('\n').filter(Boolean).map(f => [f, r.git('show', `ledger:${f}`)]));
  const old = files();
  const plan = await readPlan(new GitTree(r.work, rev), new PlanCache(), new Map(), undefined, new AddOrder(r.work));
  const tasks = (p: string, s: string) => plan.stages.find(x => x.project === p && x.stage === s)?.tasks.filter(t => !t.cancelled).map(t => t.id);
  await r.exportAt(at, drafts, { view: {
    stages: new Map(Object.entries({ ...STAGES, koine: stage })), planTasks: (p, s) => tasks(p, s) ?? (p === 'koine' ? [] : undefined), inActiveSlot: () => true,
    findings: (p, i) => (p === 'koine' ? findingRows(spec, i.group, p) : undefined),
  } });
  const kept = Object.entries(old).filter(([f]) => f.startsWith('snapshot/koine-') && !f.startsWith(`snapshot/koine-${stage}/`));
  if (kept.length > 0) commitBranch(r.work, { ...Object.fromEntries(kept), ...files() }, r.git('show', '-s', '--format=%cI', 'ledger').trim());
}

/** The criteria of the samples' tasks (the plan view koine/0.3/A03/T01 wires). */
const plan: ReconcilePlan = { ...samplePlan(), criteria: () => ['D1', 'D2'], cancelled: () => false };

/** The sample repository: the samples, metadata.md, tracking.md and the koine plan, on `main`; `ledger` empty. */
export class ReadRepo {
  readonly dir: string;
  readonly work: string;
  private n = 0;
  private t = 0;

  constructor(rows: Record<string, readonly [string, string]> = { koine: ['0.3', '影子'] }, files: Record<string, string> = {}) {
    this.dir = mkdtempSync(path.join(tmpdir(), 'rx-'));
    this.work = path.join(this.dir, 'work');
    mkdirSync(this.work);
    cpSync(SAMPLES, this.work, { recursive: true });
    this.write({ 'docs/governance/metadata.md': METADATA, 'docs/governance/tracking.md': tracking(rows), 'plans/koine-0.3.md': koinePlan(), ...files });
    this.git('init', '-q', '-b', 'main');
    this.git('add', '-A');
    this.commit('root');
  }

  remove(): void {
    rmSync(this.dir, { recursive: true, force: true });
  }

  git(...args: string[]): string {
    return git(this.work, ...args);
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

  /** The time of the next commit: one minute after the last, on main and on the branch alike. */
  private tick(): string {
    return new Date(Date.parse('2026-12-07T08:00:00Z') + 60_000 * this.t++).toISOString().replace('.000', '');
  }

  private commit(message: string): string {
    const date = this.tick();
    this.git('add', '-A');
    execGit(this.work, ['commit', '-q', '--no-verify', '-m', message], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
    return this.git('rev-parse', 'HEAD').trim();
  }

  /** A pull request merged with `--no-ff`; returns the merge commit. */
  merge(files: Record<string, string>): string {
    const branch = `pr-${++this.n}`;
    this.git('checkout', '-q', '-b', branch, 'main');
    this.write(files);
    this.commit(`change ${this.n}`);
    this.git('checkout', '-q', 'main');
    const date = this.tick();
    execGit(this.work, ['merge', '-q', '--no-ff', '-m', `Merge pull request #${this.n} from casxi-lab/${branch}`, branch], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
    return this.git('rev-parse', 'HEAD').trim();
  }

  /**
   * The export of the samples as imported at `commit`, with `drafts` after the imported events (claims, a cutover),
   * committed on `ledger` at the next tick; returns the branch commit and the events.
   */
  async exportAt(commit: string, drafts: readonly EventDraft[] = [], o: { reconciledThrough?: string; exportedAt?: string; view?: Partial<ExportView> } = {}): Promise<{ commit: string; events: LedgerEvent[] }> {
    const res = await importAt({ spec, tree: new GitTree(this.work, commit), git: new CliGit(this.work), planAt: () => plan, effectiveDay: () => undefined });
    const imported = simulate(importDrafts({ spec, commit, projects: res.projects, facts: res.facts, replay: res.replay, claims: res.claims }, []));
    const events = chain([...imported.map(e => ({ type: e.type, project: e.project, subject: e.subject, payload: e.payload, mode: e.mode, source: e.source as string, at: '2026-12-07T08:00:00Z' })), ...drafts]);
    const view: ExportView = {
      columns: t => TS.names(t), stages: new Map(Object.entries(STAGES)), planTasks: () => undefined, inActiveSlot: () => undefined,
      render: exportRenderer(() => ({ spec, names: t => TS.names(t) })), ...o.view,
    };
    const snap = snapshotFiles(spec, replay(spec, events), Extras.from(spec, events), view, events);
    const files = Object.fromEntries(snap.files);
    const ledger = commitBranch(this.work, branchFiles(events, files, { ...(o.reconciledThrough ? { reconciledThrough: o.reconciledThrough } : {}), ...(o.exportedAt ? { exportedAt: o.exportedAt } : {}) }), this.tick());
    return { commit: ledger, events };
  }

  /** The cutover PR of `project` (metadata.md#切换、回退与演练): tracking.md 台账, the overview's row 见台账, the pointer page. */
  cutover(project: string, rows: Record<string, readonly [string, string]> = { [project]: [STAGES[project], '台账'] }): string {
    const readme = this.read('progress/README.md').replace(new RegExp(`(\\| casξ · ${project} \\| )IN PROGRESS( \\|)`), '$1见台账$2');
    return this.merge({ 'docs/governance/tracking.md': tracking(rows), 'progress/README.md': readme, [`progress/projects/${project}-${STAGES[project]}.md`]: pointerPage(project, STAGES[project]) });
  }
}

function execGit(cwd: string, args: string[], env: Record<string, string>): void {
  execFileSync('git', args, { cwd, env: { ...GIT_ENV, ...env }, encoding: 'utf8' });
}
