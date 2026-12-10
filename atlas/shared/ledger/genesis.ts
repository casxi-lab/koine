// The facts the importer derives (koine/0.3/A05/T02 D1; koine's docs/governance/metadata.md, 事件:
// `genesis`, and 宣称与证据键, 切换之前的记录; ADR-0076 decision 11): one `genesis` event per fact, its
// subject the project key, its payload `{ fact, value, source }` with the line it was read from
// (`koine@<commit>:<path>:<line>`). This file names the facts and their keys, the one copy the
// importer, the continuous mirror, the projection, the guards and the renderer read.
//
// | fact             | value                                                                      | read from                        |
// | id.floor         | prefix, max                                                                | mentions on pages, records, ADRs |
// | milestone.row    | id, page, after, cells, work, result                                       | T08                              |
// | task.row         | id, page, after, cells, work, result                                       | T09                              |
// | slots.set        | slots, decision, date, page, cells                                         | T54                              |
// | decision.row     | id, page, table (open, decided), after, cells, date, and file, sha256 of    | T12, T13; the answer files given |
// |                  | a decided row's answer file when the import found it (koine/0.3/A05/T03)    | (ledger/import/answers.ts)       |
// | finding.row      | id, page, table (open, disposed), after, cells, stage, date, severity,      | T14                              |
// |                  | state, origin, assignees, closed_stage, and to_project, to_id, from_id      |                                  |
// |                  | when the project confirmed them                                             |                                  |
// | task.stop        | task, record, rule, until                                                  | stop records of BLOCKED tasks    |
// | task.pause       | task, record, decision                                                     | owner-pause records              |
// | wait.set         | task, reason, criteria, on, until                                          | koine's 下一步 tags (T10)         |
// | section.intro    | section (the table kind), page, lines                                      | the intro of one of the seven    |
// |                  |                                                                            | sections of the stage page       |
//
// `cells` are the row's cells as written, trimmed, with relative links rebased to the repository
// root (a leading `/`; ADR-0082 decision 18); `after` is the key of the row before it in the same
// table of the same page (null for the first), so a rendered page keeps the page's order and a
// moved row changes one or two facts, not all the rows after it. A fact the continuous mirror no
// longer finds is written again with its key and `removed: true`. Values no evidence key carries are
// `—` (rule, until, decision, on), never read from prose (共用判据 AT).
//
// The projection (projection.ts and the server's) reads the facts named after an event kind as that
// kind would act (`slots.set`, `wait.set`, `task.stop`, `task.pause`) and `decision.row` as a
// decision asked (open) or answered (decided), so the guards, T56, T57 and T60 see what was imported
// (T60's initial value, OD-D285 question 2; T57's answer_file and sha256 from a decided row's `file`
// and `sha256`); the rows and the intros (`lines`, as written, links
// rebased to the root as `cells`; DD-241) are read by the renderer.

import { groupOfEvent, type LedgerEvent } from './projection.ts';
import type { LedgerSpec } from './spec.ts';

export const GENESIS_FACTS = [
  'id.floor', 'milestone.row', 'task.row', 'slots.set', 'decision.row', 'finding.row', 'task.stop', 'task.pause', 'wait.set',
  'section.intro',
] as const;
export type GenesisFact = (typeof GENESIS_FACTS)[number];

/** The value a fact is kept under, per project: a row's id, a task, a prefix, or '' (one per project). */
export function factKey(fact: string, value: Record<string, unknown>): string | undefined {
  switch (fact) {
    case 'id.floor': return typeof value.prefix === 'string' ? value.prefix : undefined;
    case 'milestone.row':
    case 'task.row':
    case 'decision.row':
    case 'finding.row': return typeof value.id === 'string' ? value.id : undefined;
    case 'task.stop':
    case 'task.pause':
    case 'wait.set': return typeof value.task === 'string' ? value.task : undefined;
    case 'slots.set': return '';
    case 'section.intro': return typeof value.section === 'string' ? value.section : undefined;
    default: return undefined;
  }
}

/** A fact in force: its value, the seq of the genesis that gave it and the line it was read from. */
export interface Fact { fact: string; key: string; value: Record<string, unknown>; seq: number; source: string }

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * The genesis facts in force in the main group, by project, then `fact\u0000key`: the last genesis of
 * each fact and key (the importer's and the mirror's, mode `derived`), without the removed ones.
 */
export function genesisFacts(spec: LedgerSpec, events: readonly LedgerEvent[]): Map<string, Map<string, Fact>> {
  const out = new Map<string, Map<string, Fact>>();
  for (const ev of events) genesisStep(spec, out, ev);
  return out;
}

/** One event of `genesisFacts`, in seq order (the incremental index of shared/ledger/facts.ts applies it too). */
export function genesisStep(spec: LedgerSpec, out: Map<string, Map<string, Fact>>, ev: LedgerEvent): void {
  if (ev.type !== 'genesis' || groupOfEvent(spec, ev) !== 'main' || !isObj(ev.payload)) return;
  const fact = ev.payload.fact;
  const value = ev.payload.value;
  if (typeof fact !== 'string' || !isObj(value)) return;
  const key = factKey(fact, value);
  if (key === undefined) return;
  let m = out.get(ev.subject);
  if (!m) out.set(ev.subject, (m = new Map()));
  const k = `${fact}\u0000${key}`;
  if (value.removed === true) m.delete(k);
  else m.set(k, { fact, key, value, seq: ev.seq, source: typeof ev.payload.source === 'string' ? ev.payload.source : '' });
}

/** One fact in force, or undefined. */
export function factOf(facts: Map<string, Map<string, Fact>>, project: string, fact: string, key: string): Fact | undefined {
  return facts.get(project)?.get(`${fact}\u0000${key}`);
}
