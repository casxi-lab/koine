// The join's readings of what records without front matter say in prose (old-reading/index.ts says when they may run): the
// criterion a counter belongs to, and the budget a task used; and of what the status pages do: the PRs a status note
// names, who decided an owner decision, and the last open row of one whose table row is gone. Moved from join.ts by
// koine/0.3/A02/T01 with the function bodies unchanged; no rule is added here.

import { scanRefs } from '../../shared/ids.ts';
import type { Batch, Confidence, Criterion, DeciderVia, EntityId, HistoryRecord, OwnerDecision, PullRequest, Task } from '../../shared/model.ts';
import { workIds } from '../sources/status.ts';
import type { RegisterTimes } from '../timeline.ts';

const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];

export type Denominators = Map<string, { total?: number; counts?: number[]; record: EntityId }>;

/**
 * Counter progress per criterion key, from the batches' counters (records.ts `progress`, keyed by
 * the criterion the text names) and the counters the text ties to none (`looseProgress`). A counter
 * goes to the criterion it names when that criterion's 分母清单 names its total; else to the one
 * criterion whose denominator total it is ("冻结句清单完成 9/93" → the criterion of "冻结句 93 项");
 * else it stays where the text put it, or is dropped when it was loose. Several counters of one
 * criterion are never summed: the one with the denominator's total is the value, `text` keeps them
 * all, and `confidence` is 'low' when none fits the denominator. Each batch's `progress` (and its
 * record's) is rewritten to the result, so the matrix, the timeline and the record page agree. A
 * batch's counters are judged by `at(record)`, the denominators as they stood when its record was
 * written (0.3's DD-211), when given, else by `denominators`.
 */
export function assignCounters(
  keys: string[], batches: Batch[], records: readonly HistoryRecord[], denominators: Denominators,
  at?: (record: EntityId) => Denominators,
): Map<string, Criterion['progress']> {
  const out = new Map<string, Criterion['progress']>();
  const byKey = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1)) || a.localeCompare(b);
  for (const b of batches) {
    const den = at?.(b.record) ?? denominators;
    const totalOf = (k: string) => den.get(k)?.total;
    const fits = (k: string, m: number) => { const d = den.get(k); return !!d && (d.total === m || (d.counts ?? []).includes(m)); };
    const r = records.find(x => x.id === b.record);
    const entries: { key?: string; done: number; total: number; text: string; loose: boolean }[] = [];
    for (const [k, v] of Object.entries(b.progress)) {
      for (const m of v.matchAll(/(\d+)\s*\/\s*(\d+)/g)) entries.push({ key: k, done: Number(m[1]), total: Number(m[2]), text: m[0], loose: false });
    }
    for (const v of r?.looseProgress ?? []) {
      const m = /(\d+)\s*\/\s*(\d+)/.exec(v);
      if (m) entries.push({ done: Number(m[1]), total: Number(m[2]), text: m[0], loose: true });
    }
    if (entries.length === 0) continue;
    for (const e of entries) {
      if (e.key && den.has(e.key) && !fits(e.key, e.total)) {
        const alt = keys.filter(x => x !== e.key && totalOf(x) === e.total);
        if (alt.length === 1) e.key = alt[0];
      }
      if (!e.key) {
        const alt = keys.filter(x => totalOf(x) === e.total);
        if (alt.length === 1) e.key = alt[0];
      }
    }
    const groups = new Map<string, typeof entries>();
    for (const e of entries) if (e.key) (groups.get(e.key) ?? groups.set(e.key, []).get(e.key)!).push(e);
    const progress: Record<string, string> = {};
    for (const key of [...groups.keys()].sort(byKey)) {
      const g = groups.get(key)!;
      const total = totalOf(key);
      const pick = g.find(e => e.total === total) ?? g.find(e => fits(key, e.total)) ?? g[0];
      const text = uniq(g.map(e => e.text)).join('、');
      progress[key] = text;
      const unsure = den.has(key) && !fits(key, pick.total);
      const list = out.get(key) ?? out.set(key, []).get(key)!;
      list.push({
        record: b.record, batch: b.n, done: pick.done, total: pick.total, ...(b.day ? { day: b.day } : {}),
        ...(g.length > 1 ? { text } : {}), ...(unsure ? { confidence: 'low' as const } : {}),
      });
    }
    b.progress = progress;
    if (r) {
      r.progress = { ...progress };
      const left = (r.looseProgress ?? []).filter(v => !entries.some(e => e.loose && e.key && e.text === v.replace(/\s+/g, '')));
      if (left.length > 0) r.looseProgress = left;
      else delete r.looseProgress;
    }
  }
  return out;
}

/**
 * What the budget counts and what the task used: the scope read from Budget.raw ('build': "只改
 * casxi-build", "1 PR（casxi-build）"; 'with-build': "ADR 与 kalyx 文档各 1 个", "casxi-build 1 个、
 * krepi 1 个"; else 'components', the TS-03 default where casxi-build record PRs are not counted),
 * the merged batch PRs in that scope, and the latest figure a record of the task states ("用 2 个",
 * "预算 3 个 PR 中的第 2 个").
 */
export function budgetUse(
  t: Pick<Task, 'budget'>, batches: readonly Batch[], records: readonly HistoryRecord[], prOf: (id: EntityId) => PullRequest | undefined,
): Task['budgetUse'] | undefined {
  const raw = t.budget.raw ?? '';
  const scope: NonNullable<Task['budgetUse']>['scope'] = /只改\s*casxi-build|[（(]\s*casxi-build\s*[）)]/.test(raw) ? 'build'
    : /ADR\s*与[^；;]*各\s*1\s*个|casxi-build\s*\d+\s*个/.test(raw) ? 'with-build' : 'components';
  const inScope = uniq(batches.flatMap(b => b.prs)).filter(id => {
    if (/#0$/.test(id)) return false;
    const build = id.startsWith('casxi-build#');
    return scope === 'components' ? !build : scope === 'build' ? build : true;
  });
  const used = inScope.filter(id => !!prOf(id)?.mergedAt);
  const statedBy = [...records].reverse().find(r => r.budgetStated);
  if (batches.length === 0 && !statedBy) return undefined;
  return {
    scope, used: used.length, prs: used,
    ...(statedBy ? { stated: { ...statedBy.budgetStated!, record: statedBy.id } } : {}),
  };
}

/**
 * Component PRs named in the tasks' status notes ("krepi #34 `dc973a0`、#39 `8af7f86`"); bare
 * numbers are read as PRs of the task's own repository. A PR named by exactly one task's note is
 * that task's.
 */
export function noteOwners(
  tasks: readonly Pick<Task, 'id' | 'project' | 'note'>[], prOf: (id: EntityId) => PullRequest | undefined,
  repoOf: (project: string | undefined) => string | undefined,
): Map<EntityId, EntityId> {
  const named = new Map<EntityId, Set<EntityId>>();
  for (const t of tasks) {
    if (!t.note) continue;
    const repo = repoOf(t.project);
    for (const ref of scanRefs(t.note.replace(/\]\([^)]*\)/g, ']'), { prRepo: repo })) {
      if (ref.kind !== 'pr') continue;
      const pr = prOf(ref.id);
      if (!pr || pr.repo === 'casxi-build') continue;
      (named.get(ref.id) ?? named.set(ref.id, new Set()).get(ref.id)!).add(t.id);
    }
  }
  return new Map([...named].filter(([, ts]) => ts.size === 1).map(([id, ts]) => [id, [...ts][0]]));
}

/**
 * ADRs a record's text says decided `od`: a clause (split at ；。, parentheticals left out) that
 * names the OD and an ADR (as `ADR-NNNN` or a link to its file) with 作出结论 / 结案 / 决定 / 回答
 * ("OD-K12 已由 [ADR-0020](…) 作出结论，从状态页删去"). "待负责人决定", "未决定" and "决定前" do not count.
 */
export function recordStatesDecider(text: string, od: EntityId): EntityId[] {
  const out: EntityId[] = [];
  const odRe = new RegExp(`${od}(?![0-9A-Za-z])`);
  for (const line of text.split('\n')) {
    if (!line.includes(od)) continue;
    for (const raw of line.split(/[；。]/)) {
      const cl = raw.replace(/（[^（）]*）/g, '').replace(/待(?:负责人)?决定|未(?:作出)?决定|决定(?:之)?前/g, '');
      if (!odRe.test(cl) || !/作出结论|结案|决定|回答/.test(cl)) continue;
      for (const m of cl.matchAll(/ADR-(\d{4})(?!\d)|decisions\/(\d{4})-[^)\s]*\.md/g)) out.push(`ADR-${m[1] ?? m[2]}`);
    }
  }
  return uniq(out);
}

/** The evidence for one (owner decision, decider) pair. `listed`: the page names the ADR only in an
 *  unpaired list of several ADRs for several ODs; `table`: a `### 已决定` row names it. */
export interface DeciderEvidence { via: Set<DeciderVia>; listed?: boolean; table?: boolean }

/**
 * Whether an evidence set makes `id` a decider, and how sure (shared/model.ts DeciderVia). An ADR
 * needs front matter, its own text, an unlisted page clause, a record of the removing PR, or a
 * listed page clause with its own mention; `fallback` (no other ADR decides the OD) also admits an
 * ADR the removing PR added that names the OD. A record or document needs any evidence.
 */
export function judgeDecider(id: EntityId, ev: DeciderEvidence, fallback = false): Confidence | undefined {
  const v = ev.via;
  const register = v.has('register') && !ev.listed;
  if (!/^ADR-\d{4}$/.test(id)) {
    if (register && v.has('record')) return 'high';
    if (register || v.has('record')) return 'medium';
    return v.size > 0 ? 'low' : undefined;
  }
  const strong = Number(register) + Number(v.has('record'));
  if (v.has('front-matter') || v.has('adr-text') || (register && ev.table) || strong >= 2 || (strong === 1 && v.has('adr-mentions'))) return 'high';
  if (strong === 1 || (v.has('register') && v.has('adr-mentions'))) return 'medium';
  if (fallback && v.has('adr-mentions') && v.has('same-pr')) return 'low';
  return undefined;
}

/**
 * Fill a decided owner decision from the last version of its open-table row (RegisterTimes.lastRow)
 * where the current page has less: a decided OD survives only as a clause of the intro prose
 * ("OD-K04、OD-K21、OD-K22 已由 ADR-0034 作出结论"), at most with a title in parentheses, or as a
 * `### 已决定` row without the question. The question becomes the row's (a prose title is kept as
 * the title), the involved tasks gain those of its 涉及 cell, and `fromRow` names the row. An OD
 * still in an open table at HEAD is left as it is. Returns whether anything was filled.
 */
export function fillFromRow(od: OwnerDecision, row: NonNullable<RegisterTimes['lastRow']>, repo: string): boolean {
  if (od.stateSource === 'table') return false;
  let filled = false;
  if (row.question && (od.question === '' || od.stateSource === 'prose') && od.question !== row.question) {
    od.question = row.question;
    filled = true;
  }
  if (od.concerns === '' && row.concerns) {
    od.concerns = row.concerns;
    filled = true;
  }
  const tasks = uniq([...od.tasks, ...workIds(row.concerns)]);
  if (tasks.length > od.tasks.length) {
    od.tasks = tasks;
    filled = true;
  }
  if (od.recommendation === undefined && row.recommendation) {
    od.recommendation = row.recommendation;
    filled = true;
  }
  if ((od.title === od.id || od.title === '') && row.title && row.title !== od.id) {
    od.title = row.title;
    filled = true;
  }
  if (filled) od.fromRow = { repo, path: row.page, sha: row.commit, line: row.line };
  return filled;
}
