// The board's part of the ledger, as the server cuts it for `GET /api/live?view=board` (deploy/atlas_server/live.py) and by
// the same table (deploy/atlas_server/board_view.json). For the tests: the two are held to one sample
// (tests/fixtures/ledger/board-view.json, ./fixtures.ts), and the site is given the answers such a server gives.

import { readFileSync } from 'node:fs';
import type { Group, LedgerEvent, Projection } from '../shared/ledger/projection.ts';

/** Of a map of a group: which entries stay (all of them), and which of their fields (all of them). A map without a rule is empty. */
interface Rule { where?: Record<string, string[]>; fields?: string[] }
interface Parts { fields: string[]; payload: string[] }
interface View { groups: Record<string, Record<string, Rule>>; events: Parts & { last: number; of: Record<string, Parts> } }

export const VIEW = JSON.parse(readFileSync(new URL('../deploy/atlas_server/board_view.json', import.meta.url), 'utf8')) as View;

type Fields = Record<string, unknown>;
const pick = (from: Fields, keys: readonly string[]): Fields => Object.fromEntries(keys.filter(k => from[k] !== undefined).map(k => [k, from[k]]));

function kept(rule: Rule | undefined, held: Record<string, Fields>): Record<string, Fields> {
  if (!rule) return {};
  const stays = (x: Fields) => Object.entries(rule.where ?? {}).every(([f, some]) => some.includes(String(x[f])));
  return Object.fromEntries(Object.entries(held).filter(([, x]) => stays(x)).map(([k, x]) => [k, rule.fields ? pick(x, rule.fields) : x]));
}

export function boardProjection(p: Projection): Projection {
  const cut = (name: string, g: Group): Group =>
    Object.fromEntries(Object.entries(g).map(([part, held]) => [part, kept(VIEW.groups[name]?.[part], held as Record<string, Fields>)])) as unknown as Group;
  return { ...p, groups: { main: cut('main', p.groups.main), shadow: cut('shadow', p.groups.shadow) } };
}

export function boardEvent(e: LedgerEvent): LedgerEvent {
  const { fields, payload, of } = VIEW.events, more = of[e.type];
  return { ...pick(e, [...fields, ...(more?.fields ?? [])]), payload: pick(e.payload, [...payload, ...(more?.payload ?? [])]) } as unknown as LedgerEvent;
}

/** The last of the events (those with the seqs 1, 2, …), as the answer has them. */
export function boardRecent(events: readonly LedgerEvent[]): { after: number; events: LedgerEvent[] } {
  const last = events.slice(-VIEW.events.last);
  return { after: events.length - last.length, events: last.map(boardEvent) };
}
