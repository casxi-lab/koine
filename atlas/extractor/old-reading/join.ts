// The join's readings of what records without front matter say in prose (old-reading/index.ts says when they may run): the
// criterion a counter belongs to, and the budget a task used. Moved from join.ts by koine/0.3/A02/T01 with the function
// bodies unchanged; no rule is added here.

import type { Batch, Criterion, EntityId, HistoryRecord, PullRequest, Task } from '../../shared/model.ts';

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
