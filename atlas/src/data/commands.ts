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
// have lost its volume since, another server may be storing it still, or 100 newer results may have taken its place. How one
// stands is worked out from what is stored now, which another page of this browser may have changed.
//
// One page at a time manages the commands: it alone stores, sends and forgets. The others show what is stored and listed. A
// page that is looked at, or on which something is pressed, takes over: the one before lets go between two writes, and one that
// does not is asleep, and is robbed. What that one had on its way still comes to an end there, but is not stored. It need not be:
// before each sending the mark `undelivered` goes, so whoever takes over finds that nobody knows, and leaves it at that.
// A command is known here by its whole digest, never by its number, which is 32 bits of it.
//
// Nothing here touches the window (src/views/commands/store.ts gives it), so that the tests run it without a browser.

import { settled, type Row, type Sending } from '../board/command.ts';
import type { Command } from '../../shared/command/command.ts';
import type { Question } from '../../shared/command/digest.ts';

/** Seconds a request may take: the server writes a command to its disk before it answers, which may be slow. */
const TIMEOUT = 30;
/** Milliseconds in which a page that is not asleep has let go. */
const PATIENCE = 1000;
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

/** What the pages of a browser have between them: the lock of the one that manages the commands, and a channel to ask it to let go. */
export interface Between {
  locks: { request(name: string, options: LockOptions, got: (lock: unknown) => Promise<void> | undefined): Promise<unknown>; query(): Promise<unknown> };
  channel: { postMessage(message: unknown): void; onmessage: ((e: never) => void) | null };
}
interface LockOptions { ifAvailable?: true; steal?: true; signal?: AbortSignal }

export interface CommandsOptions {
  fetch(url: string, init: RequestInit): Promise<Pick<Response, 'type' | 'status' | 'json'>>;
  /** The path of /api/commands. */
  url: string;
  /** The stored text, of the commands and of the keys; `set` says whether it is stored now. */
  storage: Stored;
  keys: Stored;
  /** Without it, in an old browser, this page goes on as if it were the only one. */
  between?: Between;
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
  let state: CommandsState = { list: null, keys: read<string>(o.keys) ?? [], read: 'none', kept: [], volatile: false };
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

  /** How the last sending of each went from this page, undefined once it is in the list; one that this page has not sent is `lost`. */
  const went = new Map<string, Sending | undefined>();
  /** How one stands that is not in the list (undefined while it is there): what was refused this time may have arrived before. */
  function stands(k: Kept): CommandsState['kept'][number] {
    const how = went.has(k.digest) ? went.get(k.digest) : 'lost';
    const sending = !how || how === 'sending' ? how
      // Stopped, and yet a page that is opened later would send it: that could not be stored.
      : k.stopped ? (signed()?.some(s => s.digest === k.digest && !s.stopped) ? 'loose' : 'stopped')
        : k.undelivered ? how : how === 'late' || how === 'clash' || how === 'rejected' ? `lost-${how}` as const : 'lost';
    return { ...k, sending, unstored: unstored.has(k.digest) || undefined };
  }
  const show = () => set({ kept: held().map(stands), volatile: unstored.size > 0 });
  show();
  const mark = (digest: string, how?: Sending) => {
    went.set(digest, how);
    show();
  };

  /** The lock, as this page has it now; undefined while another page does. */
  let hold: object | undefined = o.between ? undefined : {};
  let letGo = () => {};
  let turn: Promise<unknown> = Promise.resolve();
  // Another page may ask while this one is still getting the lock: it is heard, once this one has done what it wants the lock
  // for. Else it would wait for all of PATIENCE.
  if (o.between) o.between.channel.onmessage = () => void turn.then(() => letGo());
  const lock = (options: LockOptions) => new Promise<void>(done => {
    const own = {}, end = () => {
      if (hold === own) hold = undefined; // robbed
      done();
    };
    o.between!.locks.request('atlas-commands', options, got => {
      if (!got) return;
      hold = own;
      show();
      done();
      return new Promise<void>(resolve => (letGo = () => {
        hold = undefined;
        resolve();
      }));
    }).then(end, end);
  });
  /**
   * What a page that has slept takes for its lock may be another's by now, and its timers and clicks come before that news. It has
   * come once the browser has answered this.
   */
  const news = () => o.between?.locks.query();
  /** Have the lock: if nobody has it, or (`ask`) from the page that does. Whether it is new here. */
  function claim(ask: boolean): Promise<boolean> {
    const next = turn.then(async () => {
      await news();
      if (hold) return false;
      do {
        const got = lock(ask ? { signal: AbortSignal.timeout(PATIENCE) } : { ifAvailable: true });
        if (ask) o.between!.channel.postMessage(null);
        await got;
        if (ask && !hold) await lock({ steal: true });
        await news(); // it may have slept while it waited, had the lock, and been robbed of it again
      } while (ask && !hold);
      return hold !== undefined;
    });
    turn = next;
    return next;
  }

  type Change = readonly [digest: string, kept: Kept | null];
  /**
   * The one place where commands are stored. It is come to from an answer (`ask`) or a press (`claim`), which have waited for the
   * `news`, and never from a timer: when a page wakes its timers run first, and it would write over what another has stored.
   */
  function keep(changes: readonly Change[]): void {
    if (!hold) return show();
    for (const [digest, k] of changes) unstored.set(digest, k);
    if (store(held())) unstored.clear();
    else {
      // No room for it all. But a shorter text has room: what the owner took back or gave up goes, so that no page that is opened
      // later sends it, and an `undelivered` that no longer holds.
      const left = (signed() ?? []).flatMap((k): Kept | Kept[] => {
        const here = unstored.get(k.digest);
        return here === undefined ? k : here === null || here.stopped ? [] : { ...k, undelivered: k.undelivered && here.undelivered };
      });
      // What is left lacks no more than a mark, and says less without. So there the storage counts: another tab may
      // take one back, and this page must not send it all the same.
      if (store(left)) for (const [digest, k] of unstored) if (k === null || left.some(l => l.digest === digest)) unstored.delete(digest);
    }
    show();
  }
  /** `mark`, and whether it has certainly not arrived. */
  function note(digest: string, undelivered: boolean, how?: Sending): void {
    went.set(digest, how);
    const k = held().find(h => h.digest === digest);
    keep(k && (k.undelivered ?? false) !== undelivered ? [[digest, { ...k, undelivered: undelivered || undefined }]] : []);
  }

  async function ask(init: RequestInit): Promise<Answer> {
    const got = await answer(init);
    await news(); // that there was no answer in time is a timer's word too
    return got;
  }
  async function answer(init: RequestInit): Promise<Answer> {
    try {
      // `manual`: an expired login is a redirect of the login proxy to another host.
      const res = await o.fetch(o.url, { ...init, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT * 1000) });
      return res.type === 'opaqueredirect' || res.status === 401 ? 'login' : { status: res.status, value: await res.json() };
    } catch {
      return 'none';
    }
  }

  /**
   * Send one, and note how it went; what becomes of it is in the list. `fresh`: until now it has certainly not arrived. `also`:
   * what else changes with it.
   */
  async function post(k: Kept, fresh: boolean, also: readonly Change[] = []): Promise<void> {
    const { digest, command, assertion, brief } = k, own = hold;
    went.set(digest, 'sending');
    keep([...also, [digest, { ...k, undelivered: undefined }]]);
    const got = await ask({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command, assertion, ...(brief === undefined ? {} : { brief }) }) });
    if (typeof got === 'object' && (got.status === 200 || got.status === 201)) {
      const row = got.value as Row;
      const list = state.list && { ...state.list, commands: [row, ...state.list.commands.filter(c => c.digest !== digest)] };
      set({ list });
      return settled(row.status) ? keep([[digest, null]]) : mark(digest);
    }
    const how = refusalOf(got);
    // If another page has managed them meanwhile, it may have sent this one too: then a refusal here says nothing of that.
    note(digest, fresh && how !== 'lost' && hold === own, how);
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
    if (!hold) await claim(false);
    const got = await ask({});
    if (got === 'login') {
      for (const k of state.kept) if (k.sending && UNSENT.has(k.sending)) went.set(k.digest, 'login');
      set({ read: 'login' });
      return show();
    }
    if (got === 'none' || got.status !== 200) return set({ read: 'failed' });
    const list = got.value as Listed;
    const rows = new Map(list.commands.map(c => [c.digest, c]));
    // `no-key` is the verifier's word that there is none; else an empty list only says that the server has not been told.
    const known = list.keys.length > 0 || list.why === 'no-key';
    if (known && hold) o.keys.set(JSON.stringify(list.keys));
    set({ list, read: 'ok', at: o.now(), ...(known ? { keys: list.keys } : {}) });
    keep(held().filter(k => settled(rows.get(k.digest)?.status)).map(k => [k.digest, null]));
    const all = state.kept.map(k => ({ digest: k.digest, ...(JSON.parse(k.command) as Command) })).reverse(); // as they were signed
    for (const { digest, kind, at } of [...all.filter(c => c.kind === 'withdraw'), ...all.filter(c => c.kind !== 'withdraw')]) {
      const k = held().find(h => h.digest === digest), how = went.get(digest);
      if (!k || how === 'sending') continue; // forgotten since the list was asked for, or on its way: its own answer says more than the list
      if (rows.has(digest)) note(digest, false);
      else if (k.stopped) mark(digest, 'lost');
      else if (how && FINAL.has(how)) continue; // what the site refuses for good is tried again only by the next page
      else if (kind === 'advance' && o.now() - Date.parse(at) >= GOOD_MS) mark(digest, 'late');
      else if (!list.open && !(list.withdraw && kind === 'withdraw')) mark(digest, 'shut');
      else if (hold) await post(k, k.undelivered ?? false);
      else mark(digest, 'lost'); // the page that manages them may be sending it
    }
  }

  return {
    get: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    refresh,
    /** This page is looked at: from here on it manages the commands. */
    async take(): Promise<void> {
      if (o.between && (await claim(true))) await refresh();
    },
    /** Another page has changed what is stored. */
    changed: show,
    /** Keep a command that was just signed, and send it. */
    async send(s: Signed): Promise<void> {
      if (o.between) await claim(true);
      const { kind, object } = JSON.parse(s.command) as Command;
      const target = kind === 'withdraw' ? held().find(k => k.digest === object) : undefined;
      await post(s, true, target ? [[target.digest, { ...target, stopped: true }]] : []);
    },
    /** Forget one that will not be delivered, or of which nobody will know. Not one that is on its way again meanwhile. */
    async drop(digest: string): Promise<void> {
      if (o.between) await claim(true);
      show();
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

/** Certainly not delivered, and not sent again: only another signature helps. */
export const FINAL: ReadonlySet<Sending> = new Set(['late', 'clash', 'rejected']);
/** Those that may have arrived all the same. */
export const DOUBT: ReadonlySet<Sending> = new Set(['lost-late', 'lost-clash', 'lost-rejected']);
/** Certainly not delivered, and sent again as soon as it can be. */
export const UNSENT: ReadonlySet<Sending> = new Set(['login', 'shut', 'full', 'disk-full']);
/** What the owner can have forgotten here. */
export const DROPS: ReadonlySet<Sending> = new Set([...UNSENT, ...FINAL, ...DOUBT, 'stopped']);
