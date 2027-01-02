// What `leads.json` keeps of the sessions that lead a stage and of a handing over, and what the next launcher makes of it (leads.ts; koine/0.4/A03/T01, design rows 46, 52 and
// 53), with a journal beside it as the launcher writes one.

import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { writeWhole } from '../../ledger/agent/store.ts';
import { Journal, type Line } from '../journal.ts';
import { type Handover, type Lead, Leads } from '../leads.ts';
import { at, removeDirs, START, tempDir } from './world.ts';

const STAGE = 'koine/0.4', A = '1'.repeat(64), B = '2'.repeat(64), number = (digest: string) => `cmd-20270115T083000Z-${digest.slice(0, 8)}`;
const tuned = { model: 'sample-6', effort: 'low', ultracode: false, workspace: 'shared' };
const lead = (id: string, more: Partial<Lead> = {}): Lead => ({ id, stage: STAGE, account: 1, ...tuned, version: '2.1.358', from: { id: 'of the app' }, ...more });
const handover = (more: Partial<Handover> = {}): Handover => ({ digest: A, number: number(A), stage: STAGE, account: 2, old: { id: 'old', account: 1 }, step: 'asked', ...more });
const kept = { number: 'cmd-20270114T083000Z-00000000', file: '2027-01-14-project.md', record: { 1: [5000] } };

let dir: string, journal: Journal, leads: Leads, now: number;
/** What the launcher is stopped at: the writing of the file, before it or after. */
let fails: 'before' | 'after' | undefined;
class Stopped extends Error {}
const file = () => path.join(dir, 'leads.json'), onDisk = () => JSON.parse(readFileSync(file(), 'utf8')) as Pick<Leads, 'sessions' | 'handovers' | 'apps'>;
/** A launcher that starts, from what is on the disk. */
function start(): Leads {
  journal?.close();
  journal = new Journal(dir, () => now);
  return (leads = new Leads(dir, journal, () => now, (f, text) => {
    if (fails === 'before') throw new Stopped();
    writeWhole(f, text);
    if (fails === 'after') throw new Stopped();
  }));
}
/** A line of the journal, with which the file keeps up. */
function line(l: Line, keepsUp = true): void {
  journal.write(l);
  if (keepsUp) leads.save();
}
const received = (digest: string, kind = 'handoff') => line({ what: 'received', digest, number: number(digest), kind, signed: at(0), session: 'old', task: STAGE });
const result = (digest: string, keepsUp = true) => line({ what: 'result', digest, state: 'done' }, keepsUp);
/** Say it in one of the two, as the launcher does. */
function say(h: Handover, to: 'old' | 'new'): void {
  leads.toBeSent(h, to);
  line({ what: 'sending', digest: h.digest, seq: h.last!.seq, from: 0 });
}
/** A handing over that was taken. */
function begun(more: Partial<Handover> = {}): Handover {
  const h = handover(more);
  leads.begin(h);
  received(h.digest);
  return h;
}

beforeEach(() => {
  [dir, now, fails] = [tempDir(), START, undefined];
  journal = undefined!;
  start();
});
afterEach(() => {
  journal.close();
  removeDirs();
});

describe('what is kept', () => {
  it('design row 52: all that there is to know of each comes back as it was', () => {
    const run = { pid: 4000, start: '1800000000.000001', by: A, ready: true, ultracode: false };
    leads.sessions = [lead('old', { run, handed: { id: 'new', account: 2, at: at(9) } }), lead('idle', { stage: 'kalyx/0.3', version: undefined, from: { id: '0a1b2c3d', account: 4 }, kept, failed: true })];
    leads.apps = [{ id: 'app', stage: 'krepi/0.1', kept: { number: number(B), partial: true, record: { 1: [3, 4], 4: [5] } } }];
    begun({ step: 'told', old: { id: 'app', app: true }, note: { number: number(A), file: '2027-01-15-project.md', partial: true }, record: { 1: [3] }, next: 'new', replied: true, end: { state: 'not-followed', reason: 'stuck', detail: 'told' } });
    say(leads.handovers[0], 'old');
    const { sessions, handovers, apps } = structuredClone({ sessions: leads.sessions, handovers: leads.handovers, apps: leads.apps });
    start();
    expect({ sessions: leads.sessions, handovers: leads.handovers, apps: leads.apps }).toEqual({ sessions, handovers, apps });
    expect(leads).toMatchObject({ isOld: false, lost: [] });
  });

  it('there is no file, and nothing of it in any other, until there is something to keep', () => {
    line({ what: 'received', digest: B, number: number(B), kind: 'stop', signed: at(0) });
    start().save();
    expect(readdirSync(dir)).toEqual(['journal.jsonl']);
    begun();
    expect(readdirSync(dir)).toEqual(['journal.jsonl', 'leads.json']);
    // A launcher from before it reads the journal, and has nothing of this in the roster.
    expect(new Journal(dir, () => now).open().map(c => [c.kind, c.state])).toEqual([['stop', 'received'], ['handoff', 'received']]);
  });
});

describe('design row 46: each step is there before it is done', () => {
  it('a command that the journal never said to have been received was not begun', () => {
    leads.begin(handover());
    start();
    expect([leads.handovers, leads.lost, onDisk().handovers]).toEqual([[], [], []]);
    // And where its line is there, and nothing was written after it, it is under way.
    leads.begin(handover());
    journal.write({ what: 'received', digest: A, number: number(A), kind: 'handoff', signed: at(0) });
    start();
    expect([leads.of(A)?.step, leads.lost]).toEqual(['asked', []]);
  });

  it('what was only to be said is taken back, and what the journal says was sent stands', () => {
    const h = begun();
    leads.toBeSent(h, 'old');
    expect(onDisk().handovers[0].last).toMatchObject({ to: 'old', seq: 1 });
    start();
    expect(leads.of(A)!.last).toBeUndefined();

    say(leads.of(A)!, 'old');
    start();
    expect(leads.of(A)!.last).toMatchObject({ to: 'old', seq: 1 });
    leads.toBeSent(leads.of(A)!, 'old');
    start();
    expect(leads.of(A)!.last).toMatchObject({ to: 'old', seq: 1 });
    // The journal has the line, and the launcher was stopped right after it.
    leads.toBeSent(leads.of(A)!, 'old');
    journal.write({ what: 'sending', digest: A, seq: 2, from: 0 });
    for (const _ of [1, 2]) {
      start();
      expect(leads.of(A)!.last).toMatchObject({ to: 'old', seq: 2 });
      leads.save();
    }
  });

  it('what was taken back is so on the disk, before another command has the line that it was to have', () => {
    begun();
    leads.toBeSent(leads.of(A)!, 'old');
    start();
    line({ what: 'received', digest: B, number: number(B), kind: 'stop', signed: at(0) }, false);
    start();
    expect(leads.of(A)!.last).toBeUndefined();
  });

  it('design row 50: in the new session it is said for the first time, however often it was in the old one', () => {
    const h = begun();
    for (const _ of [1, 2]) say(h, 'old');
    expect([h.last, leads.saidTo(h, 'old'), leads.saidTo(h, 'new')]).toMatchObject([{ to: 'old', seq: 2 }, 2, 0]);
    // Only to be said to the new one: then nothing was, whatever was to the other.
    leads.toBeSent(h, 'new');
    start();
    expect(leads.saidTo(leads.of(A)!, 'new')).toBe(0);
    say(leads.of(A)!, 'new');
    start();
    expect(leads.saidTo(leads.of(A)!, 'new')).toBe(1);
  });

  it('what came of one is there until the journal has it, and then it goes', () => {
    const h = begun();
    leads.end(h, { state: 'not-followed', reason: 'stuck', detail: 'asked' });
    start();
    expect(leads.of(A)!.end).toEqual({ state: 'not-followed', reason: 'stuck', detail: 'asked' });
    result(A, false);
    start();
    expect([leads.handovers, leads.lost, onDisk().handovers]).toEqual([[], [], []]);
  });

  it('the new session is there before it is opened, and one that was half opened makes room for the next', () => {
    leads.sessions = [lead('old')];
    const h = begun();
    leads.toBeOpened(h, lead('first', { version: undefined, from: { id: 'old', account: 1 } }));
    expect(onDisk()).toMatchObject({ handovers: [{ step: 'opening', next: 'first' }], sessions: [{ id: 'old' }, { id: 'first' }] });
    leads.toBeOpened(h, lead('second', { version: undefined }));
    expect(onDisk()).toMatchObject({ handovers: [{ step: 'opening', next: 'second' }], sessions: [{ id: 'old' }, { id: 'second' }] });
    expect(leads.lastOf(STAGE)?.id).toBe('old');
  });
});

describe('design row 53: where the file fails', () => {
  it('that it cannot be written ends the launcher before anything is done, and the next one has what was there', () => {
    const h = begun();
    say(h, 'old');
    const before = readFileSync(file(), 'utf8'), lines = journal.digests.length;
    fails = 'before';
    expect(() => leads.toBeSent(h, 'old')).toThrow(Stopped);
    expect([readFileSync(file(), 'utf8'), journal.digests.length]).toEqual([before, lines]);
    fails = undefined;
    start();
    expect(leads.of(A)!.last).toMatchObject({ seq: 1 });
    // So with the first of all: nothing of the command is anywhere.
    fails = 'before';
    expect(() => leads.begin(handover({ digest: B }))).toThrow(Stopped);
    fails = undefined;
    start();
    expect([leads.handovers.length, leads.lost]).toEqual([1, []]);
  });

  it('one that is not there is an empty one; what the journal has under way is lost, and nothing else of the journal is', () => {
    leads.sessions = [lead('old', { kept })];
    begun();
    begun({ digest: B });
    result(B);
    received('3'.repeat(64), 'message');
    rmSync(file());
    start();
    expect([leads.isOld, leads.sessions, leads.handovers, leads.apps]).toEqual([false, [], [], []]);
    expect(leads.lost.map(c => c.digest)).toEqual([A]);
    expect(existsSync(file())).toBe(false);
  });

  const older = () => {
    leads.sessions = [lead('old', { kept, failed: true, run: { pid: 4000, start: '1', by: A, ready: true } }), lead('other', { stage: 'kalyx/0.3', kept })];
    leads.apps = [{ id: 'app', stage: 'krepi/0.1', kept }];
    begun();
    leads.toBeOpened(leads.of(A)!, lead('new', { version: undefined }));
  };
  const isLost = () => {
    expect(leads).toMatchObject({ isOld: true, handovers: [], apps: [] });
    expect(leads.lost.map(c => c.digest)).toEqual([A]);
    // The sessions are there, each with its process: nobody opens a second one beside it.
    expect(leads.sessions.map(s => [s.id, s.run?.pid, s.failed, s.kept])).toEqual([['old', 4000, true, undefined], ['other', undefined, undefined, undefined], ['new', undefined, undefined, undefined]]);
    start();
    expect(leads).toMatchObject({ isOld: false, handovers: [], lost: [{ digest: A }] });
  };

  it('one that is older than the journal: what is under way is lost, and no note is kept', () => {
    older();
    const copy = readFileSync(file());
    say(leads.of(A)!, 'new');
    line({ what: 'received', digest: B, number: number(B), kind: 'stop', signed: at(0) });
    writeFileSync(file(), copy);
    start();
    isLost();
  });
  it('so, too, where a launcher that does not know it has written the journal meanwhile', () => {
    older();
    for (const kind of ['stop', 'pause']) line({ what: 'received', digest: kind === 'stop' ? B : '3'.repeat(64), number: number(B), kind, signed: at(0) }, false);
    start();
    isLost();
  });
  it('and where the journal is an older copy, or another one', () => {
    older();
    const copy = readFileSync(path.join(dir, 'journal.jsonl'));
    say(leads.of(A)!, 'new');
    writeFileSync(path.join(dir, 'journal.jsonl'), copy);
    start();
    isLost();
    older();
    rmSync(path.join(dir, 'journal.jsonl'));
    start();
    expect(leads).toMatchObject({ isOld: true, handovers: [], apps: [], lost: [] });
  });
  it('but for the one line that a launcher may be stopped after: that is no older one', () => {
    older();
    line({ what: 'received', digest: B, number: number(B), kind: 'stop', signed: at(0) }, false);
    start();
    expect(leads).toMatchObject({ isOld: false, lost: [], handovers: [{ step: 'opening', next: 'new' }], apps: [{ id: 'app' }] });
    expect(leads.sessions[0].kept).toEqual(kept);
    // It is no line behind from then on: the next launcher may be stopped after one, too.
    line({ what: 'received', digest: '3'.repeat(64), number: number(B), kind: 'stop', signed: at(0) }, false);
    start();
    expect(leads).toMatchObject({ isOld: false, lost: [], handovers: [{ step: 'opening', next: 'new' }] });
  });

  it.each(['', '{"sessions": [', '[]', 'null', '{}', '{"sessions": [], "handovers": [], "journal": {}}', '{"sessions": {}, "handovers": [], "apps": [], "journal": {}}', '{"sessions": [], "handovers": [], "apps": []}'])('a damaged one keeps the launcher from starting, and stays as it is: %j', text => {
    writeFileSync(file(), text);
    expect(() => start()).toThrow(/leads\.json is damaged/);
    expect(readFileSync(file(), 'utf8')).toBe(text);
  });
});

describe('who leads a stage', () => {
  /** One handing over after another, from the last of the stage to `id`, which is ready. */
  const handOn = (id: string, digest: string, stage = STAGE) => {
    const last = leads.lastOf(stage)!, h = begun({ digest, stage, old: { id: last.id, account: last.account } }), s = lead(id, { stage, account: 2, version: undefined, from: { id: last.id, account: last.account } });
    leads.toBeOpened(h, s);
    s.version = '2.1.358';
    leads.opened(h);
    result(digest);
    leads.over(h);
    return last;
  };

  it('design rows 13 and 42: the one that was opened last and was ready; the one before it has handed over, and keeps to whom and when', () => {
    leads.sessions = [lead('old', { kept, failed: true })];
    now += 5999;
    const old = handOn('new', A);
    expect(leads.lastOf(STAGE)?.id).toBe('new');
    expect(leads.lastOf('kalyx/0.3')).toBeUndefined();
    expect(old).toEqual(lead('old', { handed: { id: 'new', account: 2, at: at(5) } }));
    expect(onDisk().sessions[0]).toEqual(old);
    expect(leads.handovers).toEqual([]);
  });

  it('design row 53: of those that have handed over the last three of each stage are kept, and one that runs', () => {
    leads.sessions = [lead('s0', { run: { by: A, ready: true } }), lead('k0', { stage: 'kalyx/0.3' })];
    for (let n = 1; n <= 6; n++) handOn(`s${n}`, `${n}`.repeat(64));
    handOn('k1', '9'.repeat(64), 'kalyx/0.3');
    expect(leads.sessions.map(s => s.id)).toEqual(['s0', 'k0', 's3', 's4', 's5', 's6', 'k1']);
    expect(onDisk().sessions).toHaveLength(7);
    delete leads.byId('s0')!.run;
    handOn('s7', '7'.repeat(64));
    expect(leads.sessions.map(s => s.id)).toEqual(['k0', 's4', 's5', 's6', 'k1', 's7']);
  });
});

describe('when a handing over comes to nothing', () => {
  const unopened = { state: 'not-followed', reason: 'session-stopped', detail: 'opening' } as const, record = { 1: [6000] };
  it('design row 26: the old session keeps the note that it was asked for, where it has stopped; and it is to be told', () => {
    leads.sessions = [lead('old', { kept })];
    const h = begun({ note: { number: number(A), file: '2027-01-15-project.md' }, record });
    leads.toBeOpened(h, lead('new', { version: undefined }));
    leads.end(h, unopened);
    expect(onDisk().sessions).toEqual([lead('old', { kept: { number: number(A), file: '2027-01-15-project.md', record }, failed: true })]);
    expect(leads.lastOf(STAGE)?.id).toBe('old');
  });
  it('design row 26: by this command\'s number also where no note was found yet, and not by that of the one before', () => {
    leads.sessions = [lead('old', { kept })];
    leads.end(begun({ record }), { state: 'not-followed', reason: 'session-stopped', detail: 'asked' });
    expect(leads.byId('old')!.kept).toEqual({ number: number(A), partial: true, record });
  });
  it('design row 26: of one that was not asked, the note that was used stays, with the record as it is now', () => {
    leads.sessions = [lead('old', { kept: { ...kept, partial: true } })];
    const h = begun({ step: 'opening', note: { number: kept.number, file: kept.file, partial: true }, record });
    leads.end(h, unopened);
    expect(leads.byId('old')!.kept).toEqual({ ...kept, partial: true, record });
  });
  it('design row 25: one that runs on, or whose record cannot be compared, keeps none, and loses that of before', () => {
    leads.sessions = [lead('old', { kept })];
    leads.end(begun({ note: { number: number(A), file: '2027-01-15-project.md' } }), { state: 'not-followed', reason: 'still-running', detail: 'handed' });
    expect(onDisk().sessions).toEqual([lead('old', { failed: true })]);
  });
  it('design row 52: of a session of the app the note is kept apart, in the place of that of before, until one takes over', () => {
    const old = { id: 'app', app: true } as const, note = { number: number(A), file: '2027-01-15-project.md' };
    leads.end(begun({ old, step: 'opening', note, record }), unopened);
    expect(onDisk().apps).toEqual([{ id: 'app', stage: STAGE, kept: { ...note, record } }]);
    result(A);
    leads.over(leads.of(A)!);
    const h = begun({ digest: B, old, step: 'opening', note, record: { 1: [6000], 2: [1] } });
    leads.end(h, unopened);
    expect(onDisk().apps).toEqual([{ id: 'app', stage: STAGE, kept: { ...note, record: { 1: [6000], 2: [1] } } }]);
    const s = lead('new', { from: { id: 'app' } });
    leads.toBeOpened(h, s);
    leads.opened(h);
    expect([onDisk().apps, leads.lastOf(STAGE)]).toEqual([[], s]);
  });
  it('a new session that is half open and does not end stays, so that no other is opened beside it, and leads nothing', () => {
    leads.sessions = [lead('old')];
    const h = begun({ record }), s = lead('new', { version: undefined, run: { pid: 4001, start: '1', by: A, ready: false } });
    leads.toBeOpened(h, s);
    leads.end(h, unopened);
    expect([leads.sessions.map(o => o.id), leads.lastOf(STAGE)?.id]).toEqual([['old', 'new'], 'old']);
  });
  it('once the new one is to be told, the old one has handed over whatever comes of it', () => {
    leads.sessions = [lead('old', { kept })];
    const h = begun({ record }), s = lead('new');
    leads.toBeOpened(h, s);
    leads.opened(h);
    now += 9000;
    leads.end(h, { state: 'not-followed', reason: 'session-stopped', detail: 'told' });
    expect([leads.lastOf(STAGE)?.id, leads.byId('old')]).toEqual(['new', lead('old', { handed: { id: 'new', account: 1, at: at(0) } })]);
  });
  it.each([true, false])('states row 17: one that was ready, and was to be told nothing yet, has not taken over, whether it runs on (%s) or not: the old one leads the stage, and keeps its note', runs => {
    leads.sessions = [lead('old', { kept })];
    const h = begun({ note: { number: number(A), file: '2027-01-15-project.md' }, record });
    leads.toBeOpened(h, lead('new', runs ? { run: { pid: 4001, start: '1', by: A, ready: true } } : {}));
    expect(leads.lastOf(STAGE)?.id).toBe('old');
    leads.end(h, unopened);
    leads.over(h);
    expect([leads.sessions.map(o => [o.id, o.version === undefined]), leads.lastOf(STAGE)]).toEqual([[['old', false], ...(runs ? [['new', true]] : [])], lead('old', { kept: { number: number(A), file: '2027-01-15-project.md', record }, failed: true })]);
  });
});
