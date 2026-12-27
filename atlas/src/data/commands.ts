// What the page 命令 sends and reads (koine/0.4/A02/T00 D3): GET and POST /api/commands (deploy/atlas_server/commands.py).
//
// A command that was signed is kept in this browser, in its storage, from before it is first sent until the server's list
// says what became of it: whatever happens on the way (an expired login, no connection, no answer, a server whose
// volume was lost), it is there when the page is opened again, and says whether it was delivered. After each reading of the
// list one that is not in it is sent again: the same bytes, which the server and the verifier know by their digest, so it
// cannot become two. An advance is good for 5 minutes and is not sent after that; an answer and a withdrawal have no end.
// The owner can stop one that is not delivered. Where that is certain (UNSENT) it is forgotten; where it is not, he signs a
// withdrawal: from then on the command itself is not sent again, whatever becomes of the withdrawal, and withdrawals go first.
// It is certain only of one that was refused each time it was sent. Of any other, a list without it says nothing: the server may
// have lost its volume since, another server may be storing it still, or 100 newer results may have taken its place.
// A command is known here by its whole digest, never by its number, which is 32 bits of it.
//
// Nothing here touches the window (src/views/commands/store.ts gives it), so that the tests run it without a browser.

import { settled, type Row, type Sending } from '../board/command.ts';
import type { Command } from '../../shared/command/command.ts';
import type { Question } from '../../shared/command/digest.ts';

/** Seconds a request may take: the server writes a command to its disk before it answers, which may be slow. */
const TIMEOUT = 30;
/** How long an advance is good (the verifier's OLDEST). */
const GOOD_MS = 5 * 60_000;

/** A command as it was signed, which is how it is sent. */
export interface Signed {
  number: string;
  digest: string;
  command: string;
  assertion: { id: string; clientDataJSON: string; authenticatorData: string; signature: string };
  brief?: string;
}

/**
 * `stopped`: a withdrawal of it was signed here, so it is not sent again. `undelivered`: it has certainly not arrived, as each
 * sending was answered with a refusal; one without this mark may have. The mark goes before the next sending: a page that is
 * closed then leaves the doubt, not the certainty, and a storage that is full takes the shorter text.
 */
type Kept = Signed & { stopped?: true; undelivered?: true };

/** What GET /api/commands gives; `questions`: null while the server cannot read its ledger. */
export interface Listed {
  open: boolean;
  why?: string;
  /** Not open, but a withdrawal is taken. */
  withdraw?: true;
  /** The credential ids of the passkeys that count. */
  keys: string[];
  /** The last first; then those the Mac holds and the server does not have. */
  commands: Row[];
  questions: Question[] | null;
}

export interface CommandsState {
  /** The last list that was read; null before the first. */
  list: Listed | null;
  /** The passkeys that count, as this browser last read them: while the server does not know them, a withdrawal can be signed all the same. */
  keys: readonly string[];
  /** How the last reading of the list ended, and when `list` was read. */
  read: 'none' | 'ok' | 'login' | 'failed';
  at?: number;
  /** What was signed here and has no result yet, the last first, each with how it stands while it is not in the list. `unstored`: the browser does not have it as it is here. */
  kept: readonly (Kept & { sending?: Sending; unstored?: true })[];
  /** Something is not stored, and gone with the page. */
  volatile: boolean;
}

export interface Stored { get(): string | null; set(text: string): boolean }

export interface CommandsOptions {
  fetch(url: string, init: RequestInit): Promise<Pick<Response, 'type' | 'status' | 'json'>>;
  /** The path of /api/commands. */
  url: string;
  /** The stored text, of the commands and of the keys; `set` says whether it is stored now. */
  storage: Stored;
  keys: Stored;
  now(): number;
}

type Answer = { status: number; value: unknown } | 'login' | 'none';

export function createCommands(o: CommandsOptions) {
  const read = <T>(from: Stored): T[] | undefined => {
    try {
      const value = JSON.parse(from.get() ?? '[]') as unknown;
      return Array.isArray(value) ? (value as T[]) : undefined;
    } catch {
      return undefined;
    }
  };
  const signed = () => read<Kept>(o.storage);
  let state: CommandsState = { list: null, keys: read<string>(o.keys) ?? [], read: 'none', kept: (signed() ?? []).map(k => ({ ...k, sending: k.stopped ? 'stopped' : 'lost' })), volatile: false };
  const listeners = new Set<() => void>();
  const set = (more: Partial<CommandsState>) => {
    state = { ...state, ...more };
    listeners.forEach(l => l());
  };

  /**
   * What this page changed and could not store, by its digest: a command as it is here, or null for one that is gone. All else
   * is as it is stored: another tab may have signed, stopped or settled one meanwhile.
   */
  const unstored = new Map<string, Kept | null>();
  function held(): Kept[] {
    const stored = (signed() ?? state.kept).map(k => [k.digest, k] as const), there = new Set(stored.map(([digest]) => digest));
    const added = [...unstored].filter(([digest]) => !there.has(digest)).reverse();
    return [...new Map<string, Kept | null>([...added, ...stored, ...unstored]).values()].filter(k => k !== null);
  }
  const store = (kept: readonly Kept[]) => o.storage.set(JSON.stringify(kept.map(({ number, digest, command, assertion, brief, stopped, undelivered }) => ({ number, digest, command, assertion, brief, stopped, undelivered }))));

  /** One that is not in the list and how it stands (undefined while it is there): what was refused this time may have arrived before. */
  function stands(k: Kept, sending: Sending | undefined): CommandsState['kept'][number] {
    const how = !sending || sending === 'sending' ? sending
      // Stopped, and yet a page that is opened later would send it: that could not be stored.
      : k.stopped ? (signed()?.some(s => s.digest === k.digest && !s.stopped) ? 'loose' : 'stopped')
        : k.undelivered ? sending : sending === 'late' ? 'lost-late' : 'lost';
    return { ...k, sending: how, unstored: unstored.has(k.digest) || undefined };
  }
  type Change = readonly [digest: string, kept: Kept | null];
  /** Change what is kept; `now`: how one of them stands from here on. */
  function keep(changes: readonly Change[], now?: readonly [digest: string, sending: Sending | undefined]): void {
    for (const [digest, k] of changes) unstored.set(digest, k);
    const kept = held();
    if (store(kept)) unstored.clear();
    else {
      // No room for it all. But a shorter text has room: what the owner took back or gave up goes, so that no page that is opened
      // later sends it, and an `undelivered` that no longer holds.
      store((signed() ?? []).flatMap(k => {
        const here = unstored.get(k.digest);
        return here === undefined ? k : here === null || here.stopped ? [] : { ...k, undelivered: k.undelivered && here.undelivered };
      }));
    }
    const how = new Map([...state.kept.map(k => [k.digest, k.sending] as const), ...(now ? [now] : [])]);
    set({ kept: kept.map(k => stands(k, how.has(k.digest) ? how.get(k.digest) : 'lost')), volatile: unstored.size > 0 });
  }
  const mark = (digest: string, sending?: Sending) => set({ kept: state.kept.map(k => (k.digest === digest ? stands(k, sending) : k)) });
  /** The same, and whether it has certainly not arrived. */
  function note(digest: string, undelivered: boolean, sending?: Sending): void {
    const k = held().find(h => h.digest === digest);
    if (!k || (k.undelivered ?? false) === undelivered) return mark(digest, sending);
    keep([[digest, { ...k, undelivered: undelivered || undefined }]], [digest, sending]);
  }

  async function ask(init: RequestInit): Promise<Answer> {
    try {
      // `manual`: an expired login is a redirect of the login proxy to another host.
      const res = await o.fetch(o.url, { ...init, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT * 1000) });
      return res.type === 'opaqueredirect' || res.status === 401 ? 'login' : { status: res.status, value: await res.json() };
    } catch {
      return 'none';
    }
  }

  /** Send one, and note how it went; what becomes of it is in the list. `fresh`: until now it has certainly not arrived. */
  async function post({ digest, command, assertion, brief }: Signed, fresh: boolean): Promise<void> {
    note(digest, false, 'sending');
    const got = await ask({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command, assertion, ...(brief === undefined ? {} : { brief }) }) });
    if (typeof got === 'object' && (got.status === 200 || got.status === 201)) {
      const row = got.value as Row;
      const list = state.list && { ...state.list, commands: [row, ...state.list.commands.filter(c => c.digest !== digest)] };
      set({ list });
      return settled(row.status) ? keep([[digest, null]]) : note(digest, false);
    }
    const how = refusalOf(got);
    note(digest, fresh && how !== 'lost', how);
  }

  let running: Promise<void> | undefined, again = false;
  /** One reading at a time, and one more after it when something asked for one meanwhile. */
  function refresh(): Promise<void> {
    if (running) again = true;
    running ??= (async () => {
      do {
        again = false;
        await round();
      } while (again);
    })().finally(() => (running = undefined));
    return running;
  }

  async function round(): Promise<void> {
    const got = await ask({});
    // One of which nobody knows whether it arrived stays so.
    if (got === 'login') return set({ read: 'login', kept: state.kept.map(k => (k.sending && UNSENT.has(k.sending) ? { ...k, sending: 'login' } : k)) });
    if (got === 'none' || got.status !== 200) return set({ read: 'failed' });
    const list = got.value as Listed;
    const rows = new Map(list.commands.map(c => [c.digest, c]));
    // `no-key` is the verifier's word that there is none; else an empty list only says that the server has not been told.
    const known = list.keys.length > 0 || list.why === 'no-key';
    if (known) o.keys.set(JSON.stringify(list.keys));
    set({ list, read: 'ok', at: o.now(), ...(known ? { keys: list.keys } : {}) });
    keep(state.kept.filter(k => settled(rows.get(k.digest)?.status)).map(k => [k.digest, null]));
    const all = state.kept.map(k => ({ digest: k.digest, ...(JSON.parse(k.command) as Command) })).reverse(); // as they were signed
    for (const { digest, kind, at } of [...all.filter(c => c.kind === 'withdraw'), ...all.filter(c => c.kind !== 'withdraw')]) {
      const k = held().find(h => h.digest === digest), { sending } = state.kept.find(h => h.digest === digest) ?? {};
      if (!k || sending === 'sending') continue; // forgotten since the list was asked for, or on its way: its own answer says more than the list
      if (rows.has(digest)) note(digest, false);
      else if (k.stopped) mark(digest, 'stopped');
      else if (sending && FINAL.has(sending)) continue;
      else if (kind === 'advance' && o.now() - Date.parse(at) >= GOOD_MS) mark(digest, 'late');
      else if (!list.open && !(list.withdraw && kind === 'withdraw')) mark(digest, 'shut');
      else await post(k, k.undelivered ?? false);
    }
  }

  return {
    get: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    refresh,
    /** Keep a command that was just signed, and send it. */
    async send(s: Signed): Promise<void> {
      const { kind, object } = JSON.parse(s.command) as Command;
      const target = kind === 'withdraw' ? held().find(k => k.digest === object) : undefined;
      keep([...(target ? [[target.digest, { ...target, stopped: true }] satisfies Change] : []), [s.digest, s]], [s.digest, 'sending']);
      await post(s, true);
    },
    /** Forget one that will not be delivered, or of which nobody will know. Not one that is on its way again meanwhile. */
    drop(digest: string) {
      const { sending } = state.kept.find(k => k.digest === digest) ?? {};
      if (sending && DROPS.has(sending)) keep([[digest, null]]);
    },
  };
}

/** What an answer that is not the command's row says of its sending; `lost`: not whether it was taken. */
function refusalOf(got: Answer): Sending {
  if (got === 'login') return 'login';
  if (got === 'none') return 'lost';
  const { why } = (got.value ?? {}) as { why?: string };
  // `unusable` may come of a file that failed while it stored this one, and `busy` while an earlier sending of it is stored.
  if (got.status === 503) return why === 'unusable' || why === 'busy' ? 'lost' : 'shut';
  return ({ 409: 'clash', 429: 'full', 507: 'disk-full' } as const)[got.status] ?? (got.status < 500 ? 'rejected' : 'lost');
}

/** Not sent again by this page: only another signature helps. */
export const FINAL: ReadonlySet<Sending> = new Set(['late', 'clash', 'rejected', 'stopped', 'loose']);
/** Certainly not delivered, and sent again as soon as it can be. */
export const UNSENT: ReadonlySet<Sending> = new Set(['login', 'shut', 'full', 'disk-full']);
/** What the owner can have forgotten here. */
export const DROPS: ReadonlySet<Sending> = new Set([...UNSENT, 'late', 'clash', 'rejected', 'stopped', 'lost-late']);
