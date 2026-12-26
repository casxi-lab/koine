// What the progress board needs beyond ./sample.ts (koine/0.4/A01/T02 D1), so that each column has a task: one of a
// switched project that waits for another, one whose start record is not merged, and of the project that is not switched one
// for each column the bundle alone can fill. Invented, as the other samples.

import type { Core } from '../../../shared/model.ts';
import type { BoardLive } from '../../../src/board/steps.ts';
import type { EventDraft } from '../../lib/ledger-branch.ts';
import { core, drafts, event, live } from './sample.ts';

const A = 'koine/0.4/A00', B = 'koine/0.4/A01', U = 'kosmo/0.1/F00';

/** The record an event of ./sample.ts says closed a task; the bundle of that sample does not have it. */
export const closingPath = (task: string) => drafts.find(d => d.type === 'claim.confirm' && d.subject === task && d.payload.claim === 'close')!.payload.record as string;
/** The record that closed a task, as the bundle has it. */
export const closing = (task: string, addedAt: string, id: string) => ({
  id, path: id, kind: 'record', project: task.split('/')[0], dir: task.split('/')[0], title: 'close', recordKind: 'close', task, tasks: [task],
  checked: [], progress: {}, closes: true, fromFrontMatter: true, addedAt,
});

const planned = core.entities.find(e => e.id === `${U}/T01`)!;
/** T00 and T01 are in ./sample.ts, and OD-U01 names both: T00 is in progress, T01 has not begun. */
const kosmo = [
  { ...planned, id: `${U}/T02`, title: '外框', queue: 3, work: 'IN PROGRESS' },
  { ...planned, id: `${U}/T03`, title: '背光', queue: 4, work: 'BLOCKED', started: '2026-12-20' },
  { ...planned, id: `${U}/T04`, title: '合盖', queue: 5, work: 'BLOCKED' }, // never begun
  { ...planned, id: `${U}/T05`, title: '图标', queue: 6, work: 'COMPLETE' },
  { ...planned, id: `${U}/T06`, title: '字体', queue: 7, work: 'COMPLETE' },
];
export const columnsCore = {
  ...core,
  entities: [
    ...core.entities, ...kosmo,
    closing(`${U}/T05`, '2026-12-24T09:00:00Z', 'progress/history/kosmo/2026-12-24-f00-t05-close.md'), // 1:00 of the day the sample is read on
    closing(`${U}/T06`, '2026-12-24T07:00:00Z', 'progress/history/kosmo/2026-12-23-f00-t06-close.md'), // 23:00 of the day before
  ],
} as unknown as Core;

export const waiting = (task: string, on: string) => event('wait.set', task, { reason: 'prerequisite', criteria: [], on, until: '关闭' });
export const proposed = (task: string) => event('claim.propose', task, { claim: 'start', record: 'progress/history/koine/2026-12-24-start.md', values: {} });
export const columnsDrafts: EventDraft[] = [waiting(`${A}/T02`, `${B}/T01`), proposed(`${B}/T03`)];

/** What a page holds after the events of ./sample.ts, these and then `more`. */
export const columnsLive = (o: Partial<BoardLive> = {}, more: readonly EventDraft[] = []): BoardLive => live(o, [...columnsDrafts, ...more]);
