// The stage gate of a plan as a list of links (koine/0.4/A01/T00 D3): the items of the numbered list under the plan's
// heading 阶段门, each with the tasks and milestones it names, and the records that closed a task or passed a gate. What
// an item asks for is not read, and nothing here says whether it is met: only the record the gate is passed with
// says that.

import type { EntityId, HistoryRecord, ProjectId } from '../../shared/model.ts';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import type { Atlas } from '../data/atlas.ts';
import { mdToPlain } from '../lib/format.ts';
import { merged, passesGate } from './plan.ts';

export interface GateItem {
  number: number;
  /** Its lines in the plan, both included. */
  start: number;
  end: number;
  title: string;
  /** What it names, in order: a criterion as its task, a range as its members. */
  tasks: EntityId[];
  milestones: EntityId[];
}

interface Heading { depth: number; text: string; line: number }

/** The heading of the gate in a plan's own list of headings. */
export const gateHeading = <H extends Heading>(headings: readonly H[]): H | undefined => headings.find(h => h.depth === 2 && h.text.startsWith('阶段门'));

const TITLE = 60;

/** The items of the gate; none without the section or without a numbered list in it. */
export function gateItems(text: string, headings: readonly Heading[]): GateItem[] {
  const head = gateHeading(headings);
  if (!head) return [];
  const lines = text.split(/\r?\n/);
  const last = (headings.find(h => h.line > head.line && h.depth <= 2)?.line ?? lines.length + 1) - 1;
  const items: { number: number; start: number; end: number; body: string[] }[] = [];
  let fence: string | undefined;
  let blank = false;
  for (let n = head.line + 1; n <= last; n++) {
    const line = lines[n - 1] ?? '';
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence !== undefined) {
      if (mark?.startsWith(fence) && line.trim() === mark) fence = undefined;
      if (items.length > 0) items[items.length - 1].end = n;
      continue;
    }
    const item = /^(\d+)[.)]\s+(.*)$/.exec(line);
    // The list goes on with its next item, an indented line, or a line right under a paragraph's.
    if (item) items.push({ number: Number(item[1]), start: n, end: n, body: [item[2]] });
    else if (items.length > 0 && line.trim() !== '') {
      if (blank && !/^\s/.test(line)) break;
      const own = items[items.length - 1];
      own.end = n;
      if (!mark) own.body.push(line.trim());
    }
    if (mark) fence = mark;
    blank = line.trim() === '';
  }
  return items.map(({ number, start, end, body }) => {
    const named = scanRefs(body.join('\n')).filter(r => r.kind === 'work').map(r => parseWorkId(r.id));
    const ids = (task: boolean) => [...new Set(named.flatMap(w => (w && w.isTask === task ? [w.id] : [])))];
    return { number, start, end, title: titleOf(body[0]), tasks: ids(true), milestones: ids(false) };
  });
}

/** The bold words an item begins with, else what stands before its first 。：； outside brackets. */
function titleOf(line: string): string {
  const bold = /^\*\*(.+?)\*\*/.exec(line)?.[1];
  return mdToPlain(bold ?? line.slice(0, stop(line)), TITLE).replace(/[。：:；;，,]+$/, '');
}

function stop(line: string): number {
  let depth = 0;
  let code = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '`') code = !code;
    else if (code) continue;
    else if ('（(“「['.includes(line[i])) depth++;
    else if ('）)”」]'.includes(line[i])) depth = Math.max(0, depth - 1);
    else if (depth === 0 && '。：；'.includes(line[i])) return i;
  }
  return line.length;
}

const closings = new WeakMap<Atlas, Map<EntityId, HistoryRecord>>();

/** The record that closed a task: of several the one merged last, as after a task was reopened. */
export function closingRecord(atlas: Atlas, task: EntityId): HistoryRecord | undefined {
  let by = closings.get(atlas);
  if (!by) {
    const closing = atlas.ofKind('record').filter(r => r.closes && r.task).sort(merged);
    closings.set(atlas, (by = new Map(closing.map(r => [r.task!, r]))));
  }
  return by.get(task);
}

/** The record a stage's gate was passed with (passesGate): its checkpoint record, of a tag set again the one merged last, or its gate record. */
export const gateRecord = (atlas: Atlas, project: ProjectId, stage: string): HistoryRecord | undefined =>
  atlas.ofKind('record').filter(r => passesGate(r, project, stage)).sort(merged).at(-1);
