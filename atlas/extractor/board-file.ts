// docs/board.json: what the board and the overview read of core.json, for the first screen of a phone
// (koine/0.4/A01/T02 D4). A page on a phone loads this file first, and core.json when something else is opened.
//
// The file is a `Core` with fewer entities and fewer fields of each, so the site indexes it as it does core.json
// (src/data/atlas.ts buildAtlas) and the board's functions (src/board) read it as they are. Which entities, and which
// fields of each, is said here and nowhere else:
//
// - every project;
// - the versions the board has tasks of ("near" ones): each project's current one, the stages switched to the ledger, and
//   any other with a task that is not finished, which can begin before the next bundle;
// - all tasks of those: one that is finished with its title only, one that is not with what the next step is worked out
//   from. Also a task of any version that was closed lately (LATELY): it may stand in the column of what was done today;
// - the records of the tasks not finished, those that passed a gate, and those that closed these tasks;
// - the decisions still open, of every stage: the cards of 待你决定.
//
// Of the versions that are left out it has five numbers, their task counts summed (`others`): with them the overview counts
// 总计完成 as it does from core.json.
//
// A pure function of the joined core, and of the time only in the one field `generatedAt`, that of the core, which the site
// compares with the server's: at the same commits the file is the same on another day too. What was closed today is therefore
// not picked out here but by the page (src/board/columns.ts). The entities are sorted by kind and id, and so the same core gives
// the same bytes, read whole or by a session.

import type { Core, Entity, EntityKind, HistoryRecord, LedgerInfo, OwnerDecision, Project, StatusCounts, Task, Version } from '../shared/model.ts';
import { closesStage } from '../shared/ledger/next.ts';

/** Where writeBundle puts it. Not a text shard, though it lies beside them: the server takes no name outside docs/ that it does not know. */
export const BOARD_FILE = 'docs/board.json';

/** A `Core` whose entities lack the fields the board does not read. */
export type BoardFile = Core;

/**
 * How long before the last task was closed another may have been and still be here. The last one was closed by now, so these 48
 * hours reach back at least as far as the last 48 do, and with them the reader's today, wherever the reader is.
 */
const LATELY = 48 * 3_600_000;

const FIELDS = {
  project: ['id', 'kind', 'title', 'project', 'displayName', 'role', 'state', 'repo', 'currentVersion', 'versions', 'frozenAt', 'successor'],
  version: ['id', 'kind', 'title', 'project', 'version', 'theme', 'summary', 'phase', 'instantiated', 'counts', 'cancelled'],
  /** Of a finished task. */
  done: ['id', 'kind', 'title', 'project', 'version', 'work', 'result', 'queue', 'reserved'],
  task: ['id', 'kind', 'title', 'project', 'version', 'work', 'result', 'queue', 'reserved', 'active', 'started', 'deps', 'criteria', 'activeLabel', 'next', 'note', 'src'],
  record: [
    'id', 'kind', 'recordKind', 'dir', 'day', 'task', 'tag', 'batch', 'batchPlan', 'reviewLimits', 'budgetUsed', 'gateRunsUsed', 'checked', 'unchecked',
    'progress', 'fromFrontMatter', 'addedAt', 'closes', 'path',
  ],
  'owner-decision': ['id', 'kind', 'number', 'title', 'question', 'project', 'state', 'present', 'tasks', 'addedIn', 'ledger', 'src'],
} as const satisfies Partial<Record<EntityKind | 'done', readonly string[]>>;

/** The kinds in the file, in its order. */
const KINDS: readonly EntityKind[] = ['project', 'version', 'task', 'record', 'owner-decision'];

const pick = (e: Entity, table: keyof typeof FIELDS): Record<string, unknown> => {
  const from = e as unknown as Record<string, unknown>, fields: readonly string[] = FIELDS[table];
  return Object.fromEntries(fields.filter(k => from[k] !== undefined).map(k => [k, from[k]]));
};

const finished = (t: Task): boolean => t.work === 'COMPLETE' || t.work === 'CANCELLED';

function taskOf(t: Task): Entity {
  // The lists the site's functions go through are there, also where they are empty.
  if (finished(t)) return { ...pick(t, 'done'), deps: [], criteria: [], budget: { raw: '' } } as unknown as Entity;
  const { raw, size, prLimit } = t.budget;
  return { ...pick(t, 'task'), budget: { raw, ...(size ? { size } : {}), ...(prLimit !== undefined ? { prLimit } : {}) } } as unknown as Entity;
}

/** Digits as numbers, so that T2 comes before T10; the same on every machine, which a locale's order need not be. */
function byId(a: string, b: string): number {
  const [x, y] = [a, b].map(s => s.split(/(\d+)/));
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    return (i % 2 === 1 && Number(x[i]) - Number(y[i])) || (x[i] < y[i] ? -1 : 1);
  }
  return x.length - y.length;
}

/** Without the findings of closed stages, a long list for the pages of the findings. */
const ledgerOf = ({ closedStageFindings: _, ...rest }: LedgerInfo): LedgerInfo => rest;

export function boardFile(core: Core): BoardFile {
  const of = <T extends Entity>(kind: T['kind']): T[] => core.entities.filter((e): e is T => e.kind === kind);
  const [projects, tasks, records] = [of<Project>('project'), of<Task>('task'), of<HistoryRecord>('record')];
  const switched = core.ledger?.switched ?? [];
  const active = new Set(core.ids?.founded ?? projects.map(p => p.id));
  const near = new Set<string>([...projects.flatMap(p => p.currentVersion ?? []), ...switched.map(s => `${s.project}@${s.stage}`)]);
  for (const t of tasks) if (active.has(t.project) && !finished(t)) near.add(t.version);

  const closed = records.filter(r => r.closes && r.task && r.addedAt);
  const last = closed.reduce((t, r) => Math.max(t, Date.parse(r.addedAt!)), 0);
  const closing = closed.filter(r => Date.parse(r.addedAt!) >= last - LATELY);
  const justClosed = new Set(closing.map(r => r.task));
  const nearTasks = tasks.filter(t => near.has(t.version) || justClosed.has(t.id));
  const open = new Set(nearTasks.filter(t => !finished(t)).map(t => t.id));
  const passed = (r: HistoryRecord): boolean => [...near].some(v => {
    const [project, stage] = v.split('@');
    return r.dir === project && closesStage({ kind: r.recordKind, task: r.task, tag: r.tag, path: r.path ?? '' }, stage);
  });

  const versions = of<Version>('version');
  const left = new Set(projects.filter(p => active.has(p.id)).flatMap(p => p.versions).filter(v => !near.has(v)));
  const others: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const { id, counts } of versions) {
    if (counts && left.has(id)) for (const k of Object.keys(others) as (keyof StatusCounts)[]) others[k] += counts[k];
  }

  const entities: Entity[] = [
    ...projects.map(p => pick(p, 'project')),
    // Its milestones and checkpoints are not here, and a version without the lists is none.
    ...versions.filter(v => near.has(v.id)).map(v => ({ ...pick(v, 'version'), milestones: [], checkpoints: [] })),
    ...nearTasks.map(taskOf),
    ...records.filter(r => closing.includes(r) || (r.fromFrontMatter && ((!!r.task && open.has(r.task)) || passed(r)))).map(r => pick(r, 'record')),
    ...of<OwnerDecision>('owner-decision').filter(d => d.state === 'open' && d.present).map(d => pick(d, 'owner-decision')),
  ] as unknown as Entity[];
  entities.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || byId(a.id, b.id));

  return {
    schema: core.schema, generatedAt: core.generatedAt, repos: core.repos, entities, edges: [],
    // The one check of the bundle that the overview warns of (src/board/alerts.ts).
    diagnostics: core.diagnostics.filter(d => d.code === 'ledger-export-lag'), others,
    ...(core.ids ? { ids: core.ids } : {}), ...(core.ledger ? { ledger: ledgerOf(core.ledger) } : {}),
  };
}
