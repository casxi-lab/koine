// Roadmap model: which cards (versions, frozen predecessors, repository-only projects) are drawn,
// how they are split into rank units (checkpoint segments), which relations become edges, and
// the rank of every unit. Pure functions over the Atlas; the layout is deterministic.
//
// Rank semantics (docs/design.md §4, oldviz §5): vertical position is dependency order, never a
// schedule. Constraints:
// - frozen predecessors sit on rank 0; everything else starts at rank 1;
// - `pairs` endpoints share a rank (union-find);
// - rank(prerequisite) < rank(dependent) for `version-prereq`, `locks`, task-level criterion
//   prerequisites read from tables (`structured`), and `sequence` (earlier < later);
// - criterion prerequisites inferred from prose only (`structured: false`) never rank: they are
//   drawn apart, in the 引用 group (hidden by default), because a mention in running text is
//   often not a prerequisite at all (conditional inputs, records, the reverse direction);
// - version-level timing clauses (`Edge.timing`: "X 期间", "X 后段", "X 门前后") say when a
//   version runs, not what it waits for: drawn (dashed, 时点) but never ranked; 后段 and 门前后
//   attach to the other version's last checkpoint;
// - checkpoint segments of one version are in tag order;
// - milestone segments (data-plans-3): an instantiated version without checkpoint segments whose
//   single block sits in a cycle of rank constraints (kyto 0.1: krepi dev.1 waits on its H00 while
//   its E00 waits on krepi v0.1.0) is split by milestone. A probe pass ranks each milestone on its
//   own (cross-project constraints, the version's own acceptance dependencies between milestones;
//   milestones that wait on each other share a rank), then milestones of equal rank form one
//   segment and the segments are laid out in that order like checkpoint segments;
// - floating versions (kosmo 编程与证明版 / 结构化数学版) are not ordered against each other, only
//   against the fixed versions around them;
// - target-scope prerequisites (`Edge.targetScope`: plans/<p>-target-scope.md 前提 cells and the krepi
//   跨项目条目 table, planned intent between versions not yet instantiated) are drawn in their own
//   group (目标全集前提, 示意) and do not rank unless the 目标全集前提参与排序 option is on
//   (`scopeRank`; then they are the weakest constraints, dropped first in a cycle). A drawn one
//   that runs against the ranks (its prerequisite not above the waiting side) is flagged `against`;
// - supply rows (`Edge.supplies`, kosmo 0.1 跨项目时点) and target-scope mentions are 引用: never rank;
// - longest-path layering; a cycle drops its weakest constraint and is reported.
//
// Endpoint resolution into checkpoint segments: a task or criterion attaches to its task's
// checkpoint; a checkpoint to itself. A version- or milestone-level endpoint uses the minimal
// reading — the dependent's latest segment and the prerequisite's earliest segment — because
// version-level cells say "期间", "后段", "main 为绿" rather than "after the release". A
// target-scope item attaches to the milestones or tasks that instantiate it when they are drawn,
// else to its versions: the waiting item at its last version, the prerequisite at its first (the
// same reading as the bundle's version summaries).

import { ACTIVE_PROJECTS, PROJECT, repositoryLane } from '@shared/config';
import type { Edge, EdgeKind, Entity, EntityId, Project, ProjectId, SourceRef, Stage, Version } from '@shared/model';
import type { Atlas } from '@/data';

export type EdgeGroup = 'seq' | 'pair' | 'prereq' | 'lock' | 'crit' | 'scope' | 'handoff' | 'ref';

export const EDGE_GROUPS: EdgeGroup[] = ['seq', 'pair', 'prereq', 'lock', 'crit', 'scope', 'handoff', 'ref'];
export const DEFAULT_GROUPS: EdgeGroup[] = ['seq', 'pair', 'prereq', 'lock', 'crit', 'scope'];

export const GROUP_LABEL: Record<EdgeGroup, string> = {
  seq: '同项目先后',
  pair: '配对',
  prereq: '版本前提',
  lock: '锁定',
  crit: '判据级前提',
  scope: '目标全集前提',
  handoff: '移交与承接',
  ref: '引用',
};

export const GROUP_HINT: Record<EdgeGroup, string> = {
  seq: '版本表的行序；冻结项目接到后继的首个版本',
  pair: '版本表写明配对，两端同层',
  prereq: '版本表或跨项目时点表写明的前提，箭头指向等待的一方；「期间」「后段」「门前后」只说时点（虚线），不参与排序',
  lock: 'krepi 以 submodule 锁定 kalyx 的标签',
  crit: '表格写明的任务判据等另一项目的任务，按检查点汇总，线宽表示条数；参与排序',
  scope: '目标全集文档写明的远期条目之间的前提（计划意图）：等待的条目接在它的最后一个版本，前提接在它的第一个版本；示意，不参与排序',
  handoff: '不含列交给另一项目的工作（承接同理），箭头指向接手的一方',
  ref: '任务行中对另一项目的其他提及、只在正文中写到的判据级前提、消费方表的供给与目标全集中的引用；不参与排序',
};

/** The bundle edge is a criterion prerequisite inferred from prose only (drawn in 引用, never ranks). */
export const isProseCriterion = (e: Pick<Edge, 'kind' | 'structured'>) => e.kind === 'criterion-prereq' && !e.structured;

const GROUP_OF: Partial<Record<EdgeKind, EdgeGroup>> = {
  sequence: 'seq',
  pairs: 'pair',
  'version-prereq': 'prereq',
  locks: 'lock',
  'criterion-prereq': 'crit',
  handoff: 'handoff',
  'takes-over': 'handoff',
  'cross-ref': 'ref',
};

type Variant = 'prose' | 'scope' | 'supplies';

const KIND_WORD: Partial<Record<EdgeKind | `${EdgeKind}~${Variant}`, string>> = {
  'version-prereq': '版本前提',
  locks: '锁定',
  'criterion-prereq': '判据级前提',
  // criterion-prereq in the 引用 group (prose only)
  'criterion-prereq~prose': '正文提及的判据级前提',
  'version-prereq~scope': '目标全集前提',
  'cross-ref~scope': '目标全集引用',
  'cross-ref~supplies': '供给',
  handoff: '移交',
  'takes-over': '承接',
  'cross-ref': '引用',
};

export interface RoadmapOptions {
  /** Show versions without a stage plan. */
  future: boolean;
  /** Show frozen / archived predecessor projects. */
  frozen: boolean;
  /** Show repository-only projects (ADR-0029). */
  repos: boolean;
  /** Split instantiated versions into checkpoint segments. */
  segments: boolean;
  /** Let target-scope prerequisites rank (weakest constraints). Off by default: they are planned
   *  intent between versions not yet instantiated, drawn as 示意. */
  scopeRank?: boolean;
}

export const DEFAULT_OPTIONS: RoadmapOptions = { future: true, frozen: true, repos: false, segments: true, scopeRank: false };

export type CardKind = 'version' | 'frozen' | 'repo';

export interface RoadCard {
  id: string;                 // version id, or project id for frozen / repo-only cards
  kind: CardKind;
  project: ProjectId;
  /** Lane key (shared/config lane: frozen predecessors share their successor's lane). */
  lane: number;
  order: number;
  units: string[];            // rank units, top to bottom
  version?: Version;
  projectEntity?: Project;
  floating: boolean;
  /** No cross-project constraint touches the card: its rank is illustrative (示意). */
  illustrative: boolean;
  /** Cards this one both waits on and is waited on by (ranking relations both ways, e.g. kyto 0.1
   *  and krepi 0.1); with segments on, such a card without checkpoints is split by milestone. */
  twoWay?: string[];
  firstRank: number;
  lastRank: number;
}

export interface Unit {
  id: string;                 // checkpoint id for segments, milestone id(s) for milestone segments, else the card id
  card: string;
  index: number;              // position within the card
  checkpoint?: EntityId;
  /** Milestone segment: its milestones in plan order. */
  milestones?: EntityId[];
  rank: number;
  /** Drawn cross-card constraints that hold the unit on its rank (their prerequisite sits on the
   *  rank just above): why a segment is below the previous one of its card. */
  heldBy?: RoadEdge[];
}

export interface RoadEdge {
  id: string;
  group: EdgeGroup;
  kind: EdgeKind;
  /** Tail: prerequisite, earlier version, or the side that hands work over. */
  from: string;
  /** Head: dependent, later version, or the side that receives. */
  to: string;
  fromCard: string;
  toCard: string;
  items: Edge[];
  count: number;
  structured: number;
  /** Short display label ("判据级前提 ×13（表格 4）", "配对", the cell text for single edges). */
  label: string;
  /** Underlying label when all items share one (the table cell / prose clause). */
  text?: string;
  /** Takes part in ranking (before cycle breaking). */
  constrains: boolean;
  /** Set when the constraint was dropped to break a cycle. */
  dropped?: string;
  /** Sequence edge between two floating versions (次序浮动). */
  floating?: boolean;
  cross: boolean;
  /** Display number of cross-project edges (1-based). */
  number?: number;
  src?: SourceRef;
  /** Criterion prerequisites inferred from prose only (group 引用; never ranks). */
  prose?: boolean;
  /** Version-level timing clause (期间 / 后段 / 门前后): drawn, never ranked. */
  timing?: Edge['timing'];
  /** Target-scope relation (group 目标全集前提, or a target-scope mention in 引用): 示意. */
  scope?: boolean;
  /** Supply rows of a 消费方 table (引用): from the supplier to the consumer. */
  supplies?: boolean;
  /** A drawn prerequisite that does not rank and runs against the ranks: its prerequisite is not
   *  above the waiting side (target-scope prerequisites; the owner decides whether they rank). */
  against?: boolean;
}

export interface DroppedConstraint {
  key: string;
  edge?: RoadEdge;
  from: string;
  to: string;
  reason: string;
  /** The other constraints of the cycle (edges when they are drawn relations). */
  cycle: { key: string; edge?: RoadEdge; from: string; to: string }[];
}

export interface StageTrack {
  stage: Stage;
  cards: string[];
  /** Rank ranges [first, last] of each member card. */
  spans: [number, number][];
  min: number;
  max: number;
}

export interface LaneInfo {
  lane: number;
  /** Project that names the lane (the active project, or "repo" for the repository-only lane). */
  project?: ProjectId;
  label: string;
  role: string;
}

export interface RoadmapModel {
  options: RoadmapOptions;
  cards: RoadCard[];
  cardById: Map<string, RoadCard>;
  units: Map<string, Unit>;
  edges: RoadEdge[];
  edgeById: Map<string, RoadEdge>;
  lanes: LaneInfo[];
  rankCount: number;
  dropped: DroppedConstraint[];
  stages: StageTrack[];
  /** Cards by id of the entity a bundle edge may name (version, checkpoint, project). */
  cardOfEntity: Map<EntityId, string>;
  /** Segment unit of a checkpoint or milestone of a segmented card. */
  unitOfEntity: Map<EntityId, string>;
}

/** How a card is split into milestone segments: `free` (probe pass: one unit per milestone, not
 *  ordered against each other) or ordered groups (final pass). */
type MilestoneSplit = Map<string, { free: boolean; groups: EntityId[][] }>;

// ------------------------------------------------------------------------------------------------

const isFrozenProject = (p: Project) => p.state === 'frozen' || p.state === 'archived';
function laneOf(project: ProjectId): number {
  return PROJECT[project]?.lane ?? repositoryLane();
}

function cmp(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Build the roadmap model for the given options. */
export function buildRoadmap(atlas: Atlas, options: RoadmapOptions): RoadmapModel {
  const whole = buildPass(atlas, options, new Map());
  if (!options.segments) return whole;
  // Milestone segments for unsegmented versions caught in a cycle of rank constraints.
  const inCycle = new Set<string>();
  for (const d of whole.dropped) {
    if (!d.cycle.length) continue;
    for (const u of [d.from, d.to, ...d.cycle.flatMap(c => [c.from, c.to])]) inCycle.add(whole.units.get(u)!.card);
  }
  const paired = new Set(whole.edges.filter(e => e.group === 'pair').flatMap(e => [e.fromCard, e.toCard]));
  const candidates = whole.cards.filter(
    c => inCycle.has(c.id) && c.kind === 'version' && c.version!.instantiated && c.units.length === 1 && c.version!.milestones.length >= 2 && !paired.has(c.id),
  );
  if (!candidates.length) return whole;
  const probe = buildPass(atlas, options, new Map(candidates.map(c => [c.id, { free: true, groups: c.version!.milestones.map(m => [m]) }])));
  const split: MilestoneSplit = new Map();
  for (const c of candidates) {
    const byRank = new Map<number, EntityId[]>();
    for (const m of c.version!.milestones) {
      const r = probe.units.get(m)?.rank ?? 0;
      (byRank.get(r) ?? byRank.set(r, []).get(r)!).push(m);
    }
    const groups = [...byRank.entries()].sort((a, b) => a[0] - b[0]).map(([, ms]) => ms);
    if (groups.length >= 2) split.set(c.id, { free: false, groups });
  }
  return split.size ? buildPass(atlas, options, split) : whole;
}

function buildPass(atlas: Atlas, options: RoadmapOptions, split: MilestoneSplit): RoadmapModel {
  // ---- cards and units -------------------------------------------------------------------------
  const cards: RoadCard[] = [];
  const units = new Map<string, Unit>();
  const cardOfEntity = new Map<EntityId, string>();

  const projects = atlas.ofKind('project');
  for (const p of projects) {
    if (isFrozenProject(p)) {
      if (!options.frozen) continue;
      cards.push(newCard(p.id, 'frozen', p.project, laneOf(p.successor ?? p.project), -1, { projectEntity: p }));
    } else if (p.state === 'repo-only') {
      if (!options.repos) continue;
      cards.push(newCard(p.id, 'repo', p.project, repositoryLane(), 0, { projectEntity: p }));
    }
  }
  for (const v of atlas.ofKind('version')) {
    if (!ACTIVE_PROJECTS.includes(v.project)) continue;
    if (!v.instantiated && !options.future) continue;
    cards.push(newCard(v.id, 'version', v.project, laneOf(v.project), v.order, { version: v, floating: !!v.floating }));
  }
  cards.sort((a, b) => a.lane - b.lane || a.order - b.order || cmp(a.id, b.id));

  const unitOfEntity = new Map<EntityId, string>();
  for (const c of cards) {
    const v = c.version;
    const segmented = !!v && options.segments && v.checkpoints.length >= 2;
    const msSplit = split.get(c.id);
    if (msSplit) {
      msSplit.groups.forEach((ms, i) => {
        const id = ms.join('+');
        units.set(id, { id, card: c.id, index: i, milestones: ms, rank: 0 });
        c.units.push(id);
        for (const m of ms) {
          unitOfEntity.set(m, id);
          cardOfEntity.set(m, c.id);
        }
      });
      for (const cp of v?.checkpoints ?? []) cardOfEntity.set(cp, c.id);
    } else if (segmented) {
      v!.checkpoints.forEach((cp, i) => {
        units.set(cp, { id: cp, card: c.id, index: i, checkpoint: cp, rank: 0 });
        c.units.push(cp);
        cardOfEntity.set(cp, c.id);
        unitOfEntity.set(cp, cp);
      });
    } else {
      units.set(c.id, { id: c.id, card: c.id, index: 0, checkpoint: v?.checkpoints.length === 1 ? v.checkpoints[0] : undefined, rank: 0 });
      c.units.push(c.id);
      for (const cp of v?.checkpoints ?? []) cardOfEntity.set(cp, c.id);
    }
    cardOfEntity.set(c.id, c.id);
  }
  const cardById = new Map(cards.map(c => [c.id, c]));

  // ---- endpoint resolution ---------------------------------------------------------------------
  type Role = 'first' | 'last';
  const unitOfCard = (cardId: string, role: Role) => {
    const c = cardById.get(cardId);
    if (!c) return undefined;
    return role === 'first' ? c.units[0] : c.units[c.units.length - 1];
  };
  const resolve = (id: EntityId, role: Role): string | undefined => {
    const e: Entity | undefined = atlas.get(id);
    if (!e) return undefined;
    switch (e.kind) {
      case 'project':
        return cardById.has(e.id) ? e.id : undefined;
      case 'version':
        return unitOfCard(e.id, role);
      case 'checkpoint':
        if (units.has(e.id)) return e.id;
        return cardById.has(e.version) ? unitOfCard(e.version, role) : undefined;
      case 'task':
      case 'criterion': {
        const task = e.kind === 'task' ? e : atlas.getAs(e.task, 'task');
        if (!task) return undefined;
        if (task.checkpoint && units.has(task.checkpoint)) return task.checkpoint;
        const ms = unitOfEntity.get(task.milestone);
        if (ms && units.has(ms)) return ms;
        return unitOfCard(task.version, role);
      }
      case 'milestone': {
        const ms = unitOfEntity.get(e.id);
        if (ms && units.has(ms)) return ms;
        const c = cardById.get(e.version);
        if (!c) return undefined;
        if (c.units.length < 2) return c.units[0];
        const idx = e.tasks
          .map(t => atlas.getAs(t, 'task')?.checkpoint)
          .map(cp => (cp ? c.units.indexOf(cp) : -1))
          .filter(i => i >= 0);
        if (!idx.length) return unitOfCard(c.id, role);
        return c.units[role === 'first' ? Math.min(...idx) : Math.max(...idx)];
      }
      case 'scope-item': {
        // The milestones / tasks that instantiate it, when drawn; else its first or last version.
        const inst = (e.instantiatedAs ?? [])
          .filter(x => atlas.get(x)?.kind !== 'scope-item')
          .map(x => resolve(x, role))
          .filter((u): u is string => !!u)
          .map(u => units.get(u)!)
          .sort((a, b) => cardById.get(a.card)!.order - cardById.get(b.card)!.order || a.index - b.index);
        if (inst.length) return (role === 'first' ? inst[0] : inst[inst.length - 1]).id;
        const versions = (e.versions?.length ? e.versions : e.version ? [e.version] : [])
          .map(v => cardById.get(v))
          .filter((c): c is RoadCard => !!c)
          .sort((a, b) => a.order - b.order);
        if (!versions.length) return undefined;
        return unitOfCard((role === 'first' ? versions[0] : versions[versions.length - 1]).id, role);
      }
      default:
        return undefined;
    }
  };

  // ---- edges -----------------------------------------------------------------------------------
  interface Acc { group: EdgeGroup; kind: EdgeKind; variant?: Variant; timing?: Edge['timing']; from: string; to: string; items: Edge[] }
  const acc = new Map<string, Acc>();
  for (const e of atlas.core.edges) {
    if (e.aggregate) continue; // re-aggregated below at segment level
    const variant: Variant | undefined = isProseCriterion(e) ? 'prose' : e.targetScope ? 'scope' : e.supplies ? 'supplies' : undefined;
    const group = variant === 'prose' || variant === 'supplies' ? 'ref' : variant === 'scope' && e.kind === 'version-prereq' ? 'scope' : GROUP_OF[e.kind];
    if (!group) continue;
    let tail: string | undefined;
    let head: string | undefined;
    switch (e.kind) {
      case 'sequence':
        tail = resolve(e.from, 'last');
        head = resolve(e.to, 'first');
        break;
      case 'pairs':
        tail = resolve(e.to, 'first');
        head = resolve(e.from, 'first');
        break;
      case 'handoff':
        tail = resolve(e.from, 'first');
        head = resolve(e.to, 'last');
        break;
      case 'takes-over':
        tail = resolve(e.to, 'first');
        head = resolve(e.from, 'last');
        break;
      default:
        if (e.supplies) {
          // A 消费方 table row (kosmo 0.1 跨项目时点): `from` supplies `to`; the arrow points to the consumer.
          tail = resolve(e.from, 'first');
          head = resolve(e.to, 'last');
          break;
        }
        // version-prereq, locks, criterion-prereq, cross-ref: `from` waits on (or names) `to`.
        // A timing clause about the later part or the gate of `to` attaches to its last segment.
        tail = resolve(e.to, e.timing === 'late' || e.timing === 'around' ? 'last' : 'first');
        head = resolve(e.from, 'last');
    }
    if (!tail || !head) continue;
    const tc = units.get(tail)!.card;
    const hc = units.get(head)!.card;
    if (tc === hc) continue;
    const crossProject = cardById.get(tc)!.project !== cardById.get(hc)!.project;
    // Same-project relations other than the version sequence belong to the dependency graph.
    if (!crossProject && group !== 'seq') continue;
    const timing = e.kind === 'version-prereq' ? e.timing : undefined;
    const key = `${e.kind}${variant ? `~${variant}` : ''}${timing ? `~${timing}` : ''}:${tail}>${head}`;
    let a = acc.get(key);
    if (!a) acc.set(key, (a = { group, kind: e.kind, variant, timing, from: tail, to: head, items: [] }));
    a.items.push(e);
  }

  const edges: RoadEdge[] = [];
  for (const [key, a] of acc) {
    const count = a.items.length;
    const structured = a.items.filter(i => i.structured).length;
    const texts = [...new Set(a.items.map(i => i.label).filter((l): l is string => !!l))];
    const fromCard = units.get(a.from)!.card;
    const toCard = units.get(a.to)!.card;
    const fc = cardById.get(fromCard)!;
    const tc = cardById.get(toCard)!;
    const cross = fc.project !== tc.project && fc.kind !== 'frozen' && tc.kind !== 'frozen';
    const floating = a.group === 'seq' && fc.floating && tc.floating;
    let label: string;
    if (a.group === 'seq') label = floating ? '次序浮动' : texts[0] ?? '后继';
    else if (a.group === 'pair') label = '配对';
    else if (a.group === 'prereq' || a.group === 'lock') label = count === 1 && texts[0] ? texts[0] : `${KIND_WORD[a.kind]} ×${count}`;
    else {
      const word = a.variant ? KIND_WORD[`${a.kind}~${a.variant}` as const] : undefined;
      label = `${word ?? KIND_WORD[a.kind]} ×${count}`;
      if (a.group !== 'scope' && structured > 0 && structured < count) label += `（表格 ${structured}）`;
    }
    const constrains =
      a.group === 'seq' ? !floating
      : a.group === 'prereq' ? !a.timing
      : a.group === 'lock' ? true
      : a.group === 'crit' ? structured > 0
      : a.group === 'scope' ? !!options.scopeRank
      : false;
    edges.push({
      id: key, group: a.group, kind: a.kind, from: a.from, to: a.to, fromCard, toCard, items: a.items, count, structured,
      label, text: texts.length === 1 ? texts[0] : undefined, constrains, cross, floating, src: a.items[0].src,
      prose: a.variant === 'prose' || undefined,
      scope: a.variant === 'scope' || undefined,
      supplies: a.variant === 'supplies' || undefined,
      timing: a.timing,
    });
  }
  edges.sort((x, y) => cmp(x.id, y.id));

  // ---- constraints -----------------------------------------------------------------------------
  interface Constraint { key: string; a: string; b: string; weight: number; edge?: RoadEdge }
  const constraints: Constraint[] = [];
  const isFree = (cardId: string) => !!split.get(cardId)?.free;
  for (const c of cards) {
    if (isFree(c.id)) continue;
    for (let i = 1; i < c.units.length; i++) {
      constraints.push({ key: `cp:${c.units[i - 1]}>${c.units[i]}`, a: c.units[i - 1], b: c.units[i], weight: 1000 });
    }
  }
  // Probe pass: the version sequence holds for every milestone of a free card, and the version's
  // own relations between its milestones order them (one way) or tie them (both ways).
  const ties: [string, string][] = [];
  if ([...split.values()].some(x => x.free)) {
    for (const e of edges) {
      if (e.group !== 'seq') continue;
      if (isFree(e.toCard)) for (const u of cardById.get(e.toCard)!.units) constraints.push({ key: `seq-all:${e.from}>${u}`, a: e.from, b: u, weight: 1000 });
      if (isFree(e.fromCard)) for (const u of cardById.get(e.fromCard)!.units) constraints.push({ key: `seq-all:${u}>${e.to}`, a: u, b: e.to, weight: 1000 });
    }
    const waits = new Set<string>();
    for (const e of atlas.core.edges) {
      if (e.aggregate || !e.structured || (e.kind !== 'depends' && e.kind !== 'criterion-prereq')) continue;
      const a = resolve(e.from, 'last');
      const b = resolve(e.to, 'first');
      if (!a || !b || a === b || !units.get(a)!.milestones || units.get(a)!.card !== units.get(b)!.card || !isFree(units.get(a)!.card)) continue;
      waits.add(`${a}\u0000${b}`);
    }
    for (const w of [...waits].sort(cmp)) {
      const [a, b] = w.split('\u0000');
      if (waits.has(`${b}\u0000${a}`)) {
        if (a < b) ties.push([a, b]);
      } else constraints.push({ key: `ms:${b}>${a}`, a: b, b: a, weight: 50 });
    }
  }
  // Floating versions: ordered only against the fixed versions around them.
  const byProject = new Map<ProjectId, RoadCard[]>();
  for (const c of cards) if (c.kind === 'version') (byProject.get(c.project) ?? byProject.set(c.project, []).get(c.project)!).push(c);
  for (const list of byProject.values()) {
    list.sort((a, b) => a.order - b.order);
    let lastFixed: RoadCard | undefined;
    let run: RoadCard[] = [];
    for (const c of list) {
      if (c.floating) {
        if (lastFixed) constraints.push({ key: `float:${lastFixed.id}>${c.id}`, a: last(lastFixed), b: c.units[0], weight: 900 });
        run.push(c);
      } else {
        for (const f of run) constraints.push({ key: `float:${f.id}>${c.id}`, a: last(f), b: c.units[0], weight: 900 });
        run = [];
        lastFixed = c;
      }
    }
  }
  const pairs: RoadEdge[] = [];
  for (const e of edges) {
    if (e.group === 'pair') {
      pairs.push(e);
      continue;
    }
    if (!e.constrains) continue;
    const weight =
      e.group === 'seq' ? 1000 : e.group === 'lock' ? 300 : e.group === 'prereq' ? 200 : e.group === 'scope' ? 50 + Math.min(e.count, 25) : 100 + Math.min(e.structured, 50);
    constraints.push({ key: e.id, a: e.from, b: e.to, weight, edge: e });
  }

  // Union-find over pairs.
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (parent.has(r) && parent.get(r) !== r) r = parent.get(r)!;
    let y = x;
    while (parent.has(y) && parent.get(y) !== r) {
      const n = parent.get(y)!;
      parent.set(y, r);
      y = n;
    }
    return r;
  };
  for (const u of units.keys()) parent.set(u, u);
  for (const [x, y] of [...pairs.map(p => [p.from, p.to] as const), ...ties]) {
    const ra = find(x);
    const rb = find(y);
    if (ra !== rb) parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
  }

  const dropped: DroppedConstraint[] = [];
  let active = constraints.filter(c => {
    if (find(c.a) === find(c.b)) {
      dropped.push({ key: c.key, edge: c.edge, from: c.a, to: c.b, reason: '两端经配对同层，不能再分先后', cycle: [] });
      return false;
    }
    return true;
  });

  // Break cycles: repeatedly find one and drop its weakest constraint.
  for (let guard = 0; guard < 200; guard++) {
    const cycle = findCycle(active, find);
    if (!cycle) break;
    let weakest = cycle[0];
    for (const c of cycle) if (c.weight < weakest.weight || (c.weight === weakest.weight && c.key > weakest.key)) weakest = c;
    active = active.filter(c => c !== weakest);
    const others = cycle.filter(c => c !== weakest);
    dropped.push({
      key: weakest.key,
      edge: weakest.edge,
      from: weakest.a,
      to: weakest.b,
      reason: `与另外 ${others.length} 条约束成环，忽略其中最弱的这一条`,
      cycle: others.map(c => ({ key: c.key, edge: c.edge, from: c.a, to: c.b })),
    });
  }
  for (const d of dropped) if (d.edge) d.edge.dropped = d.reason;

  // Longest-path layering on the representatives.
  const reps = new Set([...units.keys()].map(find));
  const base = new Map<string, number>();
  for (const u of units.values()) {
    const c = cardById.get(u.card)!;
    const r = find(u.id);
    const b = c.kind === 'frozen' ? 0 : 1;
    base.set(r, Math.max(base.get(r) ?? 0, b));
  }
  const succ = new Map<string, string[]>();
  const indeg = new Map<string, number>([...reps].map(r => [r, 0]));
  for (const c of active) {
    const a = find(c.a);
    const b = find(c.b);
    (succ.get(a) ?? succ.set(a, []).get(a)!).push(b);
    indeg.set(b, (indeg.get(b) ?? 0) + 1);
  }
  const rank = new Map<string, number>([...reps].map(r => [r, base.get(r) ?? 1]));
  const queue = [...reps].filter(r => (indeg.get(r) ?? 0) === 0).sort(cmp);
  while (queue.length) {
    const r = queue.shift()!;
    for (const s of succ.get(r) ?? []) {
      rank.set(s, Math.max(rank.get(s)!, rank.get(r)! + 1));
      indeg.set(s, indeg.get(s)! - 1);
      if (indeg.get(s) === 0) {
        queue.push(s);
        queue.sort(cmp);
      }
    }
  }
  let rankCount = 0;
  for (const u of units.values()) {
    u.rank = rank.get(find(u.id)) ?? 1;
    rankCount = Math.max(rankCount, u.rank + 1);
  }
  for (const c of cards) {
    c.firstRank = units.get(c.units[0])!.rank;
    c.lastRank = units.get(c.units[c.units.length - 1])!.rank;
  }
  // Drawn prerequisites that do not rank but run against the ranks (示意: the owner decides).
  for (const e of edges) {
    if (e.group === 'scope' && (!e.constrains || e.dropped) && units.get(e.from)!.rank >= units.get(e.to)!.rank) e.against = true;
  }
  // What holds each unit on its rank: active cross-card constraints whose prerequisite sits on the
  // rank just above (the reason a segment is lower than the previous one of its card).
  for (const c of active) {
    if (!c.edge) continue;
    const a = units.get(c.a)!;
    const b = units.get(c.b)!;
    if (a.card === b.card || a.rank + 1 !== b.rank) continue;
    (b.heldBy ??= []).push(c.edge);
  }

  // Illustrative: no active cross-project constraint (or pairing) touches any unit of the card.
  const constrained = new Set<string>();
  for (const c of active) {
    const ca = units.get(c.a)!.card;
    const cb = units.get(c.b)!.card;
    if (cardById.get(ca)!.project === cardById.get(cb)!.project) continue;
    if (cardById.get(ca)!.kind === 'frozen' || cardById.get(cb)!.kind === 'frozen') continue;
    constrained.add(ca);
    constrained.add(cb);
  }
  for (const p of pairs) {
    constrained.add(p.fromCard);
    constrained.add(p.toCard);
  }
  for (const c of cards) c.illustrative = c.kind !== 'frozen' && !constrained.has(c.id);

  // Two-way waiting between cards (drawn ranking relations in both directions).
  const waitsOn = new Set<string>();
  for (const e of edges) if (e.cross && e.constrains && e.group !== 'pair') waitsOn.add(`${e.toCard}\u0000${e.fromCard}`);
  for (const k of waitsOn) {
    const [a, b] = k.split('\u0000');
    if (waitsOn.has(`${b}\u0000${a}`)) (cardById.get(a)!.twoWay ??= []).push(b);
  }
  for (const c of cards) c.twoWay?.sort(cmp);

  // Numbering: cross-project edges in reading order (dependent's rank, then lane); the groups
  // hidden by default come after the others, so the default view is numbered 1…n.
  const groupOrder = (g: EdgeGroup) => EDGE_GROUPS.indexOf(g);
  const hiddenByDefault = (g: EdgeGroup) => (DEFAULT_GROUPS.includes(g) ? 0 : 1);
  const numbered = edges
    .filter(e => e.cross)
    .sort((x, y) => {
      const ux = units.get(x.to)!;
      const uy = units.get(y.to)!;
      return (
        hiddenByDefault(x.group) - hiddenByDefault(y.group) ||
        ux.rank - uy.rank ||
        cardById.get(x.toCard)!.lane - cardById.get(y.toCard)!.lane ||
        units.get(x.from)!.rank - units.get(y.from)!.rank ||
        groupOrder(x.group) - groupOrder(y.group) ||
        cmp(x.id, y.id)
      );
    });
  numbered.forEach((e, i) => (e.number = i + 1));

  // ---- lanes -----------------------------------------------------------------------------------
  const laneKeys = [...new Set(cards.map(c => c.lane))].sort((a, b) => a - b);
  const lanes: LaneInfo[] = laneKeys.map(lane => {
    const active = ACTIVE_PROJECTS.find(p => PROJECT[p]?.lane === lane);
    if (active) return { lane, project: active, label: PROJECT[active].label, role: PROJECT[active].role };
    return { lane, label: '只建仓', role: '没有计划的仓库（ADR-0029）' };
  });

  // ---- R-stage tracks --------------------------------------------------------------------------
  const stages: StageTrack[] = [];
  for (const s of atlas.ofKind('stage').sort((a, b) => cmp(a.key, b.key))) {
    const members = s.versions.map(v => cardById.get(v)).filter((c): c is RoadCard => !!c);
    if (!members.length) continue;
    const spans = members.map(c => [c.firstRank, c.lastRank] as [number, number]);
    stages.push({
      stage: s,
      cards: members.map(c => c.id),
      spans,
      min: Math.min(...spans.map(x => x[0])),
      max: Math.max(...spans.map(x => x[1])),
    });
  }

  return {
    options, cards, cardById, units, edges, edgeById: new Map(edges.map(e => [e.id, e])), lanes, rankCount,
    dropped, stages, cardOfEntity, unitOfEntity,
  };

  function last(c: RoadCard) {
    return c.units[c.units.length - 1];
  }
}

function newCard(
  id: string, kind: CardKind, project: ProjectId, lane: number, order: number,
  extra: { version?: Version; projectEntity?: Project; floating?: boolean },
): RoadCard {
  return {
    id, kind, project, lane, order, units: [], version: extra.version, projectEntity: extra.projectEntity,
    floating: !!extra.floating, illustrative: false, firstRank: 0, lastRank: 0,
  };
}

/** One cycle of the constraint graph on union-find representatives, or undefined. Deterministic. */
function findCycle<C extends { a: string; b: string; key: string }>(cs: C[], find: (x: string) => string): C[] | undefined {
  const out = new Map<string, C[]>();
  for (const c of cs) {
    const a = find(c.a);
    (out.get(a) ?? out.set(a, []).get(a)!).push(c);
  }
  for (const list of out.values()) list.sort((x, y) => cmp(x.key, y.key));
  const state = new Map<string, 1 | 2>(); // 1 on stack, 2 done
  const stack: C[] = [];
  const nodes = [...out.keys()].sort(cmp);
  let found: C[] | undefined;
  const visit = (n: string): boolean => {
    state.set(n, 1);
    for (const c of out.get(n) ?? []) {
      const m = find(c.b);
      stack.push(c);
      if (state.get(m) === 1) {
        const start = stack.findIndex(s => find(s.a) === m);
        found = stack.slice(start);
        return true;
      }
      if (!state.has(m) && visit(m)) return true;
      stack.pop();
    }
    state.set(n, 2);
    return false;
  };
  for (const n of nodes) if (!state.has(n) && visit(n)) return found;
  return undefined;
}

// ------------------------------------------------------------------------------------------------
// Text helpers shared by the views.

/** Short key of a milestone id ("kyto/0.1/H00" → "H00"). */
export const milestoneKey = (id: EntityId) => id.slice(id.lastIndexOf('/') + 1);

/** Display name of a unit: "krepi 0.1", "krepi 0.1 · v0.1.0-dev.2", "kyto 0.1 · E00、M00", "casxi-system". */
export function unitName(model: RoadmapModel, unitId: string, atlas: Atlas): string {
  const u = model.units.get(unitId);
  if (!u) return unitId;
  const c = model.cardById.get(u.card)!;
  const base = cardName(c);
  if (c.units.length > 1 && u.milestones) return `${base} · ${u.milestones.map(milestoneKey).join('、')}`;
  if (c.units.length > 1 && u.checkpoint) {
    const cp = atlas.getAs(u.checkpoint, 'checkpoint');
    return `${base} · ${cp?.tag ?? u.checkpoint}`;
  }
  return base;
}

export function cardName(c: RoadCard): string {
  if (c.version) return c.version.title;
  return PROJECT[c.project]?.label ?? c.projectEntity?.title ?? c.id;
}

/** Entity id the unit stands for (checkpoint for segments, the milestone of a one-milestone
 *  segment, else the card's version / project). */
export function unitEntity(model: RoadmapModel, unitId: string): EntityId {
  const u = model.units.get(unitId);
  if (!u) return unitId;
  const segmented = model.cardById.get(u.card)!.units.length > 1;
  if (segmented && u.checkpoint) return u.checkpoint;
  if (segmented && u.milestones?.length === 1) return u.milestones[0];
  return u.card;
}

/** The prerequisite-side entities of an edge's items (criteria as their tasks), in first-seen
 *  order: what the waiting side actually waits on ("krepi/0.1/F01/T04"), not the whole segment. */
export function prerequisiteEnds(atlas: Atlas, e: RoadEdge): EntityId[] {
  const out = new Set<EntityId>();
  for (const it of e.items) {
    const id = it.supplies || e.kind === 'sequence' ? it.from : it.to;
    const ent = atlas.get(id);
    out.add(ent?.kind === 'criterion' ? ent.task : id);
  }
  return [...out];
}

/** "的判据等 krepi/0.1/F01/T04（krepi 0.1 · v0.1.0，#13）": what a segment waits on, naming the
 *  tasks when they are few, so a checkpoint segment is not read as "after its tag". */
export function waitText(model: RoadmapModel, atlas: Atlas, e: RoadEdge): string {
  const where = `${unitName(model, e.from, atlas)}，#${e.number ?? '·'}`;
  const ends = prerequisiteEnds(atlas, e).filter(id => atlas.get(id)?.kind === 'task' || atlas.get(id)?.kind === 'milestone');
  if (e.group === 'crit' && ends.length && ends.length <= 2) return `的判据等 ${ends.join('、')}（${where}）`;
  return `等 ${unitName(model, e.from, atlas)}（#${e.number ?? '·'} ${e.label}）`;
}

/** Cross-project edges touching a card, split by direction (prerequisites in, dependents out).
 *  With `groups`, only edges of those groups; `hidden` counts the others. */
export function cardRelations(model: RoadmapModel, cardId: string, groups?: Set<EdgeGroup>) {
  const incoming: RoadEdge[] = [];
  const outgoing: RoadEdge[] = [];
  const pairs: RoadEdge[] = [];
  let hidden = 0;
  for (const e of model.edges) {
    if (!e.cross) continue;
    if (groups && !groups.has(e.group)) {
      if (e.fromCard === cardId || e.toCard === cardId) hidden++;
      continue;
    }
    if (e.group === 'pair') {
      if (e.fromCard === cardId || e.toCard === cardId) pairs.push(e);
      continue;
    }
    if (e.toCard === cardId) incoming.push(e);
    else if (e.fromCard === cardId) outgoing.push(e);
  }
  const byNumber = (a: RoadEdge, b: RoadEdge) => (a.number ?? 0) - (b.number ?? 0);
  return { incoming: incoming.sort(byNumber), outgoing: outgoing.sort(byNumber), pairs: pairs.sort(byNumber), hidden };
}
