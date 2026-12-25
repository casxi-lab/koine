// Compares every history record with front matter in a bundle with that front matter, key by key (koine/0.3/A02/T01 D2):
//
//   npm run -s record:heads -- [--data <bundle data dir>] [--repo <koine clone>]
//
// The data directory defaults to $ATLAS_DATA_OUT, else public/data; the front matter is read from the koine commit the
// bundle was read at (Core.repos), in the clone `--repo` names (default: the one this atlas/ is in). For each key of
// KEYS a record writes, the entity's field must be the key's value; for each it does not write, the field must be none:
// `missing key, none` (ADR-0081 decision 1) holds for every field here, so nothing the text says can stand in it. What
// the entity gains from git is no difference: the commit an artifact written without one was found at, and a commit id
// cut to 7 digits. A key no field holds is counted apart (NO_FIELD) or, when it is not known, a difference.
//
// Prints one line per difference (record, key, the front matter's value, the entity's), then the counts. Exit code 0
// without a difference, 1 with one, 2 on a usage error or without a bundle.

import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { splitFrontMatter } from '../parse/frontmatter.ts';
import { dataDir, isCore, NoBundleError, readBundleFile } from '../query/main.ts';
import { normRepo } from '../shared/ids.ts';
import type { HistoryRecord } from '../shared/model.ts';

/** `koine` is `casxi-build` in the bundle, and a commit is named by its first 7 digits. */
const ref = (x: unknown) => String(x).replace(/^([a-z][a-z0-9-]*)(?=[#@])/, k => normRepo(k)).replace(/@([0-9a-f]{7})[0-9a-f]*$/, '@$1');
const list = (v: unknown, f: (x: unknown) => unknown = x => x): unknown[] => (Array.isArray(v) ? v.map(f) : []);
const map = (v: unknown, f: (x: unknown) => unknown = x => x) => Object.fromEntries(Object.entries((v ?? {}) as Record<string, unknown>).map(([k, x]) => [k, f(x)]));

/** An artifact as `[repository, path, commit]`; one written without a commit takes the entity's. */
function artifact(s: unknown, found: string | undefined): (string | undefined)[] {
  const m = /^(?:([a-z][a-z-]*)(?:@([0-9a-f]{7,40}))?:)?(.+)$/.exec(String(s))!;
  return [normRepo(m[1] ?? 'casxi-build'), m[3], m[2] ?? found];
}

type Head = Readonly<Record<string, unknown>>;

/** For each key, what the front matter gives and what the entity holds, in one shape. `head` never sees a missing key's value but undefined. */
export const KEYS: Readonly<Record<string, { head: (h: Head, r: HistoryRecord) => unknown; entity: (r: HistoryRecord) => unknown }>> = {
  kind: { head: h => h.kind ?? 'evidence', entity: r => r.recordKind },
  date: { head: h => h.date, entity: r => r.day },
  date_end: { head: h => h.date_end, entity: r => r.dayEnd },
  task: { head: h => h.task, entity: r => r.task },
  tasks: { head: h => [...new Set([...(h.task === undefined ? [] : [h.task]), ...list(h.tasks)])], entity: r => r.tasks },
  batch: { head: h => h.batch, entity: r => r.batch },
  batches: { head: h => (h.batches === undefined ? undefined : map(h.batches)), entity: r => r.batchPlan },
  review_limits: { head: h => h.review_limits, entity: r => r.reviewLimits },
  criteria_checked: { head: h => list(h.criteria_checked), entity: r => r.checked },
  criteria_unchecked: { head: h => h.criteria_unchecked, entity: r => r.unchecked },
  criteria_progress: { head: h => map(h.criteria_progress, String), entity: r => r.progress },
  criteria_others: { head: h => h.criteria_others, entity: r => r.criteriaOthers },
  criteria_reopened: {
    head: h => (h.criteria_reopened === undefined ? undefined : list(h.criteria_reopened, x => { const v = x as Record<string, unknown>; return [v.task, v.after_batch, v.criteria]; })),
    entity: r => r.criteriaReopened?.map(x => [x.task, x.afterBatch, x.criteria]),
  },
  closes: { head: h => h.closes ?? false, entity: r => r.closes },
  result: { head: h => h.result, entity: r => r.result },
  prs: { head: h => list(h.prs, ref), entity: r => r.prs },
  merges: { head: h => list(h.merges, ref), entity: r => r.merges.map(ref) },
  baseline: { head: h => list(h.baseline, ref), entity: r => r.baseline.map(ref) },
  budget_used: { head: h => h.budget_used, entity: r => r.budgetUsed },
  budget_prs: { head: h => (h.budget_prs === undefined ? undefined : list(h.budget_prs, ref)), entity: r => r.budgetPrs },
  gate_runs_used: { head: h => h.gate_runs_used, entity: r => r.gateRunsUsed },
  artifacts: { head: (h, r) => list(h.artifacts).map((s, i) => artifact(s, r.artifacts[i]?.sha)), entity: r => r.artifacts.map(a => [a.repo, a.path, a.sha]) },
  artifact_rows: { head: h => h.artifact_rows, entity: r => r.artifactRows },
  artifact_sha256: { head: h => h.artifact_sha256, entity: r => r.artifactSha256 },
  adrs: { head: h => list(h.adrs), entity: r => r.adrs },
  findings: { head: h => list(h.findings), entity: r => r.findings },
  resolves: { head: h => list(h.resolves), entity: r => r.resolves },
  absorbs: { head: h => h.absorbs, entity: r => r.absorbs },
  rejects: { head: h => h.rejects, entity: r => r.rejects },
  defers: { head: h => h.defers, entity: r => r.defers },
  denominators: {
    head: h => (h.denominators === undefined ? undefined : map(h.denominators, v => (typeof v === 'number' ? { total: v } : { text: String(v) }))),
    entity: r => r.denominators,
  },
  reviews: {
    head: h => (h.reviews === undefined ? undefined : list(h.reviews, x => map(x, v => (typeof v === 'string' ? ref(v) : v)))),
    entity: r => r.reviews?.map(({ draftSha256, ...x }) => map({ ...x, ...(draftSha256 !== undefined ? { draft_sha256: draftSha256 } : {}) }, v => (typeof v === 'string' ? ref(v) : v))),
  },
  context: { head: h => h.context, entity: r => r.context?.map(c => c.entry) },
  answers: { head: h => h.answers, entity: r => r.answers },
  projects: { head: h => h.projects, entity: r => r.projects },
  tag: { head: h => (h.tag === undefined ? undefined : ref(h.tag)), entity: r => r.tag },
  commit: { head: h => (h.commit === undefined ? undefined : ref(h.commit)), entity: r => (r.commit === undefined ? undefined : ref(r.commit)) },
  sample: { head: h => h.sample, entity: r => r.sample },
  event: { head: h => h.event, entity: r => r.event },
};

/**
 * Keys no field of the entity holds: `frozen`, the commit of a single record's frozen section (its gate reads the block itself),
 * and `commands`, the signed commands a record cites (koine/0.4/A02/T00 reads it, and moves it to KEYS).
 */
export const NO_FIELD: ReadonlySet<string> = new Set(['frozen', 'commands']);

/** `v` with every mapping's keys in order, so two values are equal when their text is. */
const canonical = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? '-';

export interface HeadDifference { record: string; key: string; head: string; entity: string }

/** The keys of `head` whose entity field is not what they say, and the fields that hold what no key says. */
export function headDifferences(head: Head, r: HistoryRecord): HeadDifference[] {
  const out: HeadDifference[] = [];
  for (const [key, k] of Object.entries(KEYS)) {
    const h = canonical(k.head(head, r)), e = canonical(k.entity(r));
    if (h !== e) out.push({ record: r.id, key, head: h, entity: e });
  }
  for (const key of Object.keys(head)) if (!Object.hasOwn(KEYS, key) && !NO_FIELD.has(key)) out.push({ record: r.id, key, head: canonical(head[key]), entity: 'no field' });
  return out;
}

const USAGE = 'usage: npm run -s record:heads -- [--data <bundle data dir>] [--repo <koine clone>]';

async function main(argv: string[]): Promise<number> {
  let values: { data?: string; repo?: string };
  try {
    ({ values } = parseArgs({ args: argv, options: { data: { type: 'string' }, repo: { type: 'string' } } }));
  } catch (e) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  const dir = dataDir(values.data, process.env);
  const core = await readBundleFile(dir, 'core.json', isCore, 'a bundle core');
  const head = core.repos.find(r => r.key === 'casxi-build')?.head;
  if (!head) { console.error(`${dir}: core.json names no koine commit`); return 2; }
  const records = core.entities.filter((e): e is HistoryRecord => e.kind === 'record');
  const repo = new GitRepo(values.repo ?? fileURLToPath(new URL('../..', import.meta.url)));
  let compared = 0, keys = 0, unread = 0;
  const differences: HeadDifference[] = [], noField = new Map<string, number>();
  try {
    for (const r of records) {
      const text = await repo.readFile(head, r.path ?? r.id);
      const fm = text === undefined ? undefined : splitFrontMatter(text);
      if (!fm) { unread++; differences.push({ record: r.id, key: '-', head: `not in koine@${head.slice(0, 8)}`, entity: 'a record' }); continue; }
      if (!fm.data) {
        if (r.fromFrontMatter) differences.push({ record: r.id, key: '-', head: 'no front matter', entity: 'fromFrontMatter' });
        continue;
      }
      compared++;
      keys += Object.keys(fm.data).length;
      for (const k of Object.keys(fm.data)) if (NO_FIELD.has(k)) noField.set(k, (noField.get(k) ?? 0) + 1);
      differences.push(...headDifferences(fm.data, r));
    }
  } finally {
    repo.close();
  }
  for (const d of differences) console.log([d.record, d.key, d.head, d.entity].join('\t'));
  console.log(`koine@${head.slice(0, 8)}: ${records.length} records, ${compared} with front matter, ${keys} keys written, ${Object.keys(KEYS).length} fields compared per record, ${differences.length} different${unread ? `, ${unread} not read` : ''}`
    + `${noField.size ? `; keys without a field: ${[...noField].map(([k, n]) => `${k} ${n}`).join(', ')}` : ''}`);
  return differences.length > 0 ? 1 : 0;
}

if (isEntryPoint(import.meta.url)) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }, e => {
    console.error(e instanceof NoBundleError ? e.message : e);
    process.exitCode = 2;
  });
}
