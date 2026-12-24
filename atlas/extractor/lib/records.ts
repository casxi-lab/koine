// What the readers of history records share (progress/history/**): the types of a parsed record, the record kinds of the
// model, a record's place by its path, and the values of front matter keys that are references (`artifacts`, `context`,
// `reviews`). Nothing here reads a record's prose: the head reader is sources/records.ts, the reader of records without
// front matter is old-reading/records.ts.

import { posix } from 'node:path';
import type { Artifact, ContextEntry, Day, Diagnostic, EntityId, HistoryRecord, ProjectId, RecordKind, RecordReview } from '../../shared/model.ts';
import type { OldReading } from '../old-reading/index.ts';
import type { PathSet } from './history.ts';
import type { MetadataRules } from './metadata.ts';
import { projectNames } from './projects.ts';
import { vocab } from './vocab.ts';
import { BUILD } from './context.ts';
import { originalPath } from './archive.ts';
import { normRepo } from '../../shared/ids.ts';

// ---- types ----

export type Confidence = HistoryRecord['confidence'];

export type RecordField =
  | 'kind' | 'date' | 'task' | 'tasks' | 'batch' | 'criteria' | 'progress' | 'closes' | 'prs' | 'merges'
  | 'artifacts' | 'adrs' | 'findings' | 'resolves' | 'baseline' | 'denominators'
  | 'projects' | 'tag' | 'commit' | 'sample' | 'event';

/** Facts about a record that HistoryRecord has no field for (see model_requests). */
export interface RecordExtra {
  /** Date in the file name (absent for the undated ledgers). */
  fileDay?: Day;
  /** File name without the date and `.md`. */
  slug?: string;
  /** First clause of the `性质` / `类型` header bullet (plain text, shown as written). */
  nature?: string;
  /** Line of the TS-09 criteria line; what the record ticks is its front matter's (`criteria_checked`, `criteria_unchecked`). */
  criteriaLine?: number;
  criteriaState?: 'checked' | 'unchecked' | 'unchecked-uncounted';
  /** founding / instantiation: projects founded or instantiated. */
  projects?: ProjectId[];
  /** checkpoint: `<repo>@<tag>` and the tagged commit. */
  tag?: string;
  commit?: EntityId;
  /** sample: the model as written and the event. */
  sample?: string;
  event?: 'ordered' | 'arrived' | 'unboxed';
  /** casxi-build commit that added the file (full SHA; also set for direct commits without a PR). */
  addedCommit?: string;
  /** The old reading (a record without front matter): criteria ticks stated outside the TS-09 criteria line (see `StatedTick`). */
  ticks?: StatedTick[];
  /** The old reading: a record about several tasks, the task of the section that registers each finding. */
  findingTasks?: Record<EntityId, EntityId>;
  /** The old reading: the casxi-build PR that adds the record carries its work ("本 PR 中的 ADR-0038"); see `attachRecordGit`. */
  selfPr?: true;
  /** The entries of the front matter `context` key (start records). */
  context?: ContextEntry[];
}

/**
 * A criteria tick stated outside the TS-09 criteria line of a record without front matter:
 * - 'section-line': a tick line under a task's heading of a record about several tasks
 *   ("## krepi/0.1/F01/T00" … "ADR PR 勾选：D3、D4、D5。"), or another tick line of the record (high);
 * - 'start-results': a start record's "开工时已取得的结果" items ("- **D2**：…") (medium);
 * - 'line-note': "（D2–D5 已在开工记录中取得）", "D2–D5 在开工时已取得": ticked in the task's start
 *   record, as this record says (`in: 'start'`) (medium);
 * - 'close-summary': a closing record's "（D1–D6 均已勾选）", "D1–D4 至此全部勾选" (low; the join uses
 *   it only for criteria no other record ticks).
 */
export interface StatedTick {
  task: EntityId;
  keys: string[];
  line: number;
  /** Where the tick was made: in this record, or in the task's start record (as this record says). */
  in: 'this' | 'start';
  from: 'section-line' | 'start-results' | 'line-note' | 'close-summary';
  confidence: Confidence;
}

export interface ParsedRecord extends HistoryRecord {
  extra: RecordExtra;
  fieldConfidence: Partial<Record<RecordField, Confidence>>;
}

export interface RecordOptions {
  /** casxi-build paths at the commit (artifact repository detection). */
  paths?: PathSet;
  /** Git-derived hints for the repository of PR numbers (see `prHints`). */
  prs?: PrHints;
  /** Component repositories at their heads (relative artifact paths; see `RecordReader.resolvePaths`). */
  trees?: Readonly<Record<string, RepoTree>>;
  /** The front matter kinds and enumerated values (lib/metadata.ts); without them the model's kinds are read and no `event`. */
  rules?: MetadataRules;
  /**
   * Whether a record without front matter may be read by its text (old-reading/permit.ts) at the commit read;
   * without it, that of a commit before every switch.
   */
  old?: OldReading;
}

/** The files and directories of a repository at one commit. */
export interface RepoTree {
  /** A file path, or a directory with or without the trailing `/`. */
  has(path: string): boolean;
  /** Names at the top level. */
  roots: PathSet;
}

/** A RepoTree of file paths (directories are their prefixes). */
export function repoTree(files: Iterable<string>): RepoTree {
  const set = new Set<string>();
  const dirs = new Set<string>();
  const roots = new Set<string>();
  for (const f of files) {
    set.add(f);
    const parts = f.split('/');
    roots.add(parts[0]);
    for (let i = 1; i < parts.length; i++) dirs.add(`${parts.slice(0, i).join('/')}/`);
  }
  return { has: p => (p.endsWith('/') ? dirs.has(p) : set.has(p) || dirs.has(`${p}/`)), roots };
}

/**
 * A path a record's criterion text names without saying the work made it ("三仓共用同一份
 * `xtask/src/workflows.rs`", "内核工作区 `kernel/`"), or a top-level directory: an artifact once git
 * shows that one of the record's own merges changed it (`confirmCandidates`).
 */
export interface ArtifactCandidate {
  path: string;
  /** The repository the clause names, else the record's component. */
  repos: string[];
  /** "三仓", "各仓": the same path in every repository the record merged into. */
  everyRepo?: true;
  line: number;
}

/**
 * Hints for PR numbers whose repository the text does not settle. `buildFloor`: the lowest
 * casxi-build PR that added a record to the record's directory; a bare `#N` below it in a component
 * record is the component's PR (casxi-build numbers had passed it before the project started).
 * `maxMerged`: the highest merged PR per repository; a component PR far beyond it (more than
 * twice + 10) that is at or above the floor is a casxi-build PR written with the session's name
 * ("kalyx #321" for the kalyx session's casxi-build PR).
 */
export interface PrHints {
  buildFloor?: number;
  maxMerged?: Readonly<Record<string, number>>;
}

export interface RecordResult {
  /** Undefined when `path` is not a history record. */
  record?: ParsedRecord;
  diagnostics: Diagnostic[];
  /** Paths only git can confirm as artifacts (see ArtifactCandidate). */
  candidates?: ArtifactCandidate[];
}

/**
 * The members of the model's RecordKind (the compiler keeps them equal to the type): the kinds a
 * record can be read as. Which kinds front matter may name is the page's (MetadataRules.recordKinds,
 * docs/governance/metadata.md T22), each of them a member here (tests/records/records.test.ts).
 */
const RECORD_KIND_MEMBERS = {
  start: true, batch: true, close: true, stop: true, decision: true, 'plan-change': true, single: true, 'owner-pause': true, founding: true,
  instantiation: true, checkpoint: true, sample: true, maintenance: true, review: true, reply: true, directive: true, step: true,
  integration: true, ledger: true, evidence: true,
} satisfies Record<RecordKind, true>;
export const KIND_SET = new Set<string>(Object.keys(RECORD_KIND_MEMBERS));
/** Kinds the extractor derives itself (a ledger page, an evidence file); never front matter values. */
export const DERIVED_KINDS = new Set<RecordKind>(['ledger', 'evidence']);

// ---- paths ----

export const HISTORY_PATH = /^progress\/history\/(?:([^/]+)\/)?([^/]+)\.md$/;
const DATED = /^(\d{4}-\d{2}-\d{2})-([a-z0-9][a-z0-9.-]*)$/;
/** The directories of the records of the new writing: the staged projects' (the founded ones and kyma, lib/projects.ts). */
export const isNewDir = (dir: string) => projectNames().staged.includes(dir);
export const LEGACY_DIRS = new Set(['system', 'cas']);
/** Whether `name` is a repository key PR and commit ids may name (the spec's repository key table). */
export const isRepoKey = (name: string) => vocab().ids.repos.includes(name);
/** The projects whose repository key is not their project key (koine is casxi-build transferred, ADR-0054). */
const PROJECT_REPO_ALIAS: Readonly<Record<string, string>> = { koine: BUILD, system: 'casxi-system', cas: 'casxi-cas', build: BUILD };
/** The repository of a project of the key table (lib/projects.ts): the repository key of its name but PROJECT_REPO_ALIAS. */
export const projectRepo = (project: string): string | undefined =>
  (projectNames().all.includes(project) ? PROJECT_REPO_ALIAS[project] ?? project : undefined);

export interface RecordPath {
  dir: string;              // '' for progress/history/linear.md
  name: string;             // file name without .md
  fileDay?: Day;
  slug?: string;
  project: ProjectId;
}

/** Directory, name and project of a history record's path (by its original path, lib/archive.ts). */
export function recordPathInfo(path: string): RecordPath | undefined {
  const m = HISTORY_PATH.exec(originalPath(path));
  if (!m) return undefined;
  const dir = m[1] ?? '';
  const name = m[2];
  const d = DATED.exec(name);
  const project: ProjectId = isNewDir(dir) || LEGACY_DIRS.has(dir) ? dir : 'build';
  return { dir, name, project, ...(d ? { fileDay: d[1], slug: d[2] } : {}) };
}
export const uniq = <T>(xs: T[]): T[] => [...new Set(xs)];

/** One item of `reviews` (ADR-0081 decision 16) when it has the item's shape, else undefined; `repo` names `koine` `casxi-build`. */
export function review(x: unknown, repo: (s: string) => string): RecordReview | undefined {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const v = x as Record<string, unknown>;
  const str = (k: string) => (typeof v[k] === 'string' ? v[k] as string : undefined);
  if (typeof v.round !== 'number' || !Number.isInteger(v.round) || !str('role') || !str('verdict') || !str('sha256')) return undefined;
  return {
    round: v.round, role: str('role')!,
    ...(str('lens') ? { lens: str('lens')! } : {}),
    ...(str('commit') ? { commit: repo(str('commit')!) } : {}),
    ...(str('draft_sha256') ? { draftSha256: str('draft_sha256')! } : {}),
    verdict: str('verdict')!, sha256: str('sha256')!,
    ...(str('pr') ? { pr: repo(str('pr')!) } : {}),
  };
}

/** Role of an artifact by its path (an archived file's by its original path, lib/archive.ts). */
export function roleOf(at: string): { role?: string } {
  const path = originalPath(at);
  if (path.startsWith('docs/proposals/')) return { role: 'proposal' };
  if (path.startsWith('progress/data/')) return { role: 'data' };
  if (path.startsWith('docs/decisions/')) return { role: 'ADR' };
  const base = posix.basename(path);
  if (base === 'contract.md') return { role: 'contract' };
  if (base === 'requirements.md') return { role: 'requirements' };
  return {};
}

/** `krepi@dc973a0:docs/x.md`, `krepi:docs/x.md` or a casxi-build path → Artifact. */
export function parseArtifactRef(s: string): Artifact {
  const a = /^([a-z][a-z-]*)@([0-9a-f]{7,40}):(.+)$/.exec(s);
  if (a) return { repo: normRepo(a[1]), sha: a[2], path: a[3], ...roleOf(a[3]) };
  const b = /^([a-z][a-z-]*):(.+)$/.exec(s);
  if (b) return { repo: normRepo(b[1]), path: b[2], ...roleOf(b[2]) };
  return { repo: BUILD, path: s, ...roleOf(s) };
}

// ---- context entries ----

const OTHER_REPOSITORY = /^([a-z][a-z0-9-]*)@([0-9a-f]{7,40}):(.+)$/;
/** The lines an entry names at the end of its path (scripts/check_metadata.py CONTEXT_LINES). */
const CONTEXT_LINES = /:(\d+)(?:[-–](\d+))?$/;

/**
 * Split a `context` entry as written (docs/governance/metadata.md, 上下文条目): the repository (koine is
 * `casxi-build`, also when written `koine@<commit>:<path>`), the commit the entry names, the path
 * without a leading `./` (which the check lets through: `./plans/koine.md` is `plans/koine.md`), and
 * the anchor or the lines (ADR-0070 decision 4). The lines are a `:<line>` or `:<first>–<last>`
 * (`-` too) at the end of an entry without an anchor, the first at least 1 and the last not before
 * it, as the check reads them; anything else stays in the path.
 */
export function parseContextEntry(entry: string): ContextEntry {
  const hash = entry.indexOf('#');
  let target = hash < 0 ? entry : entry.slice(0, hash);
  let lines: { line: number; endLine: number } | undefined;
  const l = hash < 0 ? CONTEXT_LINES.exec(target) : null;
  if (l) {
    const line = Number(l[1]), endLine = Number(l[2] ?? l[1]);
    if (line >= 1 && endLine >= line) {
      lines = { line, endLine };
      target = target.slice(0, l.index);
    }
  }
  const m = OTHER_REPOSITORY.exec(target);
  const bare = (path: string) => path.replace(/^(?:\.\/)+/, '');
  return {
    entry,
    ...(m ? { repo: normRepo(m[1]), rev: m[2], path: bare(m[3]) } : { repo: BUILD, path: bare(target) }),
    ...(hash < 0 ? {} : { anchor: entry.slice(hash + 1) }),
    ...lines,
  };
}
