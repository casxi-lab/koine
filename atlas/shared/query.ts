// JSON output of the query command (`npm run query -- <command> <id-or-path> --json`,
// query/main.ts). A run that finds the entity writes one object of the type below for its command
// on standard output: the command, the argument as given and the id it resolved to, then the
// answer. Everything is read from an existing bundle (core.json; backlinks.json for `backlinks`);
// the extractor is not run. Lists keep the bundle's order.
//
// The argument is a koine path or an entity id. A path names the file now at that path, else the
// document or record archived from it (an archived file keeps its original path as its id and
// lives at archive/<id>); this is the site's Atlas.fileAt (src/data/atlas.ts). Any other argument
// is an entity id (EntityId in shared/model.ts). An argument that names nothing writes no JSON:
// the command exits 1 with one line on standard error.
//
// `board` takes project keys, any number of them, in place of the argument (query/board.ts).

import type { Diagnostic, Edge, EdgeKind, Entity, EntityId, EntityKind, Origin, Origins, ProjectId, Work } from './model.ts';

/** The subcommands about one entity. */
export type EntityCommand = 'entity' | 'neighbors' | 'backlinks' | 'diagnostics';
/** The subcommands. */
export type QueryCommand = EntityCommand | 'board';

/** Fields every answer has. */
export interface QueryAnswerBase {
  command: EntityCommand;
  /** The argument as given (an id or a path). */
  input: string;
  /** The id of the entity it names; for a path, the entity the file stands for (an ADR file
   *  gives `ADR-NNNN`, any other file its document or record id). */
  id: EntityId;
}

/** An entity an answer points to: its kind and title are left out when the id is not an entity
 *  of the bundle (a backlink from a document the bundle does not index). */
export interface EntityRef {
  id: EntityId;
  kind?: EntityKind;
  title?: string;
}

/** `entity`: the entity as core.json has it (a document's text is not included). */
export interface EntityAnswer extends QueryAnswerBase {
  command: 'entity';
  entity: Entity;
}

/** Which side of an edge the entity is on: `out` when the edge starts at it, `in` when it ends there. */
export type EdgeDirection = 'out' | 'in';

/** One edge of the entity and the entity at its other end. */
export interface Neighbor {
  direction: EdgeDirection;
  /** The edge as core.json has it. */
  edge: Edge;
  /** `edge.to` for an outgoing edge, `edge.from` for an incoming one. */
  neighbor: EntityRef;
}

/** `neighbors`: the entity's edges in core.json (every kind but `mentions`, which are backlinks). */
export interface NeighborsAnswer extends QueryAnswerBase {
  command: 'neighbors';
  /** `--direction`: `out`, `in`, or `both` (the default). */
  direction: EdgeDirection | 'both';
  /** `--edge`: the edge kinds asked for, as given; empty for every kind. */
  kinds: EdgeKind[];
  /** Outgoing edges first, then incoming ones, each in bundle order. */
  neighbors: Neighbor[];
}

/** One mention of the entity: the document or entity that mentions it, and the line in that
 *  document when the mention is in its text. */
export interface Backlink {
  from: EntityRef;
  line?: number;
}

/** `backlinks`: the entity's entry in backlinks.json (empty when nothing mentions it). */
export interface BacklinksAnswer extends QueryAnswerBase {
  command: 'backlinks';
  backlinks: Backlink[];
}

/**
 * The source that counts as the entity's for `diagnostics`. A document, record or ADR (an entity
 * with the Doc fields) is its whole file, at `path` (where the file is now): every diagnostic on
 * that file counts, with or without a line. Any other entity is the lines of its source,
 * `src.line` to `src.endLine` (just `src.line` without one): a diagnostic counts when it is on the
 * same file and its line is in that range; diagnostics on the file without a line do not.
 */
export interface DiagnosticScope {
  repo: string;
  path: string;
  /** First and last line of the range; both absent for a whole file. */
  line?: number;
  endLine?: number;
}

/** `diagnostics`: the extractor's diagnostics whose source lies in the entity's scope. */
export interface DiagnosticsAnswer extends QueryAnswerBase {
  command: 'diagnostics';
  /** Absent when the entity has no source (PRs, commits, tags): then no diagnostic is its. */
  scope?: DiagnosticScope;
  /** `--level`: the levels asked for, as given; empty for every level. */
  levels: Diagnostic['level'][];
  /** `--code`: the codes asked for, as given; empty for every code. */
  codes: string[];
  /** In core.json order. */
  diagnostics: Diagnostic[];
}

/** The JSON object a successful query about an entity writes. */
export type QueryAnswer = EntityAnswer | NeighborsAnswer | BacklinksAnswer | DiagnosticsAnswer;

/** A value and where it comes from (Origin): null when the source gives none. `seq`: the ledger event it rests on. */
export interface Sourced<T> { value: T | null; source: Origin; seq?: number }

/** `--class`: the four classes of the board. */
export type BoardClass = 'versions' | 'slots' | 'findings' | 'decisions';

/** One project of the board: its current version's stage, and the classes asked for. */
export interface BoardProject {
  project: ProjectId;
  /** The ledger effectivity table says 台账. */
  switched: boolean;
  stage: string;
  /** Project.currentVersion. */
  version?: Sourced<EntityId>;
  /** N (Version.activeSlots, else the stage's initial value, `derived`) and the stage's tasks that are not cancelled: Task.work, Task.active, what the task waits for. */
  slots?: { count: Sourced<number>; tasks: { id: EntityId; work: Sourced<Work>; slot: Sourced<boolean>; wait: Sourced<{ reason: string; on?: string; until?: string }> }[] };
  /** Finding.state and Finding.ownerTasks of the findings the export has a row of; of a project not switched, of those on its current status page. */
  findings?: { id: EntityId; state: Sourced<string>; tasks: Sourced<EntityId[]> }[];
  /** OwnerDecision.state, .tasks, who answered it (`decision.answer`), and .decidedBy, the ADRs and records it is recorded in; of the same range. */
  decisions?: { id: EntityId; state: Sourced<string>; tasks: Sourced<EntityId[]>; answeredBy: Sourced<string>; recordedIn: Sourced<EntityId[]> }[];
  /** The project's other findings and decisions in the bundle, which are not listed. */
  outside: { findings: number; decisions: number };
  /** The values above by origin; a null and an empty list count too. */
  sources: Record<Origin, number>;
}

/** `board`: the switched projects first. */
export interface BoardAnswer {
  command: 'board';
  /** `--class`, as given; empty for the four. */
  classes: BoardClass[];
  /** The commits read: koine's, and the ledger branch's with the last seq. */
  bundle: { koine: string; ledger?: string; seq?: number };
  projects: BoardProject[];
  /**
   * The switched projects listed: their values read by wording, and the calls of the old reading the bundle was made with,
   * for a reason outside D3 (shared/origins.ts D3_REASONS) and for a project rolled back.
   */
  switched: { old: number; oldCallsOutsideD3: number; oldCallsRolledBack: number };
  /** The others listed: their values read by wording, and the calls for them. */
  notSwitched: { project: ProjectId; old: number; oldCalls: number }[];
  /** Core.origins.old. */
  oldCalls: Origins['old'];
}
