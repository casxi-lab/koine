// The sessions that lead a project's stage, and the handing over from one to the next (koine/0.4/A03/T01, design rows 46 and 51 to 53): `leads.json` in the launcher's
// state directory, written whole each time as the roster is. They are not in the roster, for a launcher from before this would take each for one of a task, and count it.
// That launcher does not read this file. In the journal a handing over has the lines of any other command; how far it is stands here.
//
// Each step is here before it is done, and before the journal has the line of it, so that whatever stops the launcher, the next one goes on from here: it opens no second
// session, stops none twice and says nothing twice. For that
// - a command is here (`begin`) before the journal says that it was received. One that the journal does not have was never begun, and is dropped;
// - that something is to be said is here, with the line of the journal that will say so (`toBeSent`). Where the journal is not that long, it was not said;
// - what came of it is here (`end`) before the journal says it, and the command is dropped from here (`over`) once that does.
//
// The file goes with the journal by the place that is written down in it, as the roster's is, but it has to keep up with it: `save` follows each line of the journal, of
// whatever command (`Journal.onLine`). So it is at most the one line behind that a launcher was stopped after. One that is further behind is an older copy, or a launcher without it has run since: then
// nobody can tell what was done of a handing over, nor in a session that had left a note. What is under way is lost (`lost`), as where the file is gone, and no note is kept.
// A file that is there and is damaged keeps the launcher from starting, as with the roster.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import { isObj } from '../shared/ledger/validate.ts';
import type { Tuned } from './config.ts';
import type { Kept, Lengths, Note } from './handoff-notes.ts';
import { type Command, isOpen, type Journal, type Place } from './journal.ts';
import type { Became } from './protocol.ts';
import type { Run } from './roster.ts';

/** A session that leads a stage, which the launcher has opened for one that handed over. */
export interface Lead extends Tuned {
  /** Claude Code's id of the session: a UUID the launcher made. */
  id: string;
  /** `koine/0.4` */
  stage: string;
  account: number;
  workspace: string;
  run?: Run;
  /** The version of Claude Code when it was ready last; none, it never was, and the one before it still leads the stage. */
  version?: string;
  /** The session that it was opened to take over from. */
  from: Party;
  /** The one that was opened to take over from it, and when that was ready (UTC, to the second). */
  handed?: Required<Party> & { at: string };
  /** The note that still counts when it is to hand over again. */
  kept?: Kept;
  /** Its last handing over came to nothing, and it was not told so yet: that is said once, when it is started again (design row 18). */
  failed?: true;
}
/** Of a session of the app that is gone and has no record that could be found, `id` is its first eight characters, as the command has them, and there is no `account`. */
export interface Party { id: string; account?: number }

/** What was done last, or is about to be. A handing over from a session that has stopped begins at `opening`. */
export type HandoverStep =
  | 'asked' // the old session is to write its note
  | 'handed' // it has said that the note is done, and that is there: it is stopped once it is at rest
  | 'stopping'
  | 'opening' // its process is gone, and the new session is opened
  | 'told'; // that one is ready, and is to take over

export interface Handover {
  /** Of its command. */
  digest: string;
  number: string;
  stage: string;
  /** Of the new session. */
  account: number;
  /** `app`: one that somebody has opened in the app. The launcher neither asks it for a note nor stops it. */
  old: Party & { app?: true };
  step: HandoverStep;
  /** The note that the new session is told of. */
  note?: Note;
  /** How long the old session's record was once its process had ended; none where that cannot be compared. */
  record?: Lengths;
  /** The new session's id. */
  next?: string;
  /** There was another of the stage when that one was ready (`elsewhere`), or may have been (`unread-3`): it is stopped again, and was told nothing. */
  beside?: string;
  last?: Saying;
  /** The new session has said what it did of each step. The site may have that by now, and it is known here alone. */
  replied?: true;
  /** What came of it, which the journal may not have yet. */
  end?: Became;
}
/** What was to be said last. How it came each time the session's record says, and not this file. */
export interface Saying {
  /** In which of the two sessions. */
  to: 'old' | 'new';
  /** How often it was to be there, with this time. */
  seq: number;
  /** The line of the journal that says it. */
  line: number;
}

/** A session of the app whose handing over came to nothing, and the note of it that still counts. */
export interface Apart { id: string; stage: string; kept: Kept }

/** How many of those that have handed over are kept of each stage. The conversations of the others are still in their accounts. */
const KEPT = 3;

export class Leads {
  /** In the order in which they were opened. */
  sessions: Lead[] = [];
  /** Those that are under way. */
  handovers: Handover[] = [];
  apps: Apart[] = [];
  /** It was older than the journal. */
  readonly isOld: boolean;
  private readonly file: string;
  private readonly journal: Journal;
  private readonly now: () => number;
  private readonly write: typeof writeWhole;
  private isThere: boolean;
  /** It is the one line behind that a launcher was stopped after. */
  private isBehind = false;

  /** To be read before this process writes anything into the journal. */
  constructor(dir: string, journal: Journal, now: () => number, write: typeof writeWhole = writeWhole) {
    this.file = path.join(dir, 'leads.json');
    this.journal = journal;
    this.now = now;
    this.write = write;
    this.isThere = existsSync(this.file);
    this.isOld = this.isThere && !this.read();
    const before = this.handovers, { commands, place: { lines } } = journal;
    this.handovers = before.filter(h => {
      const c = commands.get(h.digest);
      return c !== undefined && isOpen(c);
    });
    const unsaid = this.handovers.filter(h => h.last !== undefined && h.last.line > lines);
    for (const h of unsaid) h.last = h.last!.seq > 1 ? { ...h.last!, seq: h.last!.seq - 1, line: lines } : undefined;
    // At once: the next line of the journal would pass for the one that was not written, and after two lines more it would be an older copy.
    if (this.isOld || this.isBehind || unsaid.length > 0 || this.handovers.length < before.length) this.save();
  }

  /** Whether it goes with the journal as it is; else what only holds while it does is left out. */
  private read(): boolean {
    let v: unknown;
    try {
      v = JSON.parse(readFileSync(this.file, 'utf8'));
      if (!isObj(v) || ![v.sessions, v.handovers, v.apps].every(x => Array.isArray(x)) || !isObj(v.journal)) throw new Error('it is not as it was written');
    } catch (e) {
      throw new Error(`${this.file} is damaged: ${(e as Error).message}`);
    }
    const is = v as unknown as Pick<Leads, 'sessions' | 'handovers' | 'apps'> & { journal: Place }, { journal } = this;
    this.sessions = is.sessions;
    if (journal.has(is.journal) && journal.place.lines - is.journal.lines <= 1) {
      this.handovers = is.handovers;
      this.apps = is.apps;
      this.isBehind = journal.place.lines > is.journal.lines;
      return true;
    }
    for (const s of this.sessions) delete s.kept;
    return false;
  }

  /** Nothing is written before there is something to write: who hands nothing over has no such file. */
  save(): void {
    const { sessions, handovers, apps, journal: { place } } = this;
    if (!this.isThere && sessions.length + handovers.length === 0) return;
    this.write(this.file, `${JSON.stringify({ sessions, handovers, apps, journal: place }, null, 1)}\n`);
    this.isThere = true;
  }

  byId = (id: string | undefined): Lead | undefined => this.sessions.find(s => s.id === id);
  remove(s: Lead): void {
    this.sessions = this.sessions.filter(o => o !== s);
    this.save();
  }
  of = (digest: string): Handover | undefined => this.handovers.find(h => h.digest === digest);
  /** The one of a stage that was opened last, and so the one that leads it: one that never was ready is not, nor one that is still to be told to. */
  lastOf = (stage: string): Lead | undefined => this.sessions.findLast(s => s.stage === stage && s.version !== undefined && !this.handovers.some(h => h.next === s.id && h.step === 'opening'));
  /** The handings over that are under way by the journal, and of which nothing is here: nobody can tell what was done. */
  get lost(): Command[] {
    return this.journal.open().filter(c => c.kind === 'handoff' && !this.of(c.digest));
  }

  // How a handing over goes on. What is not here is changed where it is known, and saved.

  begin(h: Handover): void {
    this.handovers.push(h);
    this.save();
  }

  /** That it is said now, for the first time to this one of the two or once more: right before the journal's line. */
  toBeSent(h: Handover, to: Saying['to']): void {
    h.last = { to, seq: this.saidTo(h, to) + 1, line: this.journal.place.lines + 1 };
    this.save();
  }
  /** How often it was said to this one of the two. */
  saidTo = ({ last }: Handover, to: Saying['to']): number => (last?.to === to ? last.seq : 0);

  /** The new session, before it is opened, in the place of one that was only half opened. */
  toBeOpened(h: Handover, s: Lead): void {
    this.sessions = [...this.sessions.filter(o => o.id !== h.next), s];
    h.step = 'opening';
    h.next = s.id;
    this.save();
  }

  /** The new session is ready. From now on it is the one that leads the stage, whatever comes of the handing over. */
  opened(h: Handover): void {
    h.step = 'told';
    this.handOn(h);
    this.save();
  }

  /** What came of it. `record` has to be there by now where the old session has stopped. */
  end(h: Handover, end: Became): void {
    h.end = end;
    if (!this.handOn(h)) {
      const old = this.byId(h.old.id), next = this.byId(h.next), kept = h.record && { ...(h.note ?? { number: h.number, partial: true as const }), record: h.record };
      // One that does not end is still there, and was told nothing: it is as one that never was ready.
      delete next?.version;
      this.sessions = this.sessions.filter(s => s.id !== h.next || s.run !== undefined);
      this.apps = this.apps.filter(a => a.id !== h.old.id);
      if (old) Object.assign(old, { kept, failed: true });
      else if (kept) this.apps.push({ id: h.old.id, stage: h.stage, kept });
    }
    this.save();
  }

  /** The journal has it. */
  over(h: Handover): void {
    this.handovers = this.handovers.filter(o => o !== h);
    this.save();
  }

  /** Whether there is a new session that was ready and is told to take over; then the old one has handed over. */
  private handOn(h: Handover): boolean {
    const next = this.byId(h.next), old = this.byId(h.old.id);
    if (next?.version === undefined || h.step === 'opening') return false;
    if (old) {
      old.handed ??= { id: next.id, account: next.account, at: new Date(this.now()).toISOString().replace(/\.\d+Z$/, 'Z') };
      delete old.kept;
      delete old.failed;
    }
    this.apps = this.apps.filter(a => a.id !== h.old.id);
    const earlier = this.sessions.filter(s => s.stage === h.stage && s.handed).slice(0, -KEPT);
    this.sessions = this.sessions.filter(s => s.run || !earlier.includes(s)); // the owner may have started one again
    return true;
  }
}
