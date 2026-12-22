// The export of the ledger to koine's `ledger` branch (koine's docs/governance/metadata.md, 导出、对账与
// 重建 and 台账导出的文件; ADR-0076 decisions 6, 8 and 9; koine/0.3/A05/T00 D4, inventory rows 69–80).
// It runs in the ledger agent's process: `tick()` is called on a timer of at most 30 seconds, and a
// tick that finds new events exports them all in one commit.
//
// A tick:
// 1. reads the remote `ledger` (repo.ts: `ls-remote`, and a fetch only when it moved) and, when it
//    moved or at the first tick, loads what it holds (branch.ts): nothing but the export's own files
//    (review M2: a `.github/` someone pushed would otherwise be carried into every export, and
//    pushing the branch would start it), every line of events/*.jsonl the JCS text of an event, the
//    events in seq order a chain without a gap, and HEAD.json naming the last one. While the mirror
//    holds nothing past the exported head and the export is not held, the remote is read only every
//    `remoteEveryMs` (default 5 minutes; verification R3-L5 of batch 3), not at every tick;
// 2. compares the exported head with the agent's mirror (the chain the agent stored): the mirror's
//    event at the exported seq must have the exported hash;
// 3. reads the events after the exported head from the server, up to the mirror's head, and each must
//    be the mirror's event at its seq: a server whose chain differs from the agent's is not exported
//    (mirror-mismatch);
// 4. checks the chain and each signature against the key directory of koine's main (verify.ts);
// 5. writes the events that passed: their JCS lines appended to events/<date>.jsonl, the date being
//    the later of the export's UTC date and the last events file's (review M1: a clock set back never
//    makes a name that sorts before the last one; so the files in name order and their lines in order
//    are the events in seq order; when the clock's date is the earlier, the log says so once, R3-L5),
//    the snapshots that changed (snapshot.ts) and HEAD.json (seq, hash, reconciled_through,
//    exported_at); one commit, pushed as a fast-forward.
//
// Alarms go to the log (what came from the server or a session as JSON strings, so it cannot forge a
// line; batch 2's verification L-d) and to the status the agent answers with.
//
// Snapshot files the export wrote and no longer writes (the T57–T60 files and the page of a stage
// that is no longer the project's current one, or a table it stops writing) keep their last
// content: the rules say only that snapshots are rewritten when they change. What the export wrote
// is kept as path → blob id in the agent's state (`written`, read again after a restart); without
// that record (a new installation, a lost state) the first batch takes the snapshot files on the
// branch as the export's own and says so in the log. A file under snapshot/ that the record does not
// hold, or holds with other content, and that this batch does not write, is taken out of the commit
// with the alarm `snapshot-removed` (verification R3-L1), and the export goes on. A broken chain, a bad
// signature, a mirror mismatch, a branch that does not load and a refused push pause the export
// until the agent restarts; an event no key of main covers yet holds it (it is tried again each tick,
// so it goes out once the key's PR is merged).
//
// A batch pushed is on the branch, so what the export keeps of it (the tip, the events, the head and what
// it wrote) moves on at once and together, and only then is `written` saved (koine/0.3/A05/T10 D4, DD-470:
// a save that failed in between left the head behind the branch, and the events were written again). A
// save that fails holds nothing: the status says why (`unsaved`), the log once, and each tick saves it
// again until it is saved. A restart before that reads the older record: what the export has written
// since and still writes is recorded with its next batch; a file it wrote since and writes no more (its
// stage left meanwhile) is taken for another's and out of the commit, with the alarm `snapshot-removed`.
//
// A git command of the clone that fails (every one but `ls-remote`, `fetch` and `push`), a file of the
// branch git does not read among them, holds the export too, with the alarm `git`: nothing is written or
// pushed, the next tick reads it again, and the round that gets through clears the alarm, one with nothing
// to write included. It is never taken for a file that is not there, a branch that does not load or a
// `reconciled_through` of 0 (koine/0.3/A05/T09 D2, D3; DD-456). An unreachable server, a remote git does
// not reach and an agent's mirror behind the branch are tried again without an alarm: `reason` of the
// status says why the export is held, until it is not.

import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { Unreachable, type LedgerServer } from '../agent/server.ts';
import type { KeyDirectory } from './keys.ts';
import { BranchError, loadBranch } from './branch.ts';
import { blobId, RepoGitError, type LedgerRepo } from './repo.ts';
import { Extras, snapshotFiles, type ExportView } from './snapshot.ts';
import { verifyRun, type Head } from './verify.ts';

/** The longest interval between two ticks (有新事件时 ≤30 秒一批). */
export const MAX_EVERY_MS = 30_000;

export type AlarmCode = 'chain' | 'signature' | 'no-key' | 'keys' | 'mirror-mismatch' | 'branch' | 'push-rejected' | 'snapshot-removed' | 'git';
export interface Alarm { code: AlarmCode; seq?: number; reason: string; at: string }
export interface ExportStatus {
  state: 'starting' | 'idle' | 'exported' | 'held' | 'paused';
  /** The head on the `ledger` branch. */
  head: Head;
  alarm?: Alarm;
  /** Why the export is held, when no alarm of this round says it (the server or the remote not reached, the mirror behind). */
  reason?: string;
  /** Why the record of the snapshot files it wrote is not saved, until it is; the export goes on. */
  unsaved?: string;
  /** Snapshot files left out (an unwired plan view, a page without the marker). */
  notes: string[];
}

/** Where the export keeps what it wrote under snapshot/ (path → blob id); load gives undefined before the first record. */
export interface WrittenStore {
  load(): Record<string, string> | undefined;
  save(written: Record<string, string>): void;
}

export interface ExporterDeps {
  spec(): LedgerSpec;
  /** The key directory of koine's main, or why it does not load. */
  keys(): KeyDirectory | Error;
  view(): ExportView;
  server: Pick<LedgerServer, 'after'>;
  /** The agent's mirror: the stored events in seq order. */
  mirror(): readonly LedgerEvent[];
  /**
   * The projection the agent keeps of its stored events (DD-217: one projection for the guards, the
   * numbers and the export), when it is at `seq` under `spec`; otherwise the export replays its events.
   * The agent moves it on at its next request: the export reads it before its next `await`.
   */
  projection?(seq: number, spec: LedgerSpec): Projection | undefined;
  repo: LedgerRepo;
  /** The time, `YYYY-MM-DDTHH:MM:SSZ` (injected, 护栏 8). */
  now(): string;
  /**
   * The last commit of main the reconciler reconciled whose events are all at or below `seq`, the
   * last seq this export writes (koine/0.3/A05/T01, ledger/reconcile/; review 1, L3); 0 before it
   * starts; undefined while it rebuilds a lost state, and the export keeps the value it wrote last.
   */
  reconciledThrough(seq: number): string | number | undefined;
  /** The record of what the export wrote under snapshot/ (the agent's state); kept in memory only without it. */
  written?: WrittenStore;
  /** While nothing is new, how often the remote `ledger` is looked at (default 5 minutes; verification R3-L5 of batch 3). */
  remoteEveryMs?: number;
  log?(message: string): void;
}

const PAUSING: ReadonlySet<AlarmCode> = new Set(['chain', 'signature', 'mirror-mismatch', 'branch', 'push-rejected']);
const EVENTS_DIR = 'events';

export class Exporter {
  private readonly d: ExporterDeps;
  private tip: string | null | undefined;
  private events: LedgerEvent[] = [];
  /** The latest date of an events file on the branch ('' when there is none). */
  private lastDate = '';
  /** What the export wrote under snapshot/: path → blob id; undefined while there is no record. */
  private written: Map<string, string> | undefined;
  /** When the remote was last looked at (ms, from the injected clock). */
  private lastRemote = Number.NEGATIVE_INFINITY;
  private st: ExportStatus = { state: 'starting', head: { seq: 0, hash: ZERO_HASH }, notes: [] };
  private readonly told = new Set<string>();
  private failure: string | undefined;
  /** The `snapshot-removed` alarm a `git` one took the place of: it stands until the next batch, so it comes back. */
  private under: Alarm | undefined;
  /** Why `written` is not saved as it is now (the last save failed); saved again at each tick. */
  private unsaved: string | undefined;
  private busy = false;

  constructor(deps: ExporterDeps) {
    this.d = deps;
    const w = deps.written?.load();
    this.written = w ? new Map(Object.entries(w)) : undefined;
  }

  status(): ExportStatus {
    return { ...this.st, head: { ...this.st.head }, ...(this.unsaved === undefined ? {} : { unsaved: this.unsaved }), notes: [...this.st.notes] };
  }

  private say(message: string): void {
    if (this.told.has(message)) return;
    this.told.add(message);
    this.d.log?.(message);
  }

  /** Raise an alarm; the log gets it once while the same alarm stands (a held export retries every tick). */
  private alarm(code: AlarmCode, reason: string, seq?: number): ExportStatus {
    const pause = PAUSING.has(code);
    const same = this.st.alarm?.code === code && this.st.alarm.seq === seq && this.st.alarm.reason === reason;
    if (code === 'git' && this.st.alarm?.code === 'snapshot-removed') this.under = this.st.alarm;
    this.st.alarm = { code, reason, at: same ? this.st.alarm!.at : this.d.now(), ...(seq === undefined ? {} : { seq }) };
    this.st.state = pause ? 'paused' : 'held';
    delete this.st.reason;
    if (!same) this.d.log?.(`ledger exporter: ALARM ${code}${seq === undefined ? '' : ` at seq ${seq}`}: ${JSON.stringify(reason)}${pause ? '; the export is paused until the agent restarts' : '; held, tried again'}`);
    return this.status();
  }

  /** An alarm that does not stop the export (the files it removed): in the log and in the status until the next batch. */
  private warn(code: AlarmCode, reason: string): void {
    this.st.alarm = { code, reason, at: this.d.now() };
    this.d.log?.(`ledger exporter: ALARM ${code}: ${JSON.stringify(reason)}; removed, the export goes on`);
  }

  /** What git did not read is read: its alarm goes; any other stands as it did. */
  private readAgain(): void {
    if (this.st.alarm?.code !== 'git') return;
    delete this.st.alarm;
    if (this.under) this.st.alarm = this.under;
  }

  /** The round got through without a batch: `idle`, or held for `reason`. */
  private settle(state: 'idle' | 'held', reason?: string): ExportStatus {
    this.st.state = state;
    this.readAgain();
    if (reason === undefined) delete this.st.reason;
    else this.st.reason = reason;
    return this.status();
  }

  /** Save what the export wrote under snapshot/; a save that fails is told and tried again, and holds nothing. */
  private record(): void {
    const files = Object.fromEntries([...this.written!].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    try {
      this.d.written?.save(files);
    } catch (e) {
      const why = (e as Error).message;
      if (why !== this.unsaved) this.d.log?.(`ledger exporter: the record of the snapshot files it wrote is not saved: ${JSON.stringify(why)}; the export goes on, and saves it again at each tick`);
      this.unsaved = why;
      return;
    }
    if (this.unsaved !== undefined) this.d.log?.('ledger exporter: the record of the snapshot files it wrote is saved again');
    this.unsaved = undefined;
  }

  /** One round; never two at once. */
  async tick(): Promise<ExportStatus> {
    if (this.unsaved !== undefined) this.record();
    if (this.busy || this.st.state === 'paused') return this.status();
    this.busy = true;
    try {
      const st = await this.round();
      this.failure = undefined;
      return st;
    } catch (e) {
      if (e instanceof BranchError) return this.alarm('branch', e.message);
      if (e instanceof RepoGitError && !e.remote) return this.alarm('git', e.message);
      this.st.state = 'held';
      this.st.reason = `${e instanceof Unreachable ? 'the server is unreachable: ' : ''}${(e as Error).message}`;
      // Logged once until a round succeeds: an unreachable server or remote would fill the log.
      const failure = `ledger exporter: ${e instanceof Unreachable ? 'the server is unreachable' : 'failed'}, tried again each tick: ${JSON.stringify((e as Error).message)}`;
      if (failure !== this.failure) this.d.log?.(failure);
      this.failure = failure;
      return this.status();
    } finally {
      this.busy = false;
    }
  }

  /** The `reconciled_through` of the HEAD.json at the branch's tip; 0 without one; a HEAD.json git does not read throws. */
  private async lastReconciled(): Promise<string | number> {
    const text = this.tip ? await this.d.repo.read(this.tip, 'HEAD.json') : undefined;
    try {
      const v = text === undefined ? undefined : (JSON.parse(text) as { reconciled_through?: unknown }).reconciled_through;
      return typeof v === 'string' || typeof v === 'number' ? v : 0;
    } catch {
      return 0;
    }
  }

  /** Load the branch at `tip`: its events and its head. */
  private async load(tip: string | null): Promise<void> {
    const b = await loadBranch(this.d.repo, tip);
    this.tip = tip;
    this.events = b.events;
    this.lastDate = b.lastDate;
    this.st.head = b.head;
    this.readAgain();
  }

  private async round(): Promise<ExportStatus> {
    // Nothing new since the last batch: the remote is looked at only every few minutes, not at every
    // tick (verification R3-L5 of batch 3: at a tick every 10 seconds, an ls-remote and a fetch to
    // GitHub 8,640 times a day each). A remote changed meanwhile is found at the next check, or by the
    // next push, which a moved branch refuses. A held export (waiting for the mirror, a key, the
    // server or git) goes the whole round at each tick, so it leaves `held` as soon as it can.
    const now = Date.parse(this.d.now());
    if (this.tip !== undefined && this.st.state !== 'held' && this.d.mirror().length === this.st.head.seq && now - this.lastRemote < (this.d.remoteEveryMs ?? 300_000)) return this.settle('idle');
    const tip = await this.d.repo.fetchTip();
    this.lastRemote = now;
    if (this.tip === undefined || tip !== this.tip) await this.load(tip);
    const head = this.st.head;
    const mirror = this.d.mirror();
    if (mirror.length < head.seq) {
      const reason = `the agent's mirror (seq ${mirror.length}) is behind the ledger branch (seq ${head.seq}); waiting for it`;
      this.say(`ledger exporter: ${reason}`);
      return this.settle('held', reason);
    }
    if (head.seq > 0 && mirror[head.seq - 1].hash !== head.hash) return this.alarm('mirror-mismatch', `the ledger branch's head (seq ${head.seq}) is not the agent's event at that seq`, head.seq);
    if (mirror.length === head.seq) return this.settle('idle');
    // The server's events after the exported head, up to the mirror's head.
    const fresh: LedgerEvent[] = [];
    while (head.seq + fresh.length < mirror.length) {
      const r = await this.d.server.after(head.seq + fresh.length);
      const add = r.events.filter(e => typeof e.seq === 'number' && e.seq <= mirror.length);
      fresh.push(...add);
      if (add.length === 0 || add.length < r.events.length) break;
    }
    for (const ev of fresh) {
      const mine = typeof ev.seq === 'number' && ev.seq >= 1 && ev.seq <= mirror.length ? mirror[ev.seq - 1] : undefined;
      if (!mine || jcs(mine) !== jcs(ev)) return this.alarm('mirror-mismatch', `the server's event at seq ${JSON.stringify(ev.seq)} is not the one the agent stored`, typeof ev.seq === 'number' ? ev.seq : undefined);
    }
    const keys = this.d.keys();
    if (keys instanceof Error) return this.alarm('keys', `the key directory of main does not load: ${keys.message}`);
    const checked = verifyRun(fresh, head, keys);
    if (checked.valid.length > 0) {
      const done = await this.write(checked.valid);
      if (done !== true) return done;
    } else if (!checked.failure) {
      this.st.alarm = undefined;
      if (this.st.state === 'held') this.st.reason = `the server gave no event after seq ${head.seq}, and the agent's mirror holds ${mirror.length}`;
    }
    if (checked.failure) return this.alarm(checked.failure.code, checked.failure.reason, checked.failure.seq);
    return this.status();
  }

  /** Write and push one batch; true when the branch has it. */
  private async write(batch: readonly LedgerEvent[]): Promise<true | ExportStatus> {
    const spec = this.d.spec();
    const now = this.d.now();
    const all = [...this.events, ...batch];
    const last = batch[batch.length - 1];
    // The agent's projection when it is at the batch's last seq (DD-217); a replay otherwise (no copy:
    // the projection's maps have no prototype and a plain copy would give them one). The agent moves
    // its projection on in place at its next request, so the snapshot is made from it before the first
    // `await` below (review 1, M-1): made after one, it could hold events past `last`.
    let p = this.d.projection?.(last.seq, spec);
    if (!p) {
      p = emptyProjection();
      for (const ev of all) applyEvent(spec, p, ev);
    }
    const snap = snapshotFiles(spec, p, Extras.from(spec, all), this.d.view(), all);
    const changes = new Map<string, string>();
    const date = now.slice(0, 10) > this.lastDate ? now.slice(0, 10) : this.lastDate;
    if (date !== now.slice(0, 10)) this.say(`ledger exporter: the clock's date ${now.slice(0, 10)} is before the last events file's (${this.lastDate}); the events go on into that file`);
    const file = `${EVENTS_DIR}/${date}.jsonl`;
    const before = this.tip ? ((await this.d.repo.read(this.tip, file)) ?? '') : '';
    changes.set(file, before + batch.map(ev => `${jcs(ev)}\n`).join(''));
    const old = await this.d.repo.entries(this.tip ?? null);
    for (const [path, text] of snap.files) if (old.get(path)?.id !== blobId(text)) changes.set(path, text);
    const onBranch = [...old].filter(([f]) => f.startsWith('snapshot/'));
    let written = this.written;
    if (!written) {
      // No record of what the export wrote: the snapshot files on the branch are taken as its own.
      written = new Map(onBranch.map(([f, e]) => [f, e.id]));
      if (written.size > 0) this.d.log?.(`ledger exporter: no record of the snapshot files this export wrote; the ${written.size} on the branch are taken as its own`);
    }
    // Not written in this batch: the export's own files keep their last content; anything else goes
    // (R3-L1): a file pushed under a name the export may write is not carried on as the ledger's.
    const removals = onBranch.filter(([f, e]) => !snap.files.has(f) && written!.get(f) !== e.id).map(([f]) => f).sort();
    const through = this.d.reconciledThrough(last.seq) ?? (await this.lastReconciled());
    changes.set('HEAD.json', `${jcs({ seq: last.seq, hash: last.hash, reconciled_through: through, exported_at: now })}\n`);
    const commit = await this.d.repo.commit(this.tip ?? null, changes, `ledger: export seq ${batch[0].seq}-${last.seq}`, now, removals);
    if ((await this.d.repo.push(commit)) === 'rejected') return this.alarm('push-rejected', `the push of ${commit} to ledger was refused: it is not a fast-forward of what the export read`);
    const next = new Map([...written].filter(([f]) => !removals.includes(f) && old.has(f)));
    for (const [f, text] of snap.files) next.set(f, blobId(text));
    // The branch has the batch: all that is kept of it moves on here, before anything that may fail (DD-470).
    this.tip = commit;
    this.events = all;
    this.lastDate = date;
    this.written = next;
    this.under = undefined;
    this.st = { state: 'exported', head: { seq: last.seq, hash: last.hash as string }, notes: snap.notes };
    this.record();
    for (const n of snap.notes) this.say(`ledger exporter: ${n}`);
    if (removals.length > 0) this.warn('snapshot-removed', `the ledger branch held snapshot files this export did not write: ${removals.map(f => JSON.stringify(f)).join(', ')}`);
    return true;
  }
}

/** Run `exporter.tick()` every `everyMs` (1 to 30 seconds); returns a function that stops it. */
export function startExport(exporter: Pick<Exporter, 'tick'>, everyMs: number): () => void {
  if (!Number.isInteger(everyMs) || everyMs < 1000 || everyMs > MAX_EVERY_MS) throw new Error(`the export runs every 1 to 30 seconds, not ${everyMs} ms`);
  const timer = setInterval(() => void exporter.tick(), everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
