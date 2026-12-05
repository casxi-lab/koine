// The export of the ledger to koine's `ledger` branch (koine's docs/governance/metadata.md, 导出、对账与
// 重建 and 台账导出的文件; ADR-0076 decisions 6, 8 and 9; koine/0.3/A05/T00 D4, inventory rows 69–80).
// It runs in the ledger agent's process: `tick()` is called on a timer of at most 30 seconds, and a
// tick that finds new events exports them all in one commit.
//
// A tick:
// 1. reads the remote `ledger` (repo.ts) and, when it moved or at the first tick, loads what it holds:
//    nothing but the export's own files (review M2: a `.github/` someone pushed would otherwise be
//    carried into every export, and pushing the branch would start it), every line of events/*.jsonl
//    the JCS text of an event, the events in seq order a chain without a gap, and HEAD.json naming
//    the last one;
// 2. compares the exported head with the agent's mirror (the chain the agent stored): the mirror's
//    event at the exported seq must have the exported hash;
// 3. reads the events after the exported head from the server, up to the mirror's head, and each must
//    be the mirror's event at its seq: a server whose chain differs from the agent's is not exported
//    (mirror-mismatch);
// 4. checks the chain and each signature against the key directory of koine's main (verify.ts);
// 5. writes the events that passed: their JCS lines appended to events/<date>.jsonl, the date being
//    the later of the export's UTC date and the last events file's (review M1: a clock set back never
//    makes a name that sorts before the last one; so the files in name order and their lines in order
//    are the events in seq order), the snapshots that changed (snapshot.ts) and HEAD.json (seq, hash,
//    reconciled_through, exported_at); one commit, pushed as a fast-forward.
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
// so it goes out once the key's PR is merged); an unreachable server or a failing git is tried again.

import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { Unreachable, type LedgerServer } from '../agent/server.ts';
import { eventHash } from '../hash.ts';
import type { KeyDirectory } from './keys.ts';
import { blobId, type LedgerRepo } from './repo.ts';
import { Extras, snapshotFiles, type ExportView } from './snapshot.ts';
import { verifyRun, type Head } from './verify.ts';

/** The longest interval between two ticks (有新事件时 ≤30 秒一批). */
export const MAX_EVERY_MS = 30_000;

export type AlarmCode = 'chain' | 'signature' | 'no-key' | 'keys' | 'mirror-mismatch' | 'branch' | 'push-rejected' | 'snapshot-removed';
export interface Alarm { code: AlarmCode; seq?: number; reason: string; at: string }
export interface ExportStatus {
  state: 'starting' | 'idle' | 'exported' | 'held' | 'paused';
  /** The head on the `ledger` branch. */
  head: Head;
  alarm?: Alarm;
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
  repo: LedgerRepo;
  /** The time, `YYYY-MM-DDTHH:MM:SSZ` (injected, 护栏 8). */
  now(): string;
  /** The seq up to which the reconciler confirmed (koine/0.3/A05/T01); 0 until it is merged. */
  reconciledThrough(): number;
  /** The record of what the export wrote under snapshot/ (the agent's state); kept in memory only without it. */
  written?: WrittenStore;
  log?(message: string): void;
}

const PAUSING: ReadonlySet<AlarmCode> = new Set(['chain', 'signature', 'mirror-mismatch', 'branch', 'push-rejected']);
const EVENTS_DIR = 'events';
const EVENTS_FILE = /^events\/([0-9]{4}-[0-9]{2}-[0-9]{2})\.jsonl$/;
/** The files the export writes under snapshot/ (snapshot.ts). */
export const SNAPSHOT_FILE = /^snapshot\/[a-z][a-z0-9-]*-[0-9]+\.[0-9]+\/(?:tasks|decisions|leases|notices|slots)\.tsv$|^snapshot\/[a-z][a-z0-9-]*-[0-9]+\.[0-9]+\/status\.md$/;

/** Why a path may not be on the ledger branch (undefined when the export writes such a file). */
export function strayPath(file: string, mode: string): string | undefined {
  if (mode !== '100644') return `${JSON.stringify(file)} has mode ${mode}, not a plain file`;
  if (file === 'HEAD.json' || EVENTS_FILE.test(file) || SNAPSHOT_FILE.test(file)) return undefined;
  return `${JSON.stringify(file)} is not a file the export writes`;
}

class BranchError extends Error {}

export class Exporter {
  private readonly d: ExporterDeps;
  private tip: string | null | undefined;
  private events: LedgerEvent[] = [];
  /** The latest date of an events file on the branch ('' when there is none). */
  private lastDate = '';
  /** What the export wrote under snapshot/: path → blob id; undefined while there is no record. */
  private written: Map<string, string> | undefined;
  private st: ExportStatus = { state: 'starting', head: { seq: 0, hash: ZERO_HASH }, notes: [] };
  private readonly told = new Set<string>();
  private failure: string | undefined;
  private busy = false;

  constructor(deps: ExporterDeps) {
    this.d = deps;
    const w = deps.written?.load();
    this.written = w ? new Map(Object.entries(w)) : undefined;
  }

  status(): ExportStatus {
    return { ...this.st, head: { ...this.st.head }, notes: [...this.st.notes] };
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
    this.st.alarm = { code, reason, at: same ? this.st.alarm!.at : this.d.now(), ...(seq === undefined ? {} : { seq }) };
    this.st.state = pause ? 'paused' : 'held';
    if (!same) this.d.log?.(`ledger exporter: ALARM ${code}${seq === undefined ? '' : ` at seq ${seq}`}: ${JSON.stringify(reason)}${pause ? '; the export is paused until the agent restarts' : '; held, tried again'}`);
    return this.status();
  }

  /** An alarm that does not stop the export (the files it removed): in the log and in the status until the next batch. */
  private warn(code: AlarmCode, reason: string): void {
    this.st.alarm = { code, reason, at: this.d.now() };
    this.d.log?.(`ledger exporter: ALARM ${code}: ${JSON.stringify(reason)}; removed, the export goes on`);
  }

  /** One round; never two at once. */
  async tick(): Promise<ExportStatus> {
    if (this.busy || this.st.state === 'paused') return this.status();
    this.busy = true;
    try {
      const st = await this.round();
      this.failure = undefined;
      return st;
    } catch (e) {
      if (e instanceof BranchError) return this.alarm('branch', e.message);
      this.st.state = 'held';
      // Logged once until a round succeeds: an unreachable server or remote would fill the log.
      const failure = `ledger exporter: ${e instanceof Unreachable ? 'the server is unreachable' : 'failed'}, tried again each tick: ${JSON.stringify((e as Error).message)}`;
      if (failure !== this.failure) this.d.log?.(failure);
      this.failure = failure;
      return this.status();
    } finally {
      this.busy = false;
    }
  }

  /** Load the branch at `tip`: its events and its head. */
  private async load(tip: string | null): Promise<void> {
    const events: LedgerEvent[] = [];
    let head: Head = { seq: 0, hash: ZERO_HASH };
    let lastDate = '';
    if (tip) {
      const entries = await this.d.repo.entries(tip);
      for (const [file, e] of entries) {
        const stray = strayPath(file, e.mode);
        if (stray) throw new BranchError(`the ledger branch holds ${stray}`);
      }
      const files = [...entries.keys()].filter(f => EVENTS_FILE.test(f)).sort();
      for (const file of files) {
        lastDate = EVENTS_FILE.exec(file)![1];
        const text = (await this.d.repo.read(tip, file)) ?? '';
        if (!text.endsWith('\n')) throw new BranchError(`${file} does not end with LF`);
        text.slice(0, -1).split('\n').forEach((line, i) => {
          // Any line that is not one JSON object in its JCS text makes the branch not load (R3-L2):
          // null, a number such as 1.5 or an array would otherwise fail later and only hold the export.
          let ev: unknown;
          let canonical: string;
          try {
            ev = JSON.parse(line);
            canonical = jcs(ev);
          } catch {
            throw new BranchError(`${file}: line ${i + 1} is not JSON within the JCS limits`);
          }
          if (ev === null || typeof ev !== 'object' || Array.isArray(ev)) throw new BranchError(`${file}: line ${i + 1} is not a JSON object`);
          if (canonical !== line) throw new BranchError(`${file}: line ${i + 1} is not its JCS text`);
          events.push(ev as LedgerEvent);
        });
      }
      // In seq order whatever the files' names (a branch written before review M1 may have a name out
      // of order); then the chain must hold from the first event without a gap.
      events.sort((a, b) => (typeof a.seq === 'number' && typeof b.seq === 'number' ? a.seq - b.seq : 0));
      for (const ev of events) {
        if (ev.seq !== head.seq + 1 || ev.prev !== head.hash || ev.hash !== eventHash(ev)) throw new BranchError(`the chain of the exported events breaks at seq ${head.seq + 1}`);
        head = { seq: ev.seq, hash: ev.hash as string };
      }
      let h: Record<string, unknown> | null;
      try {
        h = JSON.parse((await this.d.repo.read(tip, 'HEAD.json')) ?? 'null') as Record<string, unknown> | null;
      } catch {
        throw new BranchError('HEAD.json is not JSON');
      }
      if (!h || h.seq !== head.seq || h.hash !== head.hash) throw new BranchError(`HEAD.json does not name the last exported event (seq ${head.seq})`);
    }
    this.tip = tip;
    this.events = events;
    this.lastDate = lastDate;
    this.st.head = head;
  }

  private async round(): Promise<ExportStatus> {
    const tip = await this.d.repo.fetchTip();
    if (this.tip === undefined || tip !== this.tip) await this.load(tip);
    const head = this.st.head;
    const mirror = this.d.mirror();
    if (mirror.length < head.seq) {
      this.st.state = 'held';
      this.say(`ledger exporter: the agent's mirror (seq ${mirror.length}) is behind the ledger branch (seq ${head.seq}); waiting for it`);
      return this.status();
    }
    if (head.seq > 0 && mirror[head.seq - 1].hash !== head.hash) return this.alarm('mirror-mismatch', `the ledger branch's head (seq ${head.seq}) is not the agent's event at that seq`, head.seq);
    if (mirror.length === head.seq) {
      this.st.state = 'idle';
      return this.status();
    }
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
    } else if (!checked.failure) this.st.alarm = undefined;
    if (checked.failure) return this.alarm(checked.failure.code, checked.failure.reason, checked.failure.seq);
    return this.status();
  }

  /** Write and push one batch; true when the branch has it. */
  private async write(batch: readonly LedgerEvent[]): Promise<true | ExportStatus> {
    const spec = this.d.spec();
    const now = this.d.now();
    // Replayed whole, as the projection's maps have no prototype and a copy would give them one.
    const all = [...this.events, ...batch];
    const p = emptyProjection();
    for (const ev of all) applyEvent(spec, p, ev);
    const extras = Extras.from(spec, all);
    const last = batch[batch.length - 1];
    const changes = new Map<string, string>();
    const date = now.slice(0, 10) > this.lastDate ? now.slice(0, 10) : this.lastDate;
    const file = `${EVENTS_DIR}/${date}.jsonl`;
    const before = this.tip ? ((await this.d.repo.read(this.tip, file)) ?? '') : '';
    changes.set(file, before + batch.map(ev => `${jcs(ev)}\n`).join(''));
    const snap = snapshotFiles(spec, p, extras, this.d.view());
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
    changes.set('HEAD.json', `${jcs({ seq: last.seq, hash: last.hash, reconciled_through: this.d.reconciledThrough(), exported_at: now })}\n`);
    const commit = await this.d.repo.commit(this.tip ?? null, changes, `ledger: export seq ${batch[0].seq}-${last.seq}`, now, removals);
    if ((await this.d.repo.push(commit)) === 'rejected') return this.alarm('push-rejected', `the push of ${commit} to ledger was refused: it is not a fast-forward of what the export read`);
    this.tip = commit;
    this.events = [...this.events, ...batch];
    this.lastDate = date;
    const next = new Map([...written].filter(([f]) => !removals.includes(f) && old.has(f)));
    for (const [f, text] of snap.files) next.set(f, blobId(text));
    this.written = next;
    this.d.written?.save(Object.fromEntries([...next].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))));
    this.st = { state: 'exported', head: { seq: last.seq, hash: last.hash as string }, notes: snap.notes };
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
