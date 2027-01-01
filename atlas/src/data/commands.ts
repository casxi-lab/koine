// What the page 命令 sends and reads (koine/0.4/A02/T00 D3): GET and POST /api/commands (deploy/atlas_server/commands.py).
//
// A command that was signed is kept in this browser, in a cell of its storage, from before it is first sent until the server's list
// says what became of it: whatever happens on the way (an expired login, no connection, no answer, a server whose
// volume was lost), it is there when the page is opened again. After each reading of the list one that is not in it is sent
// again: the same bytes, which the server and the verifier know by their digest, so it cannot become two. An answer and a
// withdrawal have no end; the others are good for 5 minutes and are not sent after that.
//
// What always holds: a command that was signed, and whose withdrawal was not, does not go from the page and count all the same.
// The page cannot know that one did not arrive: the server may have lost its volume, another may be storing it still, 100 newer
// results may have taken its place in the list, and a browser whose connection broke sends a request again itself, of which only
// the last answer is heard. So it says how the last sending went and no more, and what it would send again it does not forget. To
// stop one the owner signs a withdrawal: from then on no page that has heard of it sends the command again, whatever becomes of the
// withdrawal, and withdrawals go first. Another page may send it once more before it has heard, which takes milliseconds, or until it
// wakes; so the Mac decides: an answer counts if it is there first, an advance is taken back until it is handed on. Only what is not
// sent again anyway (FINAL) he can take out of sight, once told that it may have arrived.
//
// Each page of this browser stores, sends and forgets by itself. No cell is ever changed, so none loses what another has stored; what is
// stored is read anew each time; and what two of them send is one command.
// A command is known here by its whole digest, never by its number, which is 32 bits of it.
//
// Nothing here touches the window (src/views/commands/store.ts gives it), so that the tests run it without a browser.

import { DROPS, FINAL, RESENT, settled, type Row, type Sending } from '../board/command.ts';
import type { NoticesListed } from '../board/notices.ts';
import type { Command } from '../../shared/command/command.ts';
import type { Question } from '../../shared/command/digest.ts';

/** Seconds a request may take: the server writes a command to its disk before it answers, which may be slow. */
const TIMEOUT = 30;
/** How long a command is good that is neither an answer nor a withdrawal (the verifier's OLDEST). */
const GOOD_MS = 5 * 60_000;

/** The cells: a command as it was signed, by its digest; beside it a mark, once a withdrawal of it was signed here; the passkeys that count. */
const SIGNED = 'atlas:command/', STOPPED = 'atlas:command-stopped/', KEYS = 'atlas:command-keys';

/** A command as it was signed, which is how it is sent. */
export interface Signed {
  number: string;
  digest: string;
  command: string;
  assertion: { id: string; clientDataJSON: string; authenticatorData: string; signature: string };
  brief?: string;
}

/** `at`: when it was signed here, for their order; the command itself says the second. */
type Kept = Signed & { at: number };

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
  /** What the sessions sent one another, where there is anything of it. */
  notices?: NoticesListed;
}

export interface CommandsState {
  /** The last list that was read; null before the first. */
  list: Listed | null;
  /** The passkeys that count, as this browser last read them: while the server does not know them, a withdrawal can be signed all the same. */
  keys: readonly string[];
  /** How the last reading of the list ended, and when `list` was read. */
  read: 'none' | 'ok' | 'login' | 'failed';
  at?: number;
  /** What was signed here and has no result yet, the last first, each with how it stands while it is not in the list. `unstored`: the browser has no room for it, and it is gone with the page. */
  kept: readonly (Kept & { sending?: Sending; unstored?: true })[];
}

/** The browser's storage, which its other pages write to as well. `set`: null takes the cell away; whether it is as it was set. */
export interface Cells { names(): string[]; get(name: string): string | null; set(name: string, text: string | null): boolean }

export interface CommandsOptions {
  fetch(url: string, init: RequestInit): Promise<Pick<Response, 'type' | 'status' | 'json'>>;
  /** The path of /api/commands. */
  url: string;
  storage: Cells;
  now(): number;
}

type Answer = { status: number; value: unknown } | 'login' | 'none';

export function createCommands(o: CommandsOptions) {
  const read = <T>(name: string): T | undefined => {
    try {
      return JSON.parse(o.storage.get(name) ?? '') as T;
    } catch {
      return undefined;
    }
  };
  let state: CommandsState = { list: null, keys: read<string[]>(KEYS) ?? [], read: 'none', kept: [] };
  const listeners = new Set<() => void>();
  const set = (more: Partial<CommandsState>) => {
    state = { ...state, ...more };
    listeners.forEach(l => l());
  };

  /** What this page signed and the browser had no room for. */
  const unstored = new Map<string, Kept>();
  /** What was signed here, the last first. */
  function held(): Kept[] {
    const stored = o.storage.names().flatMap(name => (name.startsWith(SIGNED) && read<Kept>(name)) || []);
    return [...stored, ...unstored.values()].sort((a, b) => b.at - a.at);
  }
  const stopped = (digest: string) => o.storage.get(STOPPED + digest) !== null;
  /** Store one, if there is room for it. */
  function keep(s: Kept): boolean {
    const is = o.storage.set(SIGNED + s.digest, JSON.stringify(s));
    if (is) unstored.delete(s.digest);
    else unstored.set(s.digest, s);
    return is;
  }
  /** The mark goes last: without it another page would send the command again. */
  function forget(digest: string): void {
    unstored.delete(digest);
    for (const cell of [SIGNED, STOPPED]) o.storage.set(cell + digest, null);
  }

  /** How the last sending of each went from this page, undefined once it is in the list; one that this page has not sent is `lost`. */
  const went = new Map<string, Sending | undefined>();
  /** How one stands that is not in the list (undefined while it is there). */
  function stands(s: Kept): CommandsState['kept'][number] {
    const how = went.has(s.digest) ? went.get(s.digest) : 'lost';
    return { ...s, sending: how && how !== 'sending' && stopped(s.digest) ? 'stopped' : how, unstored: unstored.has(s.digest) || undefined };
  }
  const show = () => set({ kept: held().map(stands) });
  show();
  const mark = (digest: string, how?: Sending) => {
    went.set(digest, how);
    show();
  };

  async function ask(init: RequestInit): Promise<Answer> {
    try {
      // `manual`: an expired login is a redirect of the login proxy to another host.
      const res = await o.fetch(o.url, { ...init, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT * 1000) });
      return res.type === 'opaqueredirect' || res.status === 401 ? 'login' : { status: res.status, value: await res.json() };
    } catch {
      return 'none';
    }
  }

  /** Send one, and note how it went. What becomes of it is in the list, and it is forgotten once that was read. */
  async function post({ digest, command, assertion, brief }: Signed): Promise<void> {
    mark(digest, 'sending');
    const got = await ask({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command, assertion, ...(brief === undefined ? {} : { brief }) }) });
    if (typeof got !== 'object' || (got.status !== 200 && got.status !== 201)) return mark(digest, refusalOf(got));
    const row = got.value as Row;
    set({ list: state.list && { ...state.list, commands: [row, ...state.list.commands.filter(c => c.digest !== digest)] } });
    mark(digest);
  }

  /** Whether it is a withdrawal that is still to be delivered. */
  function waits({ digest, command }: Signed): boolean {
    const how = went.has(digest) ? went.get(digest) : 'lost';
    return how !== undefined && RESENT.has(how) && (JSON.parse(command) as Command).kind === 'withdraw';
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

  /** Read the list, and forget what has a result there. Its commands, if it could be read. */
  async function listed(): Promise<Map<string, Row> | undefined> {
    const got = await ask({});
    if (got === 'login') {
      for (const k of state.kept) if (k.sending && k.sending !== 'lost' && RESENT.has(k.sending)) went.set(k.digest, 'login');
      set({ read: 'login' });
      return void show();
    }
    if (got === 'none' || got.status !== 200) return void set({ read: 'failed' });
    const list = got.value as Listed;
    const rows = new Map(list.commands.map(c => [c.digest, c]));
    // `no-key` is the verifier's word that there is none; else an empty list only says that the server has not been told.
    const known = list.keys.length > 0 || list.why === 'no-key';
    if (known) o.storage.set(KEYS, JSON.stringify(list.keys));
    set({ list, read: 'ok', at: o.now(), ...(known ? { keys: list.keys } : {}) });
    for (const { digest } of held()) if (settled(rows.get(digest)?.status)) forget(digest);
    for (const s of unstored.values()) keep(s);
    show();
    return rows;
  }

  async function round(): Promise<void> {
    let asked = o.now(), answered = true, rows = await listed();
    const all = state.kept.map(k => ({ digest: k.digest, ...(JSON.parse(k.command) as Command) })).reverse(); // as they were signed
    for (const { digest, kind, at } of [...all.filter(c => c.kind === 'withdraw'), ...all.filter(c => c.kind !== 'withdraw')]) {
      // A page that slept or was busy on the way may not have heard yet what another one took back: it has once the list comes that it
      // asks for now. That is after 30 seconds, and where the last sending had no answer: it learns that before the news that waits.
      while (rows && (!answered || o.now() - asked >= TIMEOUT * 1000)) {
        [asked, answered] = [o.now(), true];
        rows = await listed();
      }
      if (!rows) return;
      const k = held().find(h => h.digest === digest), how = went.get(digest), { open, withdraw } = state.list!;
      if (!k || how === 'sending') continue; // forgotten since the list was asked for, or on its way: its own answer says more than the list
      if (rows.has(digest)) mark(digest);
      else if (stopped(digest)) mark(digest, 'lost');
      else if (how && FINAL.has(how)) continue; // what the site refuses for good is tried again only by the next page
      else if (kind !== 'answer' && kind !== 'withdraw' && o.now() - Date.parse(at) >= GOOD_MS) mark(digest, 'late');
      else if (!open && !(withdraw && kind === 'withdraw')) mark(digest, how && how !== 'lost' ? 'shut' : 'lost');
      else {
        await post(k);
        answered = !['lost', 'login'].includes(went.get(digest) ?? '');
      }
    }
  }

  return {
    get: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    refresh,
    /** Another page has changed what is stored. */
    changed: show,
    /** Keep a command that was just signed, and send it. */
    async send(signed: Signed): Promise<void> {
      const s = { ...signed, at: o.now() };
      const { kind, object } = JSON.parse(s.command) as Command;
      const target = kind === 'withdraw' ? held().find(k => k.digest === object)?.digest : undefined;
      if (target) o.storage.set(STOPPED + target, '');
      // Without room for the withdrawal, or even for the mark, what it takes back goes, and makes some: it is not sent again anyway.
      if (!keep(s) && target) {
        forget(target);
        keep(s);
      }
      // The withdrawals that wait here go before it, as in each round: else an answer that changes one could be there first, and the
      // Mac take the one that was taken back.
      if (kind !== 'withdraw') for (const w of held().reverse()) if (waits(w)) void post(w); // each may be long without an answer
      await post(s);
    },
    /** Take one out of sight that is not sent again. */
    drop(digest: string): void {
      const { sending } = state.kept.find(k => k.digest === digest) ?? {};
      if (!sending || !DROPS.has(sending)) return;
      forget(digest);
      show();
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
