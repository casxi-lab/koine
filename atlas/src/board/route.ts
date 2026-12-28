// The whole road of a task for its page (koine/0.4/A01/T03 D5): its start, its batches one after the other and its close, and
// where on it the task is. What is behind it the records say, where it is the ledger does, and what is ahead the plan of the
// batches in its records. Pure. A stop that no record tells of says so: it is neither told as done nor left out. `live` is
// null on a past day, of which `atlas` is; then, and for a project that is not switched, the bundle alone says it.

import type { Day, EntityId, HistoryRecord } from '../../shared/model.ts';
import { BATCH_KINDS, batchPlan, recordMerged, type PlanStage } from '../../shared/ledger/next.ts';
import type { Atlas } from '../data/atlas.ts';
import { board, stepText } from './board.ts';
import { closingRecord } from './gate.ts';
import { planOf } from './plan.ts';
import { inProgress, stagesOf, type BoardLive } from './steps.ts';

/** `held`: where the task is, and it stands still. `unread`: it must have been there, and no record says so. `none`: a batch of the plan that the task was closed without. */
export type StopState = 'done' | 'now' | 'held' | 'ahead' | 'unread' | 'none';
export interface Stop {
  key: string;
  /** 开工, 批 2, 关闭. */
  name: string;
  state: StopState;
  day?: Day;
  /** What more there is to say of it: the phase of the batch, that it was stopped. */
  note?: string;
  record?: EntityId;
}
export interface Route { stops: Stop[]; note?: string }

/** undefined: the task has not begun. */
export function routeOf(atlas: Atlas, live: BoardLive | null, id: EntityId): Route | undefined {
  const t = atlas.getAs(id, 'task');
  if (!t) return undefined;
  const tasks = live?.projection?.groups.main.tasks, x = tasks && Object.hasOwn(tasks, id) ? tasks[id] : undefined;
  const records = t.records.flatMap(r => atlas.getAs(r, 'record') ?? []).filter(r => r.task === id);
  const started = records.find(r => r.recordKind === 'start' || r.recordKind === 'single');
  const ended = endsOf(records), last = Math.max(0, ...ended.keys());
  if (!started && !t.started && last === 0 && (x?.start ?? 'none') === 'none') return undefined;

  const cancelled = t.work === 'CANCELLED', closed = !cancelled && (x ? x.closed : t.work === 'COMPLETE');
  const single = started?.recordKind === 'single' || (x?.start === 'pending' && x.batch !== null);
  const [project, stage] = id.split('/');
  const plan: PlanStage = planOf(atlas, project, stage), read = new Set(records.map(r => r.path ?? r.id));
  // Of a past day the records are that day's.
  const own: PlanStage = { ...plan, records: plan.records.filter(r => r.task === id && read.has(r.path)) };
  const batches = batchPlan(own, id)?.batches, planned = Math.max(0, ...Object.keys(batches ?? {}).map(Number));
  const flying = x && inProgress(x) && x.batch !== null && !recordMerged(own, id, x.batch) ? x.batch : undefined;

  const next = live ? stagesOf(atlas, live).flatMap(s => s.next.tasks.get(id) ?? [])[0] : undefined, step = next?.step;
  const row = live ? board(atlas, live).projects.get(project)?.rows?.find(r => r.task === id) : undefined;
  const ticked = (key: EntityId) => (x ? x.checked.includes(key.slice(key.lastIndexOf('#') + 1)) : !!atlas.getAs(key, 'criterion')?.checked);
  const waitsForStart = x?.start === 'pending' && !single;
  /** The batch the task is at or comes to next; undefined: it is over, at its start or at its close. The last one goes on until its record is merged, though the close may be claimed with that. */
  const at = closed || cancelled || waitsForStart || step?.kind === 'close' || (step?.kind === 'close-pending' && flying === undefined) ? undefined
    : flying ?? (step?.kind === 'open-batch' && step.batch ? step.batch : last < planned || !t.criteria.every(ticked) ? last + 1 : undefined);

  /** Why it stands still, where it does. */
  const still = x?.paused ? '已暂停' : x?.stopped ? '停下了'
    : flying === undefined && next?.slot.idle ? '等交给它的发现'
    : step?.kind === 'unblock' || step?.kind === 'not-runnable' ? stepText(step)
    : !x && t.work === 'BLOCKED' ? '阻塞' : undefined;
  const here = (stop: Pick<Stop, 'key' | 'name'>, note = row?.phase): Stop => {
    const says = still ?? note;
    return { ...stop, state: still ? 'held' : 'now', ...(says ? { note: says } : {}) };
  };

  const first = { key: 'start', name: '开工' };
  const stops: Stop[] = [
    waitsForStart ? here(first, '等开工记录合并') : started ? { ...first, state: 'done', ...of(started) }
      : t.started ? { ...first, state: 'done', day: t.started } : single ? { ...first, state: 'done', note: '随这一份记录合并' } : { ...first, state: 'unread' },
  ];
  const closing = closed ? closingRecord(atlas, id) : undefined;
  /** Its close is claimed or confirmed, and the record of that is not here: what batches it is of nobody can tell. */
  const unseen = step?.kind === 'close-pending' || (closed && !closing);
  for (let k = 1; k <= Math.max(last, planned, flying ?? 0, at ?? 0, unseen ? x?.batch ?? 0 : 0); k++) {
    const stop = { key: String(k), name: `批 ${k}` }, end = ended.get(k);
    if (k === at) stops.push(here(stop));
    else if (end) {
      stops.push({ ...stop, state: 'done', ...of(end), ...(end.recordKind === 'stop' ? { note: '停下过' } : {}) });
    } else stops.push({ ...stop, state: (unseen && k > last) || (!closed && !cancelled && k < Math.max(last, flying ?? 0)) ? 'unread' : closed || cancelled ? 'none' : 'ahead' });
  }
  const over = { key: 'close', name: '关闭' };
  stops.push(cancelled ? { key: 'cancel', name: '取消', state: 'done', ...(t.cancelled?.day ? { day: t.cancelled.day } : {}) }
    : closed ? { ...over, state: 'done', ...(closing ? of(closing) : t.closed ? { day: t.closed } : { note: '关闭记录没有读到' }) }
    : at === undefined && !waitsForStart ? here(over, step?.kind === 'close-pending' ? '等关闭记录合并' : row?.phase)
    : { ...over, state: 'ahead', ...(step?.kind === 'close-pending' ? { note: '等关闭记录合并' } : {}) });

  const note = single ? '这个任务只有一批、一份记录'
    : closed && last === 0 ? '没有读到各批的记录'
    : waitsForStart ? '分几批写在开工记录里，合并了才读得到'
    : batches || at === undefined || step?.kind === 'close-pending' ? undefined : '记录没有写分几批，后面还有几批不知道';
  return { stops, ...(note ? { note } : {}) };
}

const of = (r: HistoryRecord): Pick<Stop, 'day' | 'record'> => ({ ...(r.day ?? r.fileDay ? { day: r.day ?? r.fileDay } : {}), record: r.id });

/** The record each batch ended with. A decision may be recorded in the middle of a batch and ends it only where nothing else does. */
function endsOf(records: readonly HistoryRecord[]): Map<number, HistoryRecord> {
  const out = new Map<number, HistoryRecord>();
  for (const r of records) {
    if (r.batch !== undefined && BATCH_KINDS.has(r.recordKind) && (!out.has(r.batch) || r.recordKind !== 'decision')) out.set(r.batch, r);
  }
  return out;
}
