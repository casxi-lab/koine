// The importer (koine/0.3/A05/T02 D1; ADR-0076 decision 11, ADR-0082 decisions 15–19; koine's
// docs/governance/metadata.md, 宣称与证据键 (切换之前的记录), 发现 (导入) and 编号与租约 (下限)). For each
// project, at one pinned commit of koine (tree.ts), it gives:
//
// - genesis facts (shared/ledger/genesis.ts), each with the line it was read from: the status rows
//   (T08, T09; krepi's milestone pages too), the two decision tables (T12, T13), the two findings
//   tables (T14; of the closed koine stages only the open table's rows, `stage` the old stage), the
//   active slots (T54, OD-D285 question 2), koine's two wait tags in 下一步 (OD-D285 question 3), the
//   stop and pause records of BLOCKED tasks, and each prefix's highest number mentioned on the
//   project's pages, records, ADRs and data files (编号与租约, 下限);
// - the replay of the stage's merged records by koine/0.3/A05/T01's `decideMerge` (its inventory
//   no 14), every event `derived`, its id the commit's (`im-`): starts, checks, counts and the
//   closes whose criteria are all effective; it is not read from the page (inventory no 11);
// - the importer's effective claims, which no evidence key carries before the cutover: the
//   verification result of a task COMPLETE on the page whose close the replay did not confirm
//   (`close`, guarded against its genesis row, OD-D285 question 4), and ABSORBED and DEFERRED read
//   from the page where no record's `absorbs` or `defers` carries them (`finding`);
// - the closes merged before the commit whose criteria are not all effective (DD-224), for the
//   reconciler's first start, and where each decision is recorded (T57's `recorded_in`);
// - the candidate table: every value it could not read from a column, with the line, where the
//   value came from and why someone has to look (ADR-0082 decision 18; ADR-0076 decision 11:
//   values not decided stay `—` and go to the project); a value the project confirmed (`confirmed`)
//   replaces it (to_id, from_id, to_project).
//
// Nothing is read from prose or a note cell (共用判据 AT): the typed columns by the table spec,
// records by their YAML heads, the 下一步 tags and the findings intro by the extractor's readings.

import { createHash } from 'node:crypto';
import type { TableSpec } from '../../extractor/lib/spec.ts';
import { PASS_OVER_PROJECTS, SEVERITY_FROM, WAIT_TAGS } from '../../extractor/sources/stage-pages.ts';
import { assigneesOf, parseProgressReadme } from '../../extractor/sources/status.ts';
import { factKey } from '../../shared/ledger/genesis.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { applyEvent, emptyProjection, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { decideMerge, emptyCarry, type Carry, type CommitTable, type Held, type ReconcileDraft, type ReconcilePlan } from '../reconcile/decide.ts';
import type { ReconcileGit } from '../reconcile/git.ts';
import { readMerge } from '../reconcile/reconcile.ts';
import { readHead, type Head } from '../reconcile/records.ts';
import { toRoot } from './links.ts';
import { readPage, tableSpecOf, withSpec, type PageRead, type Row } from './read.ts';
import type { GitTree } from './tree.ts';

export const IMPORTER_ACTOR = { session: 'project', label: 'ledger-importer' } as const;

/** A fact to write as a genesis event of `project`. */
export interface GenesisDraft { project: string; fact: string; value: Record<string, unknown>; source: string }
/** An effective claim of the importer (`claim.confirm`, `source: importer`, `derived`). */
export interface ImporterClaim { project: string; subject: string; claim: 'close' | 'finding'; record: string; values: Record<string, unknown>; commit: string; source: string }
/** One row of the candidate table (候选表). */
export interface Candidate { project: string; subject: string; field: string; value: string; source: string; value_source: string; reason: string }
/** A value the project confirmed for a candidate. */
export interface Confirmed { subject: string; field: string; value: string }

export interface ImportedProject { project: string; stage: string; page: string; pages: string[]; closed: string[] }

export interface ImportOptions {
  /** The ledger spec the events are written in. */
  spec: LedgerSpec;
  tree: GitTree;
  /** The same clone, for the replay of the records (koine/0.3/A05/T01's reading). */
  git: ReconcileGit;
  /** The projects to import; default: every project the overview links a stage status page for. */
  projects?: readonly string[];
  /** The plan at a commit (koine/0.3/A03/T01 wires the real one); undefined answers hold the replay. */
  planAt(commit: string, state: Projection): ReconcilePlan;
  effectiveDay(): string | undefined;
  confirmed?: readonly Confirmed[];
  /** Replay the records (default true); the mirror re-reads only the pages at a later commit. */
  replay?: boolean;
}

export interface ImportResult {
  commit: string;
  projects: ImportedProject[];
  facts: GenesisDraft[];
  /** The replay's events, `derived`, in order (ids `im-<commit>-…`). */
  replay: (ReconcileDraft & { source: 'reconciler' })[];
  claims: ImporterClaim[];
  candidates: Candidate[];
  /** The closes merged before the commit whose criteria are not all effective (DD-224). */
  held: Held[];
  /** The replay's carry after the commit (the mirror goes on from it). */
  carry: Carry;
  /** The replay stopped: a commit the plan view does not know. Nothing of the import is written then. */
  hold?: { code: string; reason: string };
  /** What was read, with SHA-256 (inventory no 21). */
  inputs: { path: string; sha256: string }[];
}

const OVERVIEW = 'progress/README.md';
const METADATA = 'docs/governance/metadata.md';
const DASH = '—';
const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const at = (commit: string, path: string, line: number) => `koine@${commit.slice(0, 8)}:${path}:${line}`;
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const byPath = (a: { path: string }, b: { path: string }) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** The heads of a project's records at the tree, in path order. */
export async function recordHeads(tree: GitTree, project: string): Promise<{ path: string; head: Head }[]> {
  const files = (await tree.list(`progress/history/${project}`)).filter(e => e.path.endsWith('.md'));
  const texts = await tree.readMany(files.map(f => f.path));
  const out: { path: string; head: Head }[] = [];
  for (const f of files) {
    const head = readHead(texts.get(f.path));
    if (head) out.push({ path: f.path, head });
  }
  return out.sort(byPath);
}

/** The stage pages of the projects the overview names (krepi's milestone pages; koine's closed stages for their OPEN findings). */
export async function stagePages(tree: GitTree, ts: TableSpec, only?: readonly string[]): Promise<ImportedProject[]> {
  const overview = await tree.read(OVERVIEW);
  if (overview === undefined) throw new Error(`${OVERVIEW} is not at ${tree.commit.slice(0, 8)}`);
  const read = withSpec(ts, () => parseProgressReadme(overview, { repo: 'casxi-build', path: OVERVIEW, sha: tree.commit }));
  const files = (await tree.list('progress/projects')).map(e => e.path);
  const out: ImportedProject[] = [];
  for (const p of read.projects) {
    if (!p.statusPage || (only && !only.includes(p.project))) continue;
    const m = /^progress\/projects\/([a-z]+)-([0-9]+\.[0-9]+)\.md$/.exec(p.statusPage);
    if (!m || m[1] !== p.project) continue;
    const stem = p.statusPage.slice(0, -'.md'.length);
    const pages = files.filter(f => f.startsWith(`${stem}-`) && /^[a-z][0-9]{2}\.md$/.test(f.slice(stem.length + 1))).sort();
    // Already closed koine stages: their open findings are imported (ADR-0082 decisions 15, 16).
    const closed = PASS_OVER_PROJECTS.has(p.project)
      ? files.filter(f => new RegExp(`^progress/projects/${p.project}-[0-9]+\\.[0-9]+\\.md$`).test(f) && f !== p.statusPage).sort()
      : [];
    out.push({ project: p.project, stage: m[2], page: p.statusPage, pages, closed });
  }
  if (only) for (const p of only) if (!out.some(x => x.project === p)) throw new Error(`the overview links no stage status page for ${p}`);
  return out.sort((a, b) => (a.project < b.project ? -1 : 1));
}

/** Each prefix's highest number mentioned under progress/, plans/ and docs/ (编号与租约, 下限), with its first line. */
export async function floors(tree: GitTree, spec: LedgerSpec, project: string): Promise<{ prefix: string; max: number; path: string; line: number }[]> {
  const prefixes = Object.keys(spec.prefixes).filter(p => spec.prefixes[p] === project).sort();
  if (prefixes.length === 0) return [];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
  const lines = await tree.grep(`(${prefixes.map(p => (p.startsWith('OD-') ? `${esc(p)}[0-9]` : `${esc(p)}-[0-9]`)).join('|')})`, ['progress', 'plans', 'docs']);
  const best = new Map<string, { max: number; path: string; line: number }>();
  for (const prefix of prefixes) {
    const re = new RegExp(`(?<![A-Za-z0-9-])${esc(prefix)}${prefix.startsWith('OD-') ? '' : '-'}([0-9]+)(?![0-9])`, 'g');
    for (const l of lines) {
      for (const m of l.text.matchAll(re)) {
        const n = Number(m[1]);
        const b = best.get(prefix);
        if (!b || n > b.max || (n === b.max && (l.path < b.path || (l.path === b.path && l.line < b.line)))) best.set(prefix, { max: n, path: l.path, line: l.line });
      }
    }
  }
  return [...best].map(([prefix, b]) => ({ prefix, ...b }));
}

/** The import's table for the replay: the imported projects in shadow, at their stages (ranged: decide.ts inRange). */
export function importTable(projects: readonly ImportedProject[]): CommitTable {
  const stage = new Map(projects.map(p => [p.project, p.stage]));
  return { effectivity: p => (stage.has(p) ? '影子' : undefined), stage: p => stage.get(p) };
}

/** A replay draft's id: the reconciler's form with the import's prefix (`im-`), so the reconciler's own events stay `rc-`. */
const importId = (d: ReconcileDraft): string => d.id.replace(/^rc-/, 'im-');

/**
 * The replay of the records of `commits` on `state` (koine/0.3/A05/T01's decideMerge, `derived`), from
 * `carry`; the events are applied to `state` as they come. Stops at the first commit it cannot decide.
 */
export async function replayCommits(
  o: { spec: LedgerSpec; git: ReconcileGit; table: (commit: string) => Promise<CommitTable> | CommitTable; planAt: ImportOptions['planAt']; effectiveDay(): string | undefined },
  commits: readonly string[], state: Projection, carry: Carry, seq: { n: number },
): Promise<{ drafts: (ReconcileDraft & { source: 'reconciler' })[]; carry: Carry; hold?: { code: string; reason: string }; through?: string }> {
  const drafts: (ReconcileDraft & { source: 'reconciler' })[] = [];
  let c = carry;
  let through: string | undefined;
  for (const commit of commits) {
    const input = await readMerge(o.spec, o.git, commit, o.effectiveDay());
    const table = await o.table(commit);
    const d = decideMerge({ spec: o.spec, pending: new Map(), state, table, plan: o.planAt(commit, state), findings: { assignees: () => undefined }, derived: true }, input, c);
    if (d.kind === 'hold') return { drafts, carry: c, hold: { code: d.code, reason: d.reason }, through };
    for (const x of d.drafts) {
      const ev = { ...x, id: importId(x), source: 'reconciler' as const };
      drafts.push(ev);
      applyEvent(o.spec, state, { ...ev, seq: ++seq.n } as unknown as LedgerEvent);
    }
    c = d.carry;
    through = commit;
  }
  return { drafts, carry: c, through };
}

interface Ctx {
  spec: LedgerSpec;
  commit: string;
  facts: GenesisDraft[];
  claims: ImporterClaim[];
  candidates: Candidate[];
  confirmed: Map<string, string>;
}

const candidate = (x: Ctx, project: string, subject: string, field: string, value: string, source: string, valueSource: string, reason: string) =>
  x.candidates.push({ project, subject, field, value, source, value_source: valueSource, reason });

/** A fact, unless its genesis would exceed the event limit (then a candidate). */
function fact(x: Ctx, project: string, name: string, value: Record<string, unknown>, source: string): void {
  const size = Buffer.byteLength(jcs({ fact: name, value, source }), 'utf8');
  if (size > x.spec.limits.eventBytes - 2048) {
    candidate(x, project, String(value.id ?? value.task ?? project), name, DASH, source, '-', `the fact is ${size} bytes, too large for one event; not imported`);
    return;
  }
  x.facts.push({ project, fact: name, value, source });
}

/** The verification results a close may carry (the spec's, NOT RUN excepted: the claims' `result`). */
function closingResults(spec: LedgerSpec): string[] {
  const payload = spec.kinds['claim.confirm']?.payload as { fields?: Record<string, [{ fields?: Record<string, [{ of?: string[] }, boolean]> }, boolean]> } | undefined;
  return payload?.fields?.values?.[0]?.fields?.result?.[0]?.of ?? [];
}

/** The latest record of `heads` (path order) that `pick` accepts. */
const latest = (heads: readonly { path: string; head: Head }[], pick: (h: Head) => boolean) => [...heads].reverse().find(h => pick(h.head))?.path;

const SEVERITY: Record<string, string> = { '（高）': '高', '（中）': '中', '（低）': '低' };

/** What the replay confirmed of a finding: the keys of its `finding` confirmations (resolves, absorbs, defers). */
function confirmedKeys(drafts: readonly { type: string; subject: string; payload: Record<string, unknown> }[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const d of drafts) {
    if (d.type !== 'claim.confirm' || d.payload.claim !== 'finding' || !isObj(d.payload.values)) continue;
    const s = out.get(d.subject) ?? new Set<string>();
    for (const k of Object.keys(d.payload.values)) s.add(k);
    out.set(d.subject, s);
  }
  return out;
}

/** Facts, importer claims and candidates of one project's pages (after the replay). */
function projectFacts(x: Ctx, p: ImportedProject, reads: Map<string, PageRead>, heads: { path: string; head: Head }[], state: Projection, replayed: Map<string, Set<string>>): void {
  const { spec, commit } = x;
  const work = spec.work;
  const workStates = [work.planned, work.active, work.blocked, work.complete];
  const g = state.groups.main;
  // `after`: the key of the row before, in the same table of the same page (genesis.ts).
  const after = new Map<string, string | null>();
  const chain = (r: Row) => {
    const k = `${r.page}\u0000${r.kind}`;
    const prev = after.has(k) ? after.get(k)! : null;
    after.set(k, r.id);
    return prev;
  };
  const cellsOf = (r: Row) => r.cells.map(c => toRoot(c, r.page));
  const pages = [p.page, ...p.pages];

  for (const path of [...pages, ...p.closed]) {
    const read = reads.get(path);
    if (!read) continue;
    const closedStage = p.closed.includes(path);
    const stageOfPage = closedStage ? /-([0-9]+\.[0-9]+)\.md$/.exec(path)![1] : p.stage;
    for (const m of read.misfits) candidate(x, p.project, '-', m.kind, DASH, at(commit, path, m.line), '-', 'the row is not as wide as its table header; not imported');
    for (const r of read.rows) {
      const src = at(commit, r.page, r.line);
      if (closedStage && r.kind !== 'open-findings') continue;
      switch (r.kind) {
        case 'milestones':
        case 'tasks': {
          const w = (r.plain[1] ?? '').trim();
          const res = (r.plain[2] ?? '').trim();
          if (!workStates.includes(w)) candidate(x, p.project, r.id, 'work', w, src, '工作状态', 'the work state is not one value of the spec; imported as written');
          fact(x, p.project, r.kind === 'tasks' ? 'task.row' : 'milestone.row', { id: r.id, page: r.page, after: chain(r), cells: cellsOf(r), work: w, result: res }, src);
          if (r.kind === 'tasks') taskRow(x, p, r, w, res, src, heads, g);
          break;
        }
        case 'slots': {
          const n = Number((r.plain[0] ?? '').trim());
          const decision = (r.plain[1] ?? '').trim();
          const date = (r.plain[2] ?? '').trim();
          if (!Number.isSafeInteger(n) || n < 1) {
            candidate(x, p.project, p.project, 'slots', r.plain[0] ?? '', src, '活动位数', 'not a positive integer; not imported');
            break;
          }
          fact(x, p.project, 'slots.set', { slots: n, decision: decision === DASH ? '' : decision, date, page: r.page, cells: cellsOf(r) }, src);
          break;
        }
        case 'open-decisions':
        case 'decided': {
          const value: Record<string, unknown> = { id: r.id, page: r.page, table: r.kind === 'decided' ? 'decided' : 'open', after: chain(r), cells: cellsOf(r) };
          if (r.kind === 'decided') value.date = (r.plain[1] ?? '').trim();
          fact(x, p.project, 'decision.row', value, src);
          if (r.kind === 'open-decisions') {
            candidate(x, p.project, r.id, 'tasks', DASH, src, '-', 'the tasks and criteria of an open decision are no column before the cutover; the project session writes them by a correcting event after its cutover');
          }
          break;
        }
        case 'open-findings':
        case 'disposed-findings':
          findingRow(x, p, r, chain(r), src, stageOfPage, closedStage, heads, replayed, read);
          break;
      }
    }
  }

  // koine's decision task waiting on the owner, by the tags of 下一步 (OD-D285 question 3).
  if (PASS_OVER_PROJECTS.has(p.project)) {
    for (const n of reads.get(p.page)?.next ?? []) {
      const tag = n.tags.find(t => WAIT_TAGS.includes(t));
      if (!tag) continue;
      const src = at(commit, p.page, n.src.line ?? 0);
      fact(x, p.project, 'wait.set', { task: n.task, reason: tag === WAIT_TAGS[0] ? 'owner-decision' : 'after-decision', criteria: [], on: DASH, until: DASH }, src);
      candidate(x, p.project, n.task, 'wait.on', DASH, src, '下一步的注', 'what the decision task waits on and its until are no column; the project confirms them');
    }
  }
}

function taskRow(x: Ctx, p: ImportedProject, r: Row, w: string, res: string, src: string, heads: { path: string; head: Head }[], g: Projection['groups']['main']): void {
  const { spec, commit } = x;
  const t = Object.hasOwn(g.tasks, r.id) ? g.tasks[r.id] : undefined;
  const replayedWork = t ? t.work : spec.work.planned;
  // A BLOCKED task: its stop or pause record (the later one), as a fact; the rest is no column.
  if (w === spec.work.blocked) {
    const stop = latest(heads, h => h.kind === 'stop' && h.task === r.id);
    const pause = latest(heads, h => h.kind === 'owner-pause' && strList(h.tasks).includes(r.id));
    const rec = [stop, pause].filter((s): s is string => s !== undefined).sort().pop();
    if (rec === undefined) {
      candidate(x, p.project, r.id, 'wait', DASH, src, '-', 'BLOCKED without a stop or pause record: the reason is not read from the note (not-in-slot is the active-slot function\'s, koine/0.3/A03/T01); the project writes the wait after confirming it');
    } else if (rec === stop) {
      fact(x, p.project, 'task.stop', { task: r.id, record: rec, rule: DASH, until: DASH }, src);
      candidate(x, p.project, r.id, 'stop.until', DASH, src, rec, 'the rule and the until of a stop are no evidence key; the project confirms them');
    } else {
      fact(x, p.project, 'task.pause', { task: r.id, record: rec, decision: DASH }, src);
      candidate(x, p.project, r.id, 'pause.decision', DASH, src, rec, 'the decision of a pause is no evidence key; the project confirms it');
    }
  } else if (w === spec.work.active) {
    candidate(x, p.project, r.id, 'wait', DASH, src, '-', 'a wait is not read from the note; the project writes one it is in (OD-D285 question 3)');
  }
  // The replay against the page (inventory no 11): differences, each with where it goes.
  if (w === spec.work.complete) {
    if (t?.closed) {
      if (t.result !== res) candidate(x, p.project, r.id, 'result', res, src, '验证结果', `the close record says ${t.result}, the page ${res}; the project confirms which`);
      return;
    }
    const record = latest(heads, h => (h.kind === 'close' || h.kind === 'single') && h.task === r.id);
    if (!closingResults(spec).includes(res) || record === undefined) {
      candidate(x, p.project, r.id, 'result', res, src, '验证结果', record === undefined ? 'COMPLETE on the page, but no close record of the task: no effective close is imported' : 'the result is not one value of the spec');
      return;
    }
    x.claims.push({ project: p.project, subject: r.id, claim: 'close', record, values: { result: res }, commit, source: src });
    if (replayedWork !== spec.work.complete && (t?.start !== 'effective')) {
      candidate(x, p.project, r.id, 'start', DASH, src, '-', 'COMPLETE on the page, but no start record was merged: the start is not replayed');
    }
    return;
  }
  const want = w === spec.work.blocked ? spec.work.active : w;
  const got = t?.closed ? spec.work.complete : t?.start === 'effective' ? spec.work.active : spec.work.planned;
  if (got !== want) {
    candidate(x, p.project, r.id, 'work', w, src, '工作状态', `the replayed records give ${got}, the page ${w}: ${got === spec.work.planned ? 'no start record merged' : got === spec.work.complete ? 'a close record merged' : 'a start record merged'}; the page is corrected or a record is backfilled`);
  }
}

function findingRow(x: Ctx, p: ImportedProject, r: Row, after: string | null, src: string, stage: string, closedStage: boolean, heads: { path: string; head: Head }[], replayed: Map<string, Set<string>>, read: PageRead): void {
  const pageState = (r.plain[2] ?? '').replace(/`/g, '').trim().toUpperCase();
  const date = (r.plain[1] ?? '').trim();
  const text = r.plain[4] ?? '';
  const prefix = Object.keys(SEVERITY).find(s => text.trim().startsWith(s));
  const severity = prefix ? SEVERITY[prefix] : date < SEVERITY_FROM ? '未分级' : DASH;
  if (severity === DASH) candidate(x, p.project, r.id, 'severity', DASH, src, '发现', `dated ${date}, on or after SEVERITY_FROM, without a grade prefix`);
  const keys = replayed.get(r.id) ?? new Set<string>();
  // The state as the page has it; RESOLVED only when a record's resolves gives it (ADR-0082 decision 18).
  let state = pageState;
  if (pageState === 'RESOLVED' && !keys.has('resolves')) {
    state = 'OPEN';
    candidate(x, p.project, r.id, 'state', 'RESOLVED', src, '状态', '等补记录: RESOLVED on the page, but no record lists it in resolves; it stays OPEN until the backfill record merges');
  }
  const assignees = assigneesOf(r.cells[6] ?? '');
  if (assignees.problem) candidate(x, p.project, r.id, 'assignees', r.cells[6] ?? '', src, '承接任务', `the cell ${assignees.problem}`);
  const value: Record<string, unknown> = {
    id: r.id, page: r.page, table: r.kind === 'disposed-findings' ? 'disposed' : 'open', after, cells: r.cells.map(c => toRoot(c, r.page)),
    stage: `${p.project}/${stage}`, date, severity, state, origin: toRoot(r.cells[3] ?? '', r.page), assignees: assignees.tasks, closed_stage: closedStage,
  };
  // Values the project confirmed (to_project, to_id, from_id; ADR-0082 decision 18, inventory no 10).
  for (const field of ['to_project', 'to_id', 'from_id']) {
    const v = x.confirmed.get(`${r.id}\u0000${field}`);
    if (v !== undefined) value[field] = field === 'from_id' ? v : v.split(';').filter(Boolean);
  }
  if (pageState === 'TRANSFERRED' && value.to_id === undefined) {
    candidate(x, p.project, r.id, 'to_id', DASH, src, '-', 'TRANSFERRED: the project it went to and its new number are taken from the project\'s confirmation, not from 建议归属');
  }
  const hint = read.hints.get(r.id);
  if (hint) candidate(x, p.project, r.id, 'origin', [hint.task, hint.record].filter(Boolean).join(';'), src, '节导言', 'the source the findings intro gives (the extractor\'s reading); the project confirms it');
  // ABSORBED and DEFERRED: effective claims of the importer where no record carries the key.
  const disposition = pageState === 'ABSORBED' ? 'absorbs' : pageState === 'DEFERRED' ? 'defers' : undefined;
  if (disposition && !keys.has(disposition)) {
    const record = latest(heads, h => ['findings', 'resolves', 'absorbs', 'defers', 'rejects'].some(k => strList(h[k]).includes(r.id)))
      ?? (assignees.tasks[0] ? latest(heads, h => h.kind === 'start' && h.task === assignees.tasks[0]) : undefined);
    if (record === undefined) candidate(x, p.project, r.id, 'state', pageState, src, '状态', `${pageState} on the page, but no record names the finding: no effective claim is imported`);
    else x.claims.push({ project: p.project, subject: r.id, claim: 'finding', record, values: { [disposition]: [r.id] }, commit: x.commit, source: src });
  }
  fact(x, p.project, 'finding.row', value, src);
}

/** What the import reads at a commit, before any fact is made (the pages, the records' heads, the floors). */
export interface ImportRead {
  commit: string;
  projects: ImportedProject[];
  reads: Map<string, PageRead>;
  heads: Map<string, { path: string; head: Head }[]>;
  floors: Map<string, { prefix: string; max: number; path: string; line: number }[]>;
  inputs: { path: string; sha256: string }[];
}

/** Read the projects' pages, records and floors at the tree's commit. */
export async function readAt(o: Pick<ImportOptions, 'tree' | 'spec' | 'projects'>): Promise<ImportRead> {
  const { tree, spec } = o;
  const commit = tree.commit;
  const metadata = await tree.read(METADATA);
  if (metadata === undefined) throw new Error(`${METADATA} is not at ${commit.slice(0, 8)}`);
  const ts = tableSpecOf(metadata, commit);
  const projects = await stagePages(tree, ts, o.projects);
  const paths = projects.flatMap(p => [p.page, ...p.pages, ...p.closed]);
  const texts = await tree.readMany([OVERVIEW, METADATA, ...paths]);
  const reads = new Map<string, PageRead>();
  withSpec(ts, () => {
    for (const p of projects) {
      for (const path of [p.page, ...p.pages, ...p.closed]) {
        const text = texts.get(path);
        if (text === undefined) continue;
        reads.set(path, readPage(path, text, commit, { milestonePage: p.pages.includes(path), registers: path === p.page }));
      }
    }
  });
  const heads = new Map<string, { path: string; head: Head }[]>();
  const fl = new Map<string, { prefix: string; max: number; path: string; line: number }[]>();
  for (const p of projects) {
    heads.set(p.project, await recordHeads(tree, p.project));
    fl.set(p.project, await floors(tree, spec, p.project));
  }
  const inputs = [...texts].map(([path, text]) => ({ path, sha256: sha256(text) })).sort(byPath);
  return { commit, projects, reads, heads, floors: fl, inputs };
}

/**
 * The facts, the importer's claims and the candidates of a reading, on the ledger's main group as the
 * replay leaves it (`state`, its tasks) and the findings' dispositions confirmed there (`events`: the
 * claim confirmations, of the replay and of the importer, whose keys are evidence; ADR-0082 decision 18).
 */
export function factsAt(spec: LedgerSpec, read: ImportRead, state: Projection, events: readonly { type: string; subject: string; payload: Record<string, unknown>; mode?: string }[], confirmed: readonly Confirmed[] = []): Pick<ImportResult, 'facts' | 'claims' | 'candidates'> {
  const x: Ctx = { spec, commit: read.commit, facts: [], claims: [], candidates: [], confirmed: new Map(confirmed.map(c => [`${c.subject}\u0000${c.field}`, c.value])) };
  const replayed = confirmedKeys(events.filter(e => e.mode === undefined || e.mode === 'derived' || e.mode === 'ledger'));
  for (const p of read.projects) {
    for (const f of read.floors.get(p.project) ?? []) fact(x, p.project, 'id.floor', { prefix: f.prefix, max: f.max }, at(read.commit, f.path, f.line));
    projectFacts(x, p, read.reads, read.heads.get(p.project) ?? [], state, replayed);
  }
  return { facts: x.facts, claims: x.claims, candidates: x.candidates };
}

/** The import of the projects at the tree's commit (no events written: the caller writes them). */
export async function importAt(o: ImportOptions): Promise<ImportResult> {
  const read = await readAt(o);
  // The replay of the merged records, from the root to the commit (inventory no 11).
  const state = emptyProjection();
  let replay: ImportResult['replay'] = [];
  let carry = emptyCarry();
  let hold: ImportResult['hold'];
  if (o.replay !== false) {
    const table = importTable(read.projects);
    const r = await replayCommits({ spec: o.spec, git: o.git, table: () => table, planAt: o.planAt, effectiveDay: o.effectiveDay }, await o.git.firstParents(undefined, read.commit), state, carry, { n: 0 });
    replay = r.drafts;
    carry = r.carry;
    hold = r.hold;
  }
  const made = factsAt(o.spec, read, state, replay, o.confirmed);
  return { commit: read.commit, projects: read.projects, ...made, replay, held: carry.held, carry, ...(hold ? { hold } : {}), inputs: read.inputs };
}

/** Values the projects confirmed (a TSV in the data files' dialect with the columns subject, field and value). */
export function parseConfirmed(text: string): Confirmed[] {
  const lines = text.split('\n').filter(Boolean);
  const head = lines[0]?.split('\t') ?? [];
  const [s, f, v] = ['subject', 'field', 'value'].map(n => head.indexOf(n));
  if (s === -1 || f === -1 || v === -1) throw new Error('the confirmed values have the columns subject, field and value');
  return lines.slice(1).map(l => l.split('\t')).map(x => ({ subject: x[s], field: x[f], value: x[v] === '-' ? '' : x[v] }));
}

/** The key of a fact in the ledger (for the mirror's difference): its fact and key. */
export const draftKey = (f: { fact: string; value: Record<string, unknown> }): string => `${f.fact}\u0000${factKey(f.fact, f.value) ?? ''}`;
