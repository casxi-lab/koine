// What the overview shows of the ledger as it is now: the cards of 待你决定 and the rows of the tasks in progress, by
// project (koine/0.4/A01/T00 D1, D2). Pure functions of the bundle (titles, plans) and the live channel (the ledger's
// projection, its last events, the topic `github`); which step is next comes from nextSteps alone (./steps.ts). Nothing is
// guessed: a time, a pull request or a question that no source gives is left out.
//
// A project that is not switched to the ledger has the bundle's open decisions only, and so has every project while there
// is no projection (a server without a ledger, or without the live channel).

import type { EntityId, Md, ProjectId, SourceRef, Task } from '../../shared/model.ts';
import { ACTIVE_PROJECTS, PROJECT } from '../../shared/config.ts';
import { batchPlan, currentBatch, recordMerged, type PlanStage, type Step, type TaskNext } from '../../shared/ledger/next.ts';
import type { Decision, LedgerEvent, TaskState } from '../../shared/ledger/projection.ts';
import { shownWait } from '../../shared/ledger/wait.ts';
import type { Atlas } from '../data/atlas.ts';
import { githubOf, matchPulls, openedBy, type PullLine } from './github.ts';
import { carries, launcherKey, launcherOf, pausedOn } from './launcher.ts';
import { promptsOn } from './prompts.ts';
import { askerOf, decisionsNaming, decisionsOn, inProgress, lastEvent, namedBy, projectOf, stagesOf, timeOf, type BoardLive, type StageSteps } from './steps.ts';

/** The classes of 待你决定. */
export const ASK_KINDS = ['answer', 'approve', 'stopped', 'gate', 'close', 'open-batch', 'start'] as const;
export type AskKind = (typeof ASK_KINDS)[number];

/** Where a fact is from, as `sourceMark` (src/lib/ledger.ts) reads it: an event of the ledger, or a line of the bundle's sources. */
export interface Source { src?: SourceRef; ledger?: { seq: number } }

export interface Ask {
  kind: AskKind;
  /** Of a question: a task in progress waits for its answer, or the session of a task, which has asked it itself. */
  holds?: boolean;
  /** Of a decision: those tasks. */
  tasks?: EntityId[];
  /** The class in words: 可以开第 3 批. */
  word: string;
  project: ProjectId;
  /** The task, the decision or (a stage gate) the version it is about. */
  id: EntityId;
  title: Md;
  batch?: number;
  /** What more is known: how many tasks a decision names, what a wait is on and until when. */
  note?: string;
  /** When it came up, where the last events say. */
  at?: string;
  source: Source;
  /** Of a merge that waits for approval: the pull requests of its task's row, or why there are none. */
  pulls?: PullLine[];
  noPulls?: string;
}

/**
 * The group a card is in: 1 what holds up work in progress, or a session that has asked, and waits for the owner to act, 2 a
 * gate to pass or a task to close, 3 what could begin, both the project's session's to do, 4 the other questions, which can
 * wait. ./todo.ts makes the lists of 待你决定 of them.
 */
export function askGroup({ kind, holds }: Pick<Ask, 'kind' | 'holds'>): 1 | 2 | 3 | 4 {
  if (kind === 'answer') return holds ? 1 : 4;
  if (kind === 'approve' || kind === 'stopped') return 1;
  return kind === 'gate' || kind === 'close' ? 2 : 3;
}

/** A task's number as a page has it beside its project: without that, and without the stage the project is at. */
export function numberOf(atlas: Atlas, project: ProjectId, id: EntityId): string {
  const near = `${project}/${stageAt(atlas, project)}/`;
  return id.startsWith(near) ? id.slice(near.length) : id.startsWith(`${project}/`) ? id.slice(project.length + 1) : id;
}
/** The stage a project is at: the ledger's of a switched one, else its current version. */
export const stageAt = (atlas: Atlas, project: ProjectId): string | undefined =>
  atlas.core.ledger?.switched.find(s => s.project === project)?.stage ?? atlas.getAs(atlas.getAs(project, 'project')?.currentVersion, 'version')?.version;

/** The order of two cards: by group; in the first the one that has waited longest, else by class and project, questions then as they were asked. */
function inTurn(a: Ask, b: Ask): number {
  const g = askGroup(a);
  const waited = ({ source }: Ask) => source.ledger?.seq ?? Number.MAX_SAFE_INTEGER;
  return g - askGroup(b) || (g === 1 ? waited(a) - waited(b) : ASK_KINDS.indexOf(a.kind) - ASK_KINDS.indexOf(b.kind)) || order(a.project) - order(b.project)
    || (a.kind === 'answer' ? waited(a) - waited(b) : 0);
}

export interface Row {
  task: EntityId;
  /** Its number on the project's card: without the project, and without the stage the project is at. */
  number: string;
  title: Md;
  /** The batch the task is at, and how many its records plan (none written: undefined). */
  batch?: number;
  batches?: number;
  /** The phase of the batch in flight, else the next step. */
  phase: string;
  /** The key of that phase (PHASES of shared/ledger/kinds.ts); absent without a batch in flight. */
  at?: string;
  pulls: PullLine[];
  /** Why `pulls` is empty. */
  noPulls: string;
  /** Whether that is because they cannot be read. */
  unread: boolean;
  /** Whom it waits for; `you`: the owner. */
  you: boolean;
  waits: string;
  /** What its wait is on as the ledger has it, where `waits` is shorter. */
  on?: string;
  /** What a session of the task asks of the owner in the app (./prompts.ts), as `waits` has it. */
  asked?: string;
}
/**
 * Whom a row waits for now: where the ledger does not say that it is the owner, a session that stands at a prompt does. Apart
 * from `you` and `waits`, which are the ledger's own.
 */
export const whomNow = ({ you, waits, on, asked }: Row): Pick<Row, 'you' | 'waits' | 'on'> => (asked && !you ? { you: true, waits: asked } : { you, waits, on });

export interface ProjectBoard {
  /** The tasks in progress; null: the project is not switched to the ledger. */
  rows: Row[] | null;
  /** The open pull requests that belong to none of the rows. */
  rest: PullLine[];
  /** Of these the ones that belong to no task at all, as far as is known (./github.ts, matchPulls). */
  loose: PullLine[];
}

export interface Board {
  asks: Ask[];
  /** The switched projects', and of the others those with an open pull request (none without a projection). */
  projects: Map<ProjectId, ProjectBoard>;
}

type Tasks = Readonly<Record<string, TaskState>>;

const PHASE: Record<string, string> = {
  opened: '开了批', implementing: '实现中', fixing: '改正中', verifying: '核对中', 'awaiting-owner': '等你批准', ready: '可以合并', recording: '写记录',
};
/** The phase of a batch in words. */
export const phaseText = ({ phase, round }: { phase: string | null; round: number | null }): string =>
  (phase === 'review' ? (round ? `第 ${round} 轮审查` : '审查中') : PHASE[phase ?? ''] ?? '在途');

/** Where a task is as a page has it in one line: 第 2/3 批 · 第 1 轮审查. */
export const placeText = ({ batch, batches, phase }: Partial<Pick<Row, 'batch' | 'batches' | 'phase'>>): string =>
  [batch !== undefined && `第 ${batch}${batches !== undefined ? `/${batches}` : ''} 批`, phase].filter(Boolean).join(' · ');

/** The reasons of a wait, for one that does not say on what. */
export const WAIT: Record<string, string> = {
  'after-decision': '决定后收尾', counterpart: '对方答复', 'not-in-slot': '活动位', 'not-run': '实机或授权', prerequisite: '前提', merge: '合并', ci: 'CI',
};
export const YOURS = ['owner-decision', 'owner-pause', 'stopped'];
/** A space before a word that is not Chinese: `在等审查代理`, `在等 CI`. */
export const spaced = (word: string): string => (/^[!-~]/.test(word) ? ` ${word}` : word);
/** Whom a task waits for, in the same words on every page. */
export const waitsFor = (whom: string): string => `在等${spaced(whom)}`;
/** What a wait is for, by its reason, as a sentence has it. */
export const waitWord = (reason: string | undefined): string =>
  (reason === 'owner-decision' ? '你的决定' : reason === 'after-decision' ? '决定后的收尾' : WAIT[reason ?? ''] ?? '前提');
/** Until when something holds, as the event writes it. */
export const until = (when: string | null | undefined): string => (when ? `，直到${spaced(when)}` : '');
export const waitText = (reason: string | undefined, on: string | null | undefined, when: string | null | undefined): string =>
  `${waitsFor(waitWord(reason))}${on ? `（${on}）` : ''}${until(when)}`;
/** Whom the session sends out in a phase. */
export const AGENTS: Readonly<Record<string, string>> = { review: '审查代理', verifying: '核对代理' };
const BY_PHASE: Readonly<Record<string, string>> = { ...AGENTS, ready: '合并' };
/** Whether the agents of the phase a task is in are at work (`out`) or have answered (`back`); undefined where no recent event says it. */
export const edgeOf = (recent: BoardLive['recent'], id: EntityId, x: TaskState | undefined): unknown =>
  (AGENTS[x?.phase ?? ''] ? lastEvent(recent, id, e => e.type === 'batch.phase')?.payload.edge : undefined);

/** Where a task stands that has no batch in flight. */
export function stepText(s: Step | undefined): string {
  switch (s?.kind) {
    case 'open-batch': return `可以开第 ${s.batch} 批`;
    case 'close': return '可以关闭';
    case 'close-pending': return '等关闭生效';
    case 'answer':
    case 'authorize': return '等你回答';
    case 'resume': return '已暂停';
    case 'unblock': return s.reason === 'stopped' ? '停下了' : `等${WAIT[s.reason ?? ''] ?? '前提'}`;
    case 'in-flight': return '等记录生效';
    case 'write-stop': return '要写停止记录';
    case 'not-runnable': return s.missing?.some(m => m !== 'slot' && m !== 'finding') ? '等前提' : '不在活动位';
    default: return '等数据更新'; // its last record has merged since the bundle was made
  }
}

const boards = new WeakMap<object, { atlas: Atlas; live: BoardLive; launcher: string; board: Board }>();

/** The board of what the live channel holds; kept for the last reading of a projection, which several components ask for. */
export function board(atlas: Atlas, live: BoardLive): Board {
  const key = live.projection ?? atlas, launcher = launcherKey(live);
  const held = boards.get(key);
  if (held && held.atlas === atlas && held.live.recent === live.recent && held.live.topics.github === live.topics.github
    && held.live.topics.sessions === live.topics.sessions && held.launcher === launcher) return held.board;
  const made = build(atlas, live);
  boards.set(key, { atlas, live, launcher, board: made });
  return made;
}

function build(atlas: Atlas, live: BoardLive): Board {
  const { projection, recent } = live;
  const stages = stagesOf(atlas, live);
  const switched = new Set(stages.map(s => s.project));
  const tasks: Tasks = projection?.groups.main.tasks ?? {};
  const decisions: Readonly<Record<string, Decision>> = projection?.groups.main.decisions ?? {};
  const naming = projection ? decisionsNaming(atlas, projection.groups.main) : new Map<string, string[]>();
  const asks: Ask[] = [];
  const title = (id: EntityId): Md => atlas.getAs(id, 'task')?.title ?? id;
  /** The source of a fact the ledger holds: the last event that `test` accepts, else the last one of the subject. */
  const from = (subject: string, seq: number, test?: (e: LedgerEvent) => boolean) => {
    const at = (test && lastEvent(recent, subject, test)?.seq) ?? seq;
    return { at: timeOf(recent, at), source: { ledger: { seq: at } } };
  };

  // The questions: the ledger's for a switched project, the bundle's for another, whose tasks are as the bundle has them.
  const question = (holds: boolean, held: EntityId[] = []) => ({ kind: 'answer' as const, holds, word: holds ? '要你回答' : '要你回答（不急）', ...(held.length > 0 ? { tasks: held } : {}) });
  for (const d of atlas.ofKind('owner-decision')) {
    if (!switched.has(d.project) && d.state === 'open' && d.present) {
      const begun = (t: Task | undefined) => t?.work === 'IN PROGRESS' || (t?.work === 'BLOCKED' && !!t.started);
      const held = d.tasks.filter(t => begun(atlas.getAs(t, 'task')));
      asks.push({ ...question(held.length > 0, held), project: d.project, id: d.id, title: d.question || d.title, note: many(d.tasks.length), at: d.addedIn?.t, source: { src: d.src } });
    }
  }
  const rowed = stages.map(s => ({ s, ids: inOrder(s, tasks).filter(id => hasRow(s, id, own(tasks, id))) }));
  /** The tasks in hand, which a question can hold up: those with a row, and those whose start waits for the merge of its record. */
  const going = new Set([...rowed.flatMap(x => x.ids), ...Object.keys(tasks).filter(id => tasks[id].start === 'pending' && !tasks[id].closed)]);
  const isOver = (id: EntityId) => !!own(tasks, id)?.closed || atlas.getAs(id, 'task')?.work === 'CANCELLED';
  const owned = new Set<string>();
  for (const s of stages) {
    if (!s.current) continue;
    for (const [id, d] of Object.entries(decisions)) {
      if (d.state !== 'open' || projectOf(live, id) !== s.project) continue;
      owned.add(id);
      const known = atlas.getAs(id, 'owner-decision');
      const asked = lastEvent(recent, id, e => e.type === 'decision.open')?.payload.question;
      const named = namedBy(atlas, projection!.groups.main, id), by = askerOf(recent, id);
      // The session of a task that asks itself waits for the answer, whether the start of its task is in the ledger yet or not.
      const held = [...new Set([...named, ...naming.keys()])].filter(t => (going.has(t) || (t === by && !isOver(t))) && naming.get(t)!.includes(id));
      asks.push({
        ...question(held.length > 0, held), project: s.project, id, title: known?.question || (typeof asked === 'string' ? asked : '') || id,
        note: many(named.length), ...from(id, d.seq),
      });
    }
  }

  const paused = pausedOn(live);
  for (const s of stages) {
    const base = { project: s.project };
    if (s.next.gate && s.current) {
      const seq = Math.max(...s.plan.tasks.map(t => tasks[t.id]?.seq ?? 0));
      asks.push({ ...base, kind: 'gate', word: '可以过阶段门', id: `${s.project}@${s.stage}`, title: `${PROJECT[s.project]?.label ?? s.project} ${s.stage} 的任务都关闭了`, at: timeOf(recent, seq), source: { ledger: { seq } } });
    }
    for (const id of inOrder(s, tasks)) {
      const x = own(tasks, id);
      const step = s.next.tasks.get(id)?.step;
      // A pause is the owner's own doing.
      if (x?.closed || x?.paused || step?.kind === 'cancelled' || step?.kind === 'complete') continue;
      const card = { ...base, id, title: title(id) };
      // Also beside a question that names the task: it may be about something else than this merge.
      if (x && !x.stopped && x.phase === 'awaiting-owner' && inFlight(s.plan, id, x)) {
        asks.push({ ...card, kind: 'approve', word: '等你批准合并', ...batchOf(x), ...from(id, x.seq, e => e.type === 'batch.phase' && e.payload.phase === 'awaiting-owner') });
      }
      // An open decision that names the task has its own card, whatever else the task waits for.
      if (naming.get(id)?.some(d => owned.has(d))) continue;
      if (x?.stopped) asks.push({ ...card, kind: 'stopped', word: '停下了，等你处置', ...batchOf(x), ...from(id, x.seq, e => e.type === 'task.stop') });
      else if (x?.wait?.reason === 'owner-decision') {
        if (!decisionsOn(x).some(d => owned.has(d))) asks.push({ ...card, ...question(going.has(id)), note: waitNote(x), ...from(id, x.seq, e => e.type === 'wait.set') });
      } else if (paused.includes(id)) continue; // nothing is begun of it before he says so
      else if (x && step?.kind === 'close') asks.push({ ...card, kind: 'close', word: '可以关闭', ...from(id, x.seq, confirmed) });
      else if (x && step?.kind === 'open-batch') asks.push({ ...card, kind: 'open-batch', word: stepText(step), batch: step.batch ?? undefined, ...from(id, x.seq, confirmed) });
      else if (step?.kind === 'start' || step?.kind === 'start-reserved') {
        // What made it startable is the last of its dependencies to close; a task without one rests on its plan.
        const last = (atlas.getAs(id, 'task')?.deps ?? []).filter(d => own(tasks, d)?.closed).sort((a, b) => tasks[b].seq - tasks[a].seq)[0];
        asks.push({ ...card, kind: 'start', word: '可以开工', ...(last ? from(last, tasks[last].seq, confirmed) : { source: { src: atlas.get(id)?.src } }) });
      }
    }
  }
  asks.sort(inTurn);
  const projects = rowsOf(atlas, live, rowed, naming);
  const merging = (a: Ask) => (a.kind === 'approve' ? projects.get(a.project)?.rows?.find(r => r.task === a.id) : undefined);
  return { asks: asks.map(a => { const row = merging(a); return row ? { ...a, pulls: row.pulls, noPulls: row.noPulls } : a; }), projects };
}

function rowsOf(atlas: Atlas, live: BoardLive, rowed: { s: StageSteps; ids: EntityId[] }[], naming: ReadonlyMap<string, string[]>): Board['projects'] {
  const out: Board['projects'] = new Map();
  if (!live.projection) return out;
  const tasks: Tasks = live.projection.groups.main.tasks;
  const { topic, missing } = githubOf(live);
  const pulls = matchPulls(atlas, topic, tasks, new Set(rowed.flatMap(x => x.ids)), openedBy(live));
  const looseOf = (project: ProjectId) => pulls.loose.get(project) ?? [];
  const prompts = promptsOn(live), paused = pausedOn(live), starts = starterOf(live);
  for (const { s, ids } of rowed) {
    const rows = out.get(s.project)?.rows ?? [];
    out.set(s.project, { rows, rest: pulls.rest.get(s.project) ?? [], loose: looseOf(s.project) });
    const near = `${s.project}/${s.current ? `${s.stage}/` : ''}`;
    for (const id of ids) {
      const x = tasks[id];
      const next = s.next.tasks.get(id);
      // A stopped or paused task keeps the phase it was in; it would read as going on.
      const flies = !x.stopped && !x.paused && inFlight(s.plan, id, x);
      const planned = Object.keys(batchPlan(s.plan, id)?.batches ?? {}).map(Number);
      rows.push({
        task: id, number: id.slice(near.length), title: atlas.getAs(id, 'task')?.title ?? id, batch: currentBatch(s.plan, id, x.batch) ?? undefined,
        batches: planned.length > 0 ? Math.max(...planned) : undefined,
        // With a batch in flight the step is to stop for one reason alone: its review started a round past the limit.
        phase: flies ? `${phaseText(x)}${next?.step.kind === 'write-stop' ? '，超过上限' : ''}` : stepText(next?.step), ...(flies ? { at: x.phase ?? '' } : {}),
        pulls: pulls.tasks.get(id) ?? [], noPulls: missing ?? '没找到对应的 PR', unread: missing !== undefined,
        ...whom(x, flies, edgeOf(live.recent, id, x) === 'back', next, naming.get(id), near, paused.includes(id), starts), ...(prompts.has(id) ? { asked: prompts.get(id)!.whom } : {}),
      });
    }
  }
  for (const [project, rest] of pulls.rest) if (!out.has(project)) out.set(project, { rows: null, rest, loose: looseOf(project) });
  // The owner's first, then those whose checks failed; the queue's order within each.
  const rank = (r: Row) => (whomNow(r).you ? 0 : r.pulls.some(l => l.ci.state === 'failed') ? 1 : 2);
  for (const { rows } of out.values()) rows?.sort((a, b) => rank(a) - rank(b));
  return out;
}

/** Each task in progress has a row, but one cancelled since, and an idle reserved row, which waits for a finding. */
function hasRow(s: StageSteps, id: EntityId, x: TaskState | undefined): boolean {
  const next = s.next.tasks.get(id);
  return !!x && inProgress(x) && next?.step.kind !== 'cancelled' && (!next?.slot.idle || inFlight(s.plan, id, x));
}

/** Whom a task waits for that he has told to pause (先停一下): himself, as for one that he has paused in the ledger. */
export const RESUMES = { you: true, waits: '你让它继续' } as const;
/** Who starts a task: with a launcher the owner, who signs it and chooses the account. */
export const starterOf = (live: Pick<BoardLive, 'topics'>): Pick<Row, 'you' | 'waits'> => (carries(launcherOf(live)) ? { you: true, waits: '你开工' } : { you: false, waits: '项目会话' });

/**
 * Whom a task waits for: the first that holds of the owner, the project's session, the reason of its wait, the phase of
 * its batch (`back`: the agents it sent out have answered). The owner opens no batch and closes no task: the project's
 * session does, though 待你决定 has a card for each (DD-575). `near`: `koine/0.4/`, left out of the numbers that begin with it, as in the row's own.
 */
function whom(
  x: TaskState, flies: boolean, back: boolean, next: TaskNext | undefined, decisions: string[] | undefined, near: string, paused: boolean, starts: Pick<Row, 'you' | 'waits'>,
): Pick<Row, 'you' | 'waits' | 'on'> {
  const wait = next ? next.slot.wait : shownWait(x, { inSlot: true, stopUntil: null });
  const phase = flies ? x.phase ?? '' : '';
  const step = next?.step.kind;
  if (decisions) return { you: true, waits: `你回答 ${decisions.join('、')}` };
  if ((wait && YOURS.includes(wait.reason)) || phase === 'awaiting-owner') return { you: true, waits: '你' };
  if (paused) return RESUMES;
  if (step === 'start') return starts;
  if (step === 'open-batch' || step === 'close') return { you: false, waits: '项目会话' };
  if (wait?.on) {
    const all = wait.on.split('、');
    return { you: false, waits: `${all[0].startsWith(near) ? all[0].slice(near.length) : all[0]}${all.length > 1 ? ` 等 ${all.length} 项` : ''}`, on: wait.on };
  }
  if (wait) return { you: false, waits: WAIT[wait.reason] ?? wait.reason };
  return { you: false, waits: (back ? undefined : BY_PHASE[phase]) ?? '会话' };
}

/**
 * The same of one whose start waits for the merge of its record and that has no row: the owner's where a question names it,
 * he has something else to settle or a session asks him (`prompt`), and else the session's.
 */
export function whomPending(x: TaskState, decisions: readonly string[] | undefined, prompt: string | undefined): Pick<Row, 'you' | 'waits'> {
  const mine = x.paused || x.stopped || YOURS.includes(x.wait?.reason ?? '') ? '你' : prompt;
  const waits = decisions ? `你回答 ${decisions.join('、')}` : mine;
  return { you: waits !== undefined, waits: waits ?? '会话' };
}

/** The tasks of a stage in the queue's order, then those in progress the bundle's plan does not have yet. */
export function inOrder(s: StageSteps, tasks: Tasks): EntityId[] {
  const planned = [...s.plan.tasks].sort((a, b) => (a.queue ?? Infinity) - (b.queue ?? Infinity) || 0).map(t => t.id);
  const prefix = `${s.project}/${s.stage}/`;
  return [...planned, ...Object.keys(tasks).filter(id => id.startsWith(prefix) && !s.next.tasks.has(id) && inProgress(tasks[id]))];
}

const own = <T>(m: Readonly<Record<string, T>>, k: string): T | undefined => (Object.hasOwn(m, k) ? m[k] : undefined);
const order = (p: ProjectId): number => (ACTIVE_PROJECTS.includes(p) ? ACTIVE_PROJECTS.indexOf(p) : ACTIVE_PROJECTS.length);
const inFlight = (plan: PlanStage, id: string, x: TaskState): boolean => inProgress(x) && x.batch !== null && !recordMerged(plan, id, x.batch);
const batchOf = (x: TaskState): { batch?: number } => (x.batch === null ? {} : { batch: x.batch });
const confirmed = (e: LedgerEvent): boolean => e.type === 'claim.confirm';
const many = (n: number): string | undefined => (n > 1 ? `涉及 ${n} 个任务` : undefined);
const waitNote = ({ wait }: TaskState): string | undefined => [wait?.on && `等${wait.on}`, wait?.until && `直到${wait.until}`].filter(Boolean).join('，') || undefined;
