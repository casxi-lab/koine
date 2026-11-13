// The roadmap's "what changed" layer: the timeline events of a period, attributed to the version
// cards and checkpoint segments they belong to. Everything comes from the bundle's change events
// (git history); nothing is written by hand.
//
// Counted per card and segment ("变 n"): task status transitions, new ADRs and newly registered
// findings. Tasks added or removed, plan changes and checkpoint tags are listed in the notes but
// not counted; a version instantiated in the period is "新".
//
// Attribution:
// - task events: the task's version, and its checkpoint segment;
// - findings: the finding's source task (else its version, else its project's current version);
// - ADRs: the tasks that introduced them (Task.adrs) or whose criteria they deliver (Adr.delivers),
//   else the current version of the ADR's only project on the roadmap, else of the event's project;
// - events on archived namespaces (stand-ins: a frozen version or project) go to the frozen card.

import type { Adr, EntityId, Task } from '@shared/model';
import type { Atlas } from '@/data';
import type { FeedEvent } from '@/views/timeline/events';
import type { RoadmapModel } from './model';

export type ChangeKind = 'transition' | 'task-added' | 'task-removed' | 'adr' | 'finding' | 'plan' | 'instantiated' | 'tagged';

export const CHANGE_LABEL: Record<ChangeKind, string> = {
  transition: '任务状态变化',
  'task-added': '新任务',
  'task-removed': '移除的任务',
  adr: '新 ADR',
  finding: '新登记的发现',
  plan: '计划修改',
  instantiated: '版本实例化',
  tagged: '检查点打标签',
};

/** Kinds that count towards "变 n". */
export const COUNTED: ChangeKind[] = ['transition', 'adr', 'finding'];

export interface CardChange {
  card: string;
  /** Counted changes (COUNTED kinds). */
  count: number;
  byKind: Record<ChangeKind, number>;
  /** Counted changes per rank unit (checkpoint segment, or the card itself). */
  units: Map<string, number>;
  /** Instantiated in the period. */
  isNew: boolean;
  /** Events attributed to the card, newest first, with their kind and unit. */
  events: { e: FeedEvent; kind: ChangeKind; unit?: string }[];
}

export interface RoadmapChanges {
  cards: Map<string, CardChange>;
  /** Counted changes over all cards. */
  total: number;
}

const emptyKinds = (): Record<ChangeKind, number> => ({
  transition: 0, 'task-added': 0, 'task-removed': 0, adr: 0, finding: 0, plan: 0, instantiated: 0, tagged: 0,
});

/** Whether a card shows a change badge (新, or 变 with a count or a plan change / tag). */
export const hasChange = (c: CardChange | undefined) => !!c && (c.isNew || c.count > 0 || c.byKind.plan > 0 || c.byKind.tagged > 0);

function kindOf(e: FeedEvent): ChangeKind | undefined {
  switch (e.kind) {
    case 'task-status':
      return e.from && e.to ? 'transition' : e.to ? 'task-added' : undefined;
    case 'task-added':
      return 'task-added';
    case 'task-removed':
      return 'task-removed';
    case 'adr-added':
      return 'adr';
    case 'finding-added':
      return 'finding';
    case 'plan-changed':
      return 'plan';
    case 'version-instantiated':
      return 'instantiated';
    case 'checkpoint-tagged':
      return 'tagged';
    default:
      return undefined;
  }
}

/** ADR → tasks that introduced it or whose criteria it delivers (memoized per atlas). */
const adrTaskIndex = new WeakMap<Atlas, Map<EntityId, EntityId[]>>();
function adrTasks(atlas: Atlas): Map<EntityId, EntityId[]> {
  let m = adrTaskIndex.get(atlas);
  if (m) return m;
  m = new Map();
  const add = (adr: EntityId, task: EntityId) => {
    const list = m!.get(adr) ?? [];
    if (!list.includes(task)) list.push(task);
    m!.set(adr, list);
  };
  for (const t of atlas.ofKind('task') as Task[]) for (const a of t.adrs) add(a, t.id);
  for (const a of atlas.ofKind('adr') as Adr[]) {
    for (const c of a.delivers) {
      const task = atlas.getAs(c, 'criterion')?.task;
      if (task) add(a.id, task);
    }
  }
  adrTaskIndex.set(atlas, m);
  return m;
}

/** Attribute the events that pass `inPeriod` to roadmap cards and units. */
export function roadmapChanges(atlas: Atlas, model: RoadmapModel, events: FeedEvent[], inPeriod: (e: FeedEvent) => boolean): RoadmapChanges {
  const cards = new Map<string, CardChange>();
  const byAdr = adrTasks(atlas);
  const get = (card: string) => {
    let c = cards.get(card);
    if (!c) cards.set(card, (c = { card, count: 0, byKind: emptyKinds(), units: new Map(), isNew: false, events: [] }));
    return c;
  };

  /** Card and unit of a task. */
  const ofTask = (id: EntityId): { card: string; unit: string } | undefined => {
    const t = atlas.getAs(id, 'task');
    if (!t) return undefined;
    const card = model.cardOfEntity.get(t.version) ?? (model.cardById.has(t.project) ? t.project : undefined);
    if (!card) return undefined;
    const c = model.cardById.get(card)!;
    // Its checkpoint or milestone segment, else the card's only unit.
    const unit = (t.checkpoint && model.unitOfEntity.get(t.checkpoint)) || model.unitOfEntity.get(t.milestone) || c.units[0];
    return { card, unit };
  };
  /** Card of a version, checkpoint or project id (frozen versions go to their project's card). */
  const ofContainer = (id: EntityId | undefined): { card: string; unit?: string } | undefined => {
    if (!id) return undefined;
    const card = model.cardOfEntity.get(id);
    if (card) return { card, unit: model.unitOfEntity.get(id) };
    const e = atlas.get(id);
    if (!e) return undefined;
    if (e.kind === 'version' && model.cardById.has(e.project)) return { card: e.project };
    if (e.kind === 'project') {
      if (model.cardById.has(e.id)) return { card: e.id };
      return ofContainer(e.currentVersion);
    }
    return undefined;
  };

  for (const e of events) {
    const kind = kindOf(e);
    if (!kind || !inPeriod(e)) continue;
    const targets: { card: string; unit?: string }[] = [];
    switch (kind) {
      case 'transition':
      case 'task-added':
      case 'task-removed': {
        const at = ofTask(e.entity) ?? ofContainer(e.entity);
        if (at) targets.push(at);
        break;
      }
      case 'finding': {
        const f = atlas.getAs(e.entity, 'finding');
        const at = (f?.sourceTask && ofTask(f.sourceTask)) || ofContainer(f?.version) || ofContainer(f?.project ?? e.project);
        if (at) targets.push(at);
        break;
      }
      case 'adr': {
        const seen = new Set<string>();
        for (const t of byAdr.get(e.entity) ?? []) {
          const at = ofTask(t);
          if (at && !seen.has(`${at.card}|${at.unit}`)) {
            seen.add(`${at.card}|${at.unit}`);
            targets.push(at);
          }
        }
        if (!targets.length) {
          const onMap = (p: string | undefined) => {
            const v = p ? atlas.getAs(p, 'project')?.currentVersion : undefined;
            return !!v && model.cardOfEntity.has(v);
          };
          const projects = (atlas.getAs(e.entity, 'adr')?.projects ?? []).filter(onMap);
          const project = projects.length === 1 ? projects[0] : onMap(e.project) ? e.project : undefined;
          const at = ofContainer(project);
          if (at) targets.push(at);
        }
        break;
      }
      case 'plan':
      case 'instantiated':
      case 'tagged': {
        const at = ofContainer(e.entity);
        if (at) targets.push(at);
        break;
      }
    }
    // One event counts once per card (an ADR delivering criteria in two segments counts in both segments).
    const perCard = new Map<string, (string | undefined)[]>();
    for (const t of targets) perCard.set(t.card, [...(perCard.get(t.card) ?? []), t.unit]);
    for (const [card, unitsOf] of perCard) {
      const c = get(card);
      c.byKind[kind]++;
      if (kind === 'instantiated') c.isNew = true;
      const counted = COUNTED.includes(kind);
      if (counted) c.count++;
      for (const u of unitsOf) if (u && counted) c.units.set(u, (c.units.get(u) ?? 0) + 1);
      c.events.push({ e, kind, unit: unitsOf[0] });
    }
  }
  let total = 0;
  for (const c of cards.values()) {
    c.events.sort((a, b) => b.e.ms - a.e.ms || a.e.id.localeCompare(b.e.id));
    total += c.count;
  }
  return { cards, total };
}
