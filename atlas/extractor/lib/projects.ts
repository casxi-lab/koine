// The projects the extractor reads (koine/0.3/A02/T02 D2): taken from the project key table of the table spec
// (koine's docs/governance/metadata.md#项目键表, T27; lib/spec.ts reads it at the commit read), and PROJECT_RULES, the
// one list of the per-project readings that table does not give (`mayNameOthers` is one it gives). A project founded by
// its row of the table and its pages is read with no change to atlas/; the old writings of the archived and frozen
// projects are lib/legacy.ts's (LEGACY_PROJECTS).
//
// - The projects: the keys of the table but those PROJECT_RULES.notProjects names, in the table's order.
// - Founded (已立项, OD-D356): a project whose 主线字母 cell is not "—". Only a founded project's current pages are
//   read as such: its delivery plan, stage plans, stage status pages, target scope, records of the dated kinds and
//   replayed tasks, its stage checks and its column of the reading table (T30).
// - Staged: the founded projects and the archived ones of LEGACY_PROJECTS with stream letters (kyma), whose stage IDs
//   (`<p>/<x.y>/<M><nn>`, shared/ids.ts) history still writes; each with its stream letters.
// - Paged: the staged projects and the other projects of LEGACY_PROJECTS (system, cas), whose status pages, stage plans
//   and record directories keep their paths in history. The archive (plans/archive/, progress/archive/) is read for
//   every project of the table: a project archived later has "—" in its row again.
//
// Without a spec (a run on a commit before ADR-0078 with no main to take one from) no project is known. Parsers ask
// with the run's spec (lib/spec.ts tableSpec()); the lists and patterns are built once per spec.

import { LEGACY_PROJECTS } from './legacy.ts';
import { tableSpec, type TableSpec } from './spec.ts';

/**
 * The per-project readings that the project key table does not give, in one place (OD-D355, OD-D360, OD-D361). A
 * project not named takes the default, the stricter reading (a project founded later too).
 */
export const PROJECT_RULES = {
  /**
   * Keys of the project key table that are repository keys, not projects (ktema, OD-D361): no entity is read as
   * theirs, and a run says so once (info `spec-key-untyped`, extractor/main.ts).
   */
  notProjects: ['ktema'],
  /**
   * The readings of koine's TS-17 cell of the reading table (OD-D355): a reserved task an OPEN finding names takes an
   * active slot ahead of the queue (sources/stage-pages.ts `reserved-next-step`).
   */
  reservedFirst: ['koine'],
  /** The same cell: a decision task whose note says it waits is passed over (sources/stage-pages.ts, the importer). */
  passOver: ['koine'],
  /** The same cell: the two waits a status note may name (extractor/old-reading/slots.ts pageFacts). */
  noteWaits: ['koine'],
} as const satisfies Record<string, readonly string[]>;

/** Whether `project` is one PROJECT_RULES lists under `rule`. */
export const ruleHas = (rule: keyof typeof PROJECT_RULES, project: string): boolean => (PROJECT_RULES[rule] as readonly string[]).includes(project);

/**
 * Whether the dependency cells of `project` may name another project's work: its cell of the key table's last column,
 * 依赖可跨项目 (ADR-0122 decision 12; 0.4's DD-538). Where they may, `plan-dep-foreign` is a warning and the stage checks do not
 * judge such a cell; every other project writes only its own dependencies, the error `stage-dep-foreign` otherwise (OD-D355).
 */
export const mayNameOthers = (project: string, spec: TableSpec | undefined = tableSpec()): boolean =>
  spec?.projectKeys.find(k => k.key === project)?.foreignDependencies ?? false;

/** The projects of a spec (see the module comment). */
export interface ProjectNames {
  /** Every project of the key table, in its order. */
  all: readonly string[];
  /** The founded ones, in the table's order. */
  founded: readonly string[];
  /** The founded ones, then the archived ones with stage IDs (LEGACY_PROJECTS with streams). */
  staged: readonly string[];
  /** The staged ones, then the other projects of LEGACY_PROJECTS. */
  paged: readonly string[];
  /** The founded ones, then those of LEGACY_PROJECTS that had stage plans: the projects of the timeline's burn-up. */
  withStages: readonly string[];
  /** Project → its stream letters (主线字母, in the table's order; LEGACY_PROJECTS' for the archived): the staged ones. */
  streams: Readonly<Record<string, string>>;
  /** Keys of the table that PROJECT_RULES.notProjects names. */
  notProjects: readonly string[];
}

/** The projects without a spec: none. */
export const NO_PROJECTS: ProjectNames = { all: [], founded: [], staged: [], paged: [], withStages: [], streams: {}, notProjects: [] };
const memo = new WeakMap<TableSpec, ProjectNames>();

function build(spec: TableSpec): ProjectNames {
  const keys = spec.projectKeys;
  const notProjects = keys.map(k => k.key).filter(k => ruleHas('notProjects', k));
  const rows = keys.filter(k => !ruleHas('notProjects', k.key));
  const all = rows.map(k => k.key);
  const foundedRows = rows.filter(k => k.streams.length > 0);
  const founded = foundedRows.map(k => k.key);
  const legacy = LEGACY_PROJECTS.filter(l => all.includes(l.project) && !founded.includes(l.project));
  const streams: Record<string, string> = Object.fromEntries(foundedRows.map(k => [k.key, k.streams.join('')]));
  for (const l of legacy) if (l.streams) streams[l.project] = l.streams;
  const staged = [...founded, ...legacy.filter(l => l.streams).map(l => l.project)];
  return {
    all, founded, staged,
    paged: [...staged, ...legacy.filter(l => !l.streams).map(l => l.project)],
    withStages: [...founded, ...legacy.filter(l => l.stages).map(l => l.project)],
    streams, notProjects,
  };
}

/** The projects of `spec`: the run's when it is not given (undefined too, as a default parameter is); with no spec, none. */
export function projectNames(spec: TableSpec | undefined = tableSpec()): ProjectNames {
  if (!spec) return NO_PROJECTS;
  let p = memo.get(spec);
  if (!p) memo.set(spec, (p = build(spec)));
  return p;
}

/** The founded projects of the run's spec (or `spec`), in the key table's order. */
export const foundedProjects = (spec?: TableSpec): readonly string[] => projectNames(spec).founded;

/** Whether `project` is founded in the run's spec. */
export const isFounded = (project: string, spec?: TableSpec): boolean => projectNames(spec).founded.includes(project);

/** A regular expression alternation of `keys` (lower-case keys need no escape); one that never matches for none. */
export const alternation = (keys: readonly string[]): string => (keys.length > 0 ? keys.join('|') : '(?!)');

const patterns = new WeakMap<TableSpec, Map<string, RegExp>>();
const NO_SPEC = new Map<string, RegExp>();

/**
 * A regular expression built from the run's projects (`make` gets them), kept per spec under `key`: the patterns the
 * readers held as constants before the projects came from the key table.
 */
export function projectPattern(key: string, make: (p: ProjectNames) => RegExp, spec: TableSpec | undefined = tableSpec()): RegExp {
  const cache = spec ? (patterns.get(spec) ?? patterns.set(spec, new Map()).get(spec)!) : NO_SPEC;
  let re = cache.get(key);
  if (!re) cache.set(key, (re = make(projectNames(spec))));
  return re;
}
