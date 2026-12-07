// The values the table spec gives (lib/spec.ts), as the readers use them: the enumerated value
// types of status pages (工作状态, 验证结果, 发现状态, 样件状态) and of the progress overview (项目状态)
// and the numbers of findings and owner decisions (the project key table). Built once per spec.
//
// Two values are the extractor's own, not the spec's: the work state CANCELLED (a task of a 取消的任务
// table; status rows may say it too) and the 发现状态 'unknown'. The 发现状态 spellings of AWAITING-OWNER that older
// registers wrote and the decision numbers of the frozen projects without a letter of the key table are the table of
// old writings' (lib/legacy.ts).

import type { FindingState, ProjectId, ProjectState, Result, Work } from '../../shared/model.ts';
import type { IdKeys } from '../../shared/ids.ts';
import { LEGACY_DECISION_LETTERS, LEGACY_FINDING_STATES } from './legacy.ts';
import { tableSpec, type TableSpec } from './spec.ts';

/** The work state a cancelled task has (not a status page value of the spec). */
export const CANCELLED: Work = 'CANCELLED';

/** The members of the model's types (the compiler keeps them equal to the types). */
const WORK_MEMBERS = { PLANNED: true, 'IN PROGRESS': true, BLOCKED: true, COMPLETE: true, CANCELLED: true } satisfies Record<Work, true>;
const RESULT_MEMBERS = { 'NOT RUN': true, PASS: true, FAILED: true, QUALIFIED: true } satisfies Record<Result, true>;
const PROJECT_MEMBERS = {
  krepi: true, kalyx: true, kosmo: true, kyto: true, koine: true, system: true, cas: true, kyma: true, kamp: true, krino: true, kyklo: true, build: true,
} satisfies Record<ProjectId, true>;
const FINDING_STATE_MEMBERS = {
  open: true, absorbed: true, resolved: true, transferred: true, deferred: true, 'awaiting-owner': true, unknown: true,
} satisfies Record<FindingState, true>;
/**
 * The model's state of each 项目状态 value (T16 after the migration, ADR-0079 decision 12); 进行 has none: a row of
 * it takes its state from its 工作状态.
 */
const PROJECT_STATE_OF: Readonly<Record<string, ProjectState | undefined>> = { 进行: undefined, 只建仓: 'repo-only', 归档: 'archived', 冻结: 'frozen' };

export interface Vocab {
  /** 工作状态 values, then CANCELLED. */
  works: readonly Work[];
  /** 验证结果 values. */
  results: readonly Result[];
  /** A leading work state token of a cell. */
  workToken: RegExp;
  /** A leading verification result token of a cell. */
  resultToken: RegExp;
  /** The result a raw cell starts with, backticks around it included. */
  resultLead: RegExp;
  /** 发现状态 column value (upper case) → state: the spec's values. */
  findingStates: Readonly<Record<string, FindingState>>;
  /** The same with the values only the old registers wrote (lib/legacy.ts), for pages read with the old headers. */
  legacyFindingStates: Readonly<Record<string, FindingState>>;
  /** 样件状态 values. */
  sampleStates: ReadonlySet<string>;
  /** 项目状态 values → the model's state; 进行 → undefined (its rows' state is their 工作状态's). */
  projectStates: ReadonlyMap<string, ProjectState | undefined>;
  /** Finding number prefix → project. */
  findingProjects: ReadonlyMap<string, ProjectId>;
  /** Decision number letter → project ('' and the frozen projects' letters: lib/legacy.ts). */
  decisionProjects: ReadonlyMap<string, ProjectId>;
  /** A finding number of the key table (`KD-12`). */
  findingId: RegExp;
  /** A decision number with a letter of the key table (`OD-K12`). */
  decisionId: RegExp;
  /** The keys of shared/ids.ts. */
  ids: IdKeys;
  /** The project keys of the key table that the model's ProjectId has, in the table's order. */
  projects: readonly ProjectId[];
  /** The project keys of the key table that the model's ProjectId does not have (no entity is theirs). */
  untypedProjects: readonly string[];
}

const memo = new WeakMap<TableSpec, Vocab>();
const alt = (xs: readonly string[]) => (xs.length > 0 ? [...xs].sort((a, b) => b.length - a.length || a.localeCompare(b)).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') : '(?!)');
const EMPTY = new Map<never, never>();

function build(spec: TableSpec | undefined): Vocab {
  const works = [...(spec?.enumeration('工作状态') ?? []).filter((v): v is Work => Object.hasOwn(WORK_MEMBERS, v)), CANCELLED];
  const results = (spec?.enumeration('验证结果') ?? []).filter((v): v is Result => Object.hasOwn(RESULT_MEMBERS, v));
  const findingStates: Record<string, FindingState> = {};
  for (const v of spec?.enumeration('发现状态') ?? []) {
    const s = v.toLowerCase();
    if (Object.hasOwn(FINDING_STATE_MEMBERS, s)) findingStates[v.toUpperCase()] = s as FindingState;
  }
  const legacyFindingStates: Record<string, FindingState> = { ...findingStates };
  for (const l of LEGACY_FINDING_STATES) legacyFindingStates[l.value] = l.state;
  const findingProjects = spec?.findingPrefixes() ?? EMPTY;
  const decisionProjects = new Map<string, ProjectId>([
    ...(spec?.decisionLetters() ?? EMPTY),
    ...LEGACY_DECISION_LETTERS.map(l => [l.letter, l.project] as const),
  ]);
  const letters = [...(spec?.decisionLetters().keys() ?? [])];
  return {
    works, results,
    workToken: new RegExp(`^(${alt(works)})(?![A-Za-z_])`),
    resultToken: new RegExp(`^(${alt(results)})(?![A-Za-z_])`),
    resultLead: new RegExp(`^\`?(?:${alt(results)})\`?`),
    findingStates, legacyFindingStates, sampleStates: new Set(spec?.enumeration('样件状态') ?? []),
    projectStates: new Map((spec?.enumeration('项目状态') ?? []).filter(s => Object.hasOwn(PROJECT_STATE_OF, s)).map(s => [s, PROJECT_STATE_OF[s]])),
    findingProjects, decisionProjects,
    findingId: new RegExp(`^(?:${alt([...findingProjects.keys()])})-\\d{2,3}$`),
    decisionId: new RegExp(`^OD-(?:${alt(letters)})\\d{2,3}$`),
    ids: { repos: (spec?.repoKeys ?? []).map(k => k.key), findings: [...findingProjects.keys()], decisions: letters },
    projects: (spec?.projectKeys ?? []).map(p => p.key).filter((k): k is ProjectId => Object.hasOwn(PROJECT_MEMBERS, k)),
    untypedProjects: (spec?.projectKeys ?? []).map(p => p.key).filter(k => !Object.hasOwn(PROJECT_MEMBERS, k)),
  };
}

const none = build(undefined);

/** The vocabulary of `spec` (the run's by default; without one, nothing but CANCELLED). */
export function vocab(spec: TableSpec | undefined = tableSpec()): Vocab {
  if (!spec) return none;
  let v = memo.get(spec);
  if (!v) memo.set(spec, (v = build(spec)));
  return v;
}


/** The projects that are frozen or archived (Project.state), whose numbers are archived namespaces. */
export function archivedProjects(entities: readonly { kind: string; id: string; state?: string }[]): Set<string> {
  return new Set(entities.filter(e => e.kind === 'project' && (e.state === 'frozen' || e.state === 'archived')).map(e => e.id));
}

/**
 * The numbers of the register rows that are entities: findings and decisions (with a letter) of
 * the key table's projects that are not frozen or archived (`archived`).
 */
export function liveIds(archived: ReadonlySet<string>, v: Vocab = vocab()): { finding: RegExp; decision: RegExp } {
  const live = <K>(m: ReadonlyMap<K, ProjectId>) => [...m].filter(([, p]) => !archived.has(p)).map(([k]) => String(k));
  const letters = live(v.decisionProjects).filter(l => l !== '' && v.ids.decisions.includes(l));
  return {
    finding: new RegExp(`^(?:${alt(live(v.findingProjects))})-\\d{2,3}$`),
    decision: new RegExp(`^OD-(?:${alt(letters)})\\d{2,3}$`),
  };
}

/**
 * An archived namespace's number: a finding of a frozen or archived project, or a decision number
 * whose letter (none: System's) is a frozen or archived project's (lib/legacy.ts).
 */
export function archivedId(id: string, archived: ReadonlySet<string>, v: Vocab = vocab()): boolean {
  const d = /^OD-([A-Z]?)\d{2,3}$/.exec(id);
  if (d) return archived.has(v.decisionProjects.get(d[1]) ?? '');
  const f = /^([A-Z]{2})-\d+$/.exec(id);
  return f !== null && archived.has(v.findingProjects.get(f[1]) ?? '');
}

/**
 * A code of `project` (the shapes of its row in the project key table, column 代码的形状; DD-149):
 * anchored when `find` is false, else a global search delimited by ASCII letters and digits. Without
 * shapes (no spec, or "—") it matches nothing.
 */
export function codeShape(project: string, find = false, spec: TableSpec | undefined = tableSpec()): RegExp {
  const shapes = spec?.projectKeys.find(p => p.key === project)?.codeShapes ?? [];
  const any = shapes.length > 0 ? shapes.map(x => `(?:${x})`).join('|') : '(?!)';
  return find ? new RegExp(`(?<![0-9A-Za-z])(?:${any})(?![0-9A-Za-z])`, 'g') : new RegExp(`^(?:${any})$`);
}
