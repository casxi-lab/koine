// The sample of the overview's board (koine/0.4/A01/T00 D1, D2): a small plan as the bundle has it, a chain of ledger
// events over it, and the live channel's topics. Between them each class of 待你决定, each kind of alert and each
// state a source can be missing in happens at least once; what each entry is there for is written beside it. Invented;
// the events have the form the server takes (tests/site/board.test.ts checks them against tests/fixtures/ledger/spec.json).

import { readFileSync } from 'node:fs';
import { replay, type LedgerEvent } from '../../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../../shared/ledger/spec.ts';
import type { Core } from '../../../shared/model.ts';
import type { GithubTopic } from '../../../src/board/github.ts';
import type { BoardLive } from '../../../src/board/steps.ts';
import { chain, type EventDraft } from '../../lib/ledger-branch.ts';

export const spec = JSON.parse(readFileSync(new URL('../ledger/spec.json', import.meta.url), 'utf8')) as LedgerSpec;

// --- the bundle ---------------------------------------------------------------------------------

/** koine's main and the `ledger` branch as the bundle read them. */
export const MAIN = '1'.repeat(40), LEDGER = '2'.repeat(40);
const src = (path: string, line = 1) => ({ repo: 'casxi-build', path, sha: MAIN, line });

interface Task { title: string; criteria?: number; deps?: string[]; work?: string; result?: string; reserved?: boolean }

/** The tasks by stage, in the queue's order. `work`, `result`: what the bundle says, which is older than the ledger. */
const PLANS: Record<string, Record<string, Task>> = {
  'krepi@0.1': {
    'F00/T00': { title: '仓库骨架', work: 'COMPLETE', result: 'PASS' },
    'F00/T01': { title: '首测的板子' }, // an owner-decision wait that no decision names
    'F00/T02': { title: '启动流程', criteria: 2 }, // named by OD-K01, and its batch waits for the owner's approval too
    'F00/T03': { title: '串口输出', work: 'IN PROGRESS' }, // stopped
    'F00/T04': { title: '页表', work: 'IN PROGRESS' }, // its merge waits for the owner
  },
  'koine@0.4': {
    'G00/T00': { title: '处置夹具的发现', reserved: true }, // a reserved row an open finding names
    'A00/T00': { title: '实时通道', work: 'COMPLETE', result: 'PASS' },
    'A00/T01': { title: '导出的门', work: 'IN PROGRESS' }, // every criterion is effective
    'A00/T02': { title: '入站的行', criteria: 3, work: 'IN PROGRESS' }, // batch 1 of 3 is merged
    'A01/T00': { title: '总览的看板', deps: ['A00/T00'] }, // its dependency is closed
    'A01/T01': { title: '推进卡', criteria: 2, work: 'IN PROGRESS' }, // the second round of review; the reconciler rejected D1
    'A01/T02': { title: '手机底栏', criteria: 2, work: 'IN PROGRESS' }, // waits for the checks of koine#1842
    'A01/T03': { title: '时间线', deps: ['A00/T02'] }, // cannot start yet
    'A01/T04': { title: '图标' }, // a small task with a single record: batch 1 is open, its start is pending until that record closes it
  },
  'kalyx@0.3': { 'V00/T00': { title: '记法', work: 'IN PROGRESS' } }, // the last task of its stage closed: the gate
  'kalyx@0.2': { 'F03/T01': { title: '化简' } }, // an earlier stage with a task still in progress
  'kosmo@0.1': { 'F00/T00': { title: '窗口', work: 'IN PROGRESS' }, 'F00/T01': { title: '触摸' } }, // a project that is not switched
};
const idOf = (version: string, short: string) => `${version.replace('@', '/')}/${short}`;

const tasks = Object.entries(PLANS).flatMap(([version, rows]) => Object.entries(rows).map(([short, t], i) => ({
  id: idOf(version, short), kind: 'task', project: version.split('@')[0], title: t.title, version, milestone: idOf(version, short.split('/')[0]), stream: short[0],
  deliverable: t.title, deps: (t.deps ?? []).map(d => idOf(version, d)), depsRaw: '', criteria: Array.from({ length: t.criteria ?? 1 }, (_, k) => `${idOf(version, short)}#D${k + 1}`),
  excludes: '', budget: { raw: 'M；≤5 个 PR' }, queue: i + 1, ...(t.reserved ? { reserved: { runnable: true } } : {}),
  work: t.work ?? 'PLANNED', result: t.result ?? 'NOT RUN', statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [],
  src: src(`plans/${version.replace('@', '-')}.md`, 10 + i),
})));
const countsOf = (ids: string[]) => {
  const n = (work: string) => tasks.filter(t => ids.includes(t.id) && t.work === work).length;
  return { total: ids.length, complete: n('COMPLETE'), inProgress: n('IN PROGRESS'), blocked: n('BLOCKED'), planned: n('PLANNED') };
};
/** Their own state is older than their tasks', as a status page's may be. */
const milestones = [...new Set(tasks.map(t => t.milestone))].map(id => {
  const own = tasks.filter(t => t.milestone === id);
  return {
    id, kind: 'milestone', project: own[0].project, title: id, version: own[0].version, stream: own[0].stream, number: id.slice(-2), outcome: id, closeCondition: '',
    tasks: own.map(t => t.id), work: 'PLANNED', result: 'NOT RUN', counts: countsOf(own.map(t => t.id)), statusHistory: [], src: src(own[0].src.path, 5),
  };
});
const versions = Object.keys(PLANS).map(id => {
  const [project, version] = id.split('@');
  return {
    id, kind: 'version', project, title: `${project} ${version}`, version, order: 0, phase: 'active', instantiated: true, scopeItems: [], stages: [],
    milestones: milestones.filter(m => m.version === id).map(m => m.id),
    checkpoints: id === 'krepi@0.1' ? ['krepi@v0.1.0-dev.1'] : [], counts: countsOf(tasks.filter(t => t.version === id).map(t => t.id)),
  };
});
const CHECKED = ['krepi/0.1/F00/T00', 'krepi/0.1/F00/T03', 'krepi/0.1/F00/T04'];
const checkpoint = { id: 'krepi@v0.1.0-dev.1', kind: 'checkpoint', project: 'krepi', title: '首个检查点', version: 'krepi@0.1', tag: 'v0.1.0-dev.1', order: 1, tasks: CHECKED, counts: countsOf(CHECKED) };

const PROJECTS = ['krepi', 'kosmo', 'kalyx', 'koine'];
const projects = PROJECTS.map(id => {
  const own = versions.filter(v => v.project === id).map(v => v.id);
  return { id, kind: 'project', project: id, title: id, displayName: id, role: '', state: 'active', versions: own, currentVersion: own[0] };
});

const recordPath = (task: string, name: string) => `progress/history/${task.split('/')[0]}/2026-12-23-${task.split('/').slice(2).join('-').toLowerCase()}-${name}.md`;
/** A merged record; those of one task follow each other in time. */
const record = (task: string, name: string, more: Record<string, unknown>) => ({
  id: recordPath(task, name), path: recordPath(task, name), kind: 'record', project: task.split('/')[0], dir: task.split('/')[0], title: name, recordKind: name.replace(/\d+$/, ''),
  task, tasks: [task], checked: [], progress: {}, closes: false, fromFrontMatter: true, addedAt: `2026-12-23T1${name === 'start' ? 0 : 1}:00:00Z`, ...more,
});
const records = [
  record('koine/0.4/A00/T02', 'start', { batchPlan: { 1: ['D1'], 2: ['D2'], 3: ['D3'] } }),
  record('koine/0.4/A00/T02', 'batch1', { batch: 1, checked: ['D1'] }),
  record('koine/0.4/A00/T01', 'start', {}),
  record('koine/0.4/A00/T01', 'batch1', { batch: 1, checked: ['D1'] }),
  record('koine/0.4/A01/T01', 'start', { batchPlan: { 1: ['D1'], 2: ['D2'] } }),
  record('koine/0.4/A01/T01', 'batch1', { batch: 1, checked: ['D1'] }),
  record('krepi/0.1/F00/T01', 'start', {}),
  record('krepi/0.1/F00/T03', 'start', {}),
  record('krepi/0.1/F00/T03', 'stop1', { batch: 1 }),
];

const decision = (id: string, project: string, question: string, named: string[]) => ({
  id, kind: 'owner-decision', project, number: id, title: question.slice(0, 8), question, concerns: '', tasks: named, state: 'open', present: true,
  addedIn: { t: '2026-12-22T08:00:00-08:00', commit: MAIN }, src: src(`progress/projects/${project}-0.1.md`, 30),
});

export const core = {
  schema: 1, generatedAt: '2026-12-24T10:00:00Z',
  repos: ['koine', 'krepi', 'kalyx'].map(name => ({
    key: name === 'koine' ? 'casxi-build' : name, owner: 'casxi-lab', name, head: MAIN, ref: 'origin/main', url: `https://github.com/casxi-lab/${name}`,
  })),
  ids: { repos: ['casxi-build', 'koine', 'krepi', 'kalyx'], findings: ['KD', 'CD', 'UD', 'DD'], decisions: ['K', 'C', 'U', 'D'], staged: PROJECTS, founded: PROJECTS },
  ledger: {
    ref: 'origin/ledger', sha: LEDGER, seq: 20, files: [{ file: 'events/2026-12-24.jsonl', first: 1, last: 20 }], // the later events are not exported yet
    switched: [{ project: 'krepi', stage: '0.1', dir: 'krepi-0.1' }, { project: 'koine', stage: '0.4', dir: 'koine-0.4' }, { project: 'kalyx', stage: '0.3', dir: 'kalyx-0.3' }],
  },
  entities: [
    ...projects, ...versions, ...milestones, checkpoint, ...tasks, ...records,
    decision('OD-K01', 'krepi', '启动时先开哪几个核？', []), // its question is here, the task it names is in the ledger alone
    decision('OD-U01', 'kosmo', '窗口的标题栏多高？', ['kosmo/0.1/F00/T00', 'kosmo/0.1/F00/T01']), // of a project not switched, about two tasks
  ],
  edges: [],
  // Alert: the export is behind main.
  diagnostics: [{ level: 'info', code: 'ledger-export-lag', message: 'the export is reconciled through 00000000, not through 11111111', src: { repo: 'casxi-build', path: 'HEAD.json', sha: LEDGER } }],
} as unknown as Core;

// --- the ledger ---------------------------------------------------------------------------------

export const SHA = 'c'.repeat(40);
const project = (subject: string) => (subject.startsWith('OD-K') ? 'krepi' : subject.startsWith('DD-') ? 'koine' : subject.split('/')[0]);
export const event = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: project(subject), subject, payload, ...(type === 'claim.confirm' || type === 'claim.reject' ? { source: 'reconciler' } : {}) });
export const confirm = (task: string, claim: string, values: Record<string, unknown> = {}, record = claim) =>
  event('claim.confirm', task, { claim, record: recordPath(task, record), values, commit: SHA });
export const started = (task: string) => confirm(task, 'start');
export const phase = (task: string, batch: number, name: string, round?: number) => event('batch.phase', task, { batch, phase: name, ...(round ? { round } : {}) });
export const open = (task: string, batch: number) => event('batch.open', task, { batch, criteria: [] });
const closed = (task: string) => [started(task), confirm(task, 'checked', { criteria_checked: ['D1'] }, 'close'), confirm(task, 'close', { result: 'PASS' })];

const K = 'krepi/0.1/F00', A = 'koine/0.4/A00', B = 'koine/0.4/A01';
export const drafts: EventDraft[] = [
  event('slots.set', 'koine', { slots: 7, decision: 'OD-D01', date: '2026-12-23', stage: '0.4' }), // so that each class of koine's has its slot
  ...closed(`${K}/T00`), ...closed(`${A}/T00`),
  started(`${K}/T01`), event('wait.set', `${K}/T01`, { reason: 'owner-decision', criteria: ['D1'], on: '板子的型号', until: '负责人回答' }),
  started(`${K}/T02`), open(`${K}/T02`, 1),
  started(`${K}/T03`), open(`${K}/T03`, 1),
  started(`${K}/T04`), open(`${K}/T04`, 1),
  started(`${A}/T01`), confirm(`${A}/T01`, 'checked', { criteria_checked: ['D1'] }, 'batch1'),
  // From here on (seq 20) nothing is exported.
  started(`${A}/T02`), confirm(`${A}/T02`, 'checked', { criteria_checked: ['D1'] }, 'batch1'),
  started(`${B}/T01`), event('claim.reject', `${B}/T01`, { claim: 'checked', record: recordPath(`${B}/T01`, 'batch1'), values: { criteria_checked: ['D1'] }, reason: '记录中 D1 未勾' }),
  open(`${B}/T01`, 2), phase(`${B}/T01`, 2, 'review', 2),
  started(`${B}/T02`), open(`${B}/T02`, 1), phase(`${B}/T02`, 1, 'implementing'), event('wait.set', `${B}/T02`, { reason: 'ci', criteria: [], on: 'koine#1842', until: 'CI 结果' }),
  event('finding.open', 'DD-01', { stage: 'koine/0.4', date: '2026-12-23', severity: '低', origin: '样例', text: '夹具少一例', suggestion: '样例', assignees: ['koine/0.4/G00/T00'] }),
  started('kalyx/0.2/F03/T01'), open('kalyx/0.2/F03/T01', 1), phase('kalyx/0.2/F03/T01', 1, 'verifying'),
  ...closed('kalyx/0.3/V00/T00'),
  event('decision.open', 'OD-K01', { question: '启动时先开哪几个核？', options: ['四个', '一个'], tasks: [`${K}/T02`], criteria: [], asked_by: 'krepi-1' }),
  phase(`${K}/T02`, 1, 'awaiting-owner'),
  event('decision.open', 'OD-K02', { question: '页的大小用多少？', options: ['4 KB', '16 KB'], tasks: [], criteria: [], asked_by: 'krepi-1' }), // newer than the bundle: its question is in the event alone
  event('task.stop', `${K}/T03`, { rule: 1, record: recordPath(`${K}/T03`, 'stop1'), until: '负责人决定' }),
  phase(`${K}/T04`, 1, 'awaiting-owner'),
  event('claim.propose', `${B}/T04`, { claim: 'start', record: recordPath(`${B}/T04`, 'single'), values: {} }), open(`${B}/T04`, 1),
];

const START = Date.parse('2026-12-24T10:00:00Z');
const MINUTE = 60_000;
export const timeAt = (seq: number) => new Date(START + seq * MINUTE).toISOString().replace('.000', '');
/** The drafts as stored events, one a minute. */
export const stored = (all: readonly EventDraft[]): LedgerEvent[] => chain(all.map((d, i) => ({ ...d, at: timeAt(i + 1) })));

// --- the topics ---------------------------------------------------------------------------------

const none = { total: 0, running: 0, failed: [], failures: 0, cancelled: 0 };
const passed = { ...none, total: 9 };
export const github: GithubTopic = {
  state: 'ok',
  repos: [{ repo: 'casxi-lab/koine', checks: true }, { repo: 'casxi-lab/krepi', checks: false }], // krepi's checks cannot be read
  pulls: [
    { repo: 'casxi-lab/koine', number: 1842, state: 'open', branch: 'fix/bar', checks: { ...none, total: 9, failed: ['build', 'vitest'], failures: 2 } }, // by a wait's `on`; failed
    { repo: 'casxi-lab/koine', number: 1843, state: 'open', branch: 'koine/0.4-a01-t01-b2', checks: { ...none, total: 9, running: 2 } }, // by its branch
    { repo: 'casxi-lab/koine', number: 1844, state: 'open', branch: 'docs/krepi-0.1-f00-t04-batch1', checks: passed }, // by its branch, a task of another project
    { repo: 'casxi-lab/koine', number: 1845, state: 'open', branch: 'docs/kalyx-0.3-gate', checks: none }, // no task: kalyx's by its branch
    { repo: 'casxi-lab/koine', number: 1846, state: 'draft', branch: 'fix/readme', checks: { ...none, total: 1, failed: ['build'], failures: 1 } }, // no task and no project: koine's; a draft's failure is no alert
    { repo: 'casxi-lab/koine', number: 1847, state: 'open', branch: 'docs/krepi-0.1-f09-t09', checks: passed }, // a task the ledger does not hold: krepi's
    { repo: 'casxi-lab/krepi', number: 12, state: 'open', branch: 'work', checks: none }, // a component's: its project's
    { repo: 'casxi-lab/koine', number: 1848, state: 'open', branch: 'docs/kosmo-0.1-f00-t00-batch1', checks: passed }, // of a project that is not switched
  ],
  mains: [{ repo: 'casxi-lab/koine', head: MAIN, checks: { ...none, total: 9, failed: ['image'], failures: 1 } }],
};
export const mac = {
  offline: { state: 'offline', last: '2026-12-24T11:48:30Z' }, // 12 minutes before NOW
  online: { state: 'online' },
  unknown: { state: 'unknown', since: '2026-12-24T11:58:00Z' }, // the server has run for 3 minutes
};
/** The time the sample is read at, and the failed runs of the pusher as failingUpdates gives them. */
export const NOW = Date.parse('2026-12-24T12:01:00Z');
export const updates = { failures: 4, since: '2026-12-24T11:00:00Z', error: 'npm run sync ended with 1' };

/** What a page holds after the sample's events and then `more`. */
export function live(o: Partial<BoardLive> = {}, more: readonly EventDraft[] = []): BoardLive {
  const events = stored([...drafts, ...more]);
  return { phase: 'live', heard: null, projection: replay(spec, events), spec, recent: { after: 0, events }, topics: { github, mac: mac.offline }, ...o };
}
