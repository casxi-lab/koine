// What the tests of the sessions in the Antigravity App have in common (koine/0.4/A02/T04): a launcher with an App that is made up (fake-app.ts), and a session that is at work there.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, expect } from 'vitest';
import { Antigravity, type Conversation } from '../antigravity.ts';
import type { AppReport, SyncAnswer } from '../protocol.ts';
import { FakeApp, type Fault, TOKEN } from './fake-app.ts';
import { BRIEF, removeDirs, Rig } from './world.ts';

// Of an open stop that has no session any more the launcher says that it is done: so nothing is open of one that is taken away, in all of these.
const its = Antigravity.prototype as unknown as { remove(s: Conversation): void; openOf(s: Conversation): unknown[] }, { remove } = its;
its.remove = function (s) {
  expect(this.openOf(s), 'what is open of a session that is taken away').toEqual([]);
  remove.call(this, s);
};

export const apps: FakeApp[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
  removeDirs();
});

export type InApp = Rig & { app: FakeApp };
type Done = Awaited<ReturnType<Rig['do']>>;
export async function rig(): Promise<InApp> {
  const app = await FakeApp.start();
  apps.push(app);
  return new Rig({}, app) as InApp;
}
export const START = { body: { workspace: 'antigravity' } }, TITLE = 'Koine 0.4 A02/T01';
export const report = async (r: Rig): Promise<AppReport> => ((await r.launcher.handle({ op: 'sync', tasks: {}, done: [], commands: [], antigravity: true })) as SyncAnswer).antigravity!;
export const nameOf = (r: Rig, i = -1): string => r.launcher.antigravity.sessions.at(i)!.id.slice(0, 8);
export const stop = (r: Rig, name = nameOf(r)): Promise<Done> => r.do('stop', { target: { session: name } });
/** In short: the state, the reason and the detail. */
export const of = async (r: Rig, c: { digest: string }): Promise<string> => {
  const { state, reason, detail, over } = (await r.of(c)) as Record<string, unknown>;
  return [state, reason, detail, over && 'over'].filter(Boolean).join(' ');
};
/** One call that goes wrong, or so many of them. */
export const once = (method: string, fault: Fault, times = 1): FakeApp['fault'] => m => (m === method && times-- > 0 ? fault : undefined);
/** A session that is at work on its first words. */
export async function opened(): Promise<InApp & { start_: Done }> {
  const r = await rig(), start = await r.do('dispatch', START);
  await r.pass(8);
  expect(await of(r, start)).toBe('delivered app-ledger');
  return Object.assign(r, { start_: start });
}
/** The same at rest: its first turn is over, and the ledger has what it was for. */
export async function rested(): Promise<Awaited<ReturnType<typeof opened>>> {
  const r = await opened();
  r.app.last.finish();
  await r.sync([], {}, undefined, [r.start_.digest]);
  await r.pass(6);
  return r;
}
/** The token, the addresses and the ids of the App, and what was signed, are in no file of the launcher's but the ids in one, in no log, nothing of what was `seen` of its answers, and no process. */
export function unseen(r: InApp, seen: unknown[]): void {
  const { state } = r.config, files = readdirSync(state), own = readFileSync(path.join(state, 'antigravity.json'), 'utf8');
  expect(files).toEqual(expect.arrayContaining(['antigravity.json', 'journal.jsonl', 'roster.json']));
  expect([r.app.talks.every(t => own.includes(t.id)), own.includes('ark-')]).toEqual([true, false]);
  const rest = files.filter(f => f !== 'antigravity.json').map(f => readFileSync(path.join(state, f), 'utf8'));
  for (const mark of [TOKEN, 'mark-', 'Mark-', ...r.app.talks.map(t => t.id)]) expect(JSON.stringify([rest, r.log, seen, r.world.claudes.map(c => c.argv), process.argv, process.env]), mark).not.toContain(mark);
  expect(JSON.stringify([own, rest, r.log, seen])).not.toContain(BRIEF.split('\n')[0]);
}
