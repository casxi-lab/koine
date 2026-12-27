// What the page 命令 sends and reads (koine/0.4/A02/T00 D3): GET and POST /api/commands (deploy/atlas_server/commands.py).
//
// A command that was signed is kept in this browser, in its storage, from before it is first sent until the server's list
// says what became of it: whatever happens on the way (an expired login, no connection, no answer, a server whose
// volume was lost), it is there when the page is opened again, and says whether it was delivered. After each reading of the
// list one that is not in it is sent again: the same bytes, which the server and the verifier know by their digest, so it
// cannot become two. An advance is good for 5 minutes and is not sent after that; an answer and a withdrawal have no end.
// The owner can stop one that is not delivered. Where that is certain (UNSENT) it is forgotten; where it is not, he signs a
// withdrawal: from then on the command itself is not sent again, whatever becomes of the withdrawal, and withdrawals go first.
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

/** `stopped`: a withdrawal of it was signed here, so it is not sent again. */
type Kept = Signed & { stopped?: true };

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
  /** How the last reading of the list ended. */
  read: 'none' | 'ok' | 'login' | 'failed';
  /** What was signed here and has no result yet, the last first, each with how it stands while it is not in the list. */
  kept: readonly (Kept & { sending?: Sending })[];
  /** The browser does not store them: they are gone with the page. */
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

  /** What is kept as it is stored: another tab may have signed, stopped or settled one meanwhile. */
  const held = (): readonly Kept[] => (state.volatile ? state.kept : signed() ?? state.kept);
  /** How one stands that is not in the list; undefined while it is. */
  const stands = (k: Kept, sending: Sending | undefined) => ({ ...k, sending: sending && k.stopped ? 'stopped' as const : sending });
  function keep(add: Signed | undefined, gone: ReadonlySet<string>): void {
    const how = new Map(state.kept.map(k => [k.digest, k.sending]));
    const { kind, object } = add ? (JSON.parse(add.command) as Command) : {};
    const kept = [...(add ? [add] : []), ...held().filter(k => k.digest !== add?.digest && !gone.has(k.digest))]
      .map((k: Kept): Kept => (kind === 'withdraw' && k.digest === object ? { ...k, stopped: true } : k));
    const volatile = !o.storage.set(JSON.stringify(kept.map(({ number, digest, command, assertion, brief, stopped }) => ({ number, digest, command, assertion, brief, stopped }))));
    set({ kept: kept.map(k => stands(k, how.has(k.digest) ? how.get(k.digest) : 'lost')), volatile });
  }
  const mark = (digest: string, sending?: Sending) => set({ kept: state.kept.map(k => (k.digest === digest ? stands(k, sending) : k)) });

  async function ask(init: RequestInit): Promise<Answer> {
    try {
      // `manual`: an expired login is a redirect of the login proxy to another host.
      const res = await o.fetch(o.url, { ...init, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT * 1000) });
      return res.type === 'opaqueredirect' || res.status === 401 ? 'login' : { status: res.status, value: await res.json() };
    } catch {
      return 'none';
    }
  }

  /** Send one, and note how it went; what becomes of it is in the list. */
  async function post({ digest, command, assertion, brief }: Signed): Promise<void> {
    mark(digest, 'sending');
    const got = await ask({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command, assertion, ...(brief === undefined ? {} : { brief }) }) });
    if (got === 'login') return mark(digest, 'login');
    if (got === 'none') return mark(digest, 'lost');
    if (got.status === 200 || got.status === 201) {
      const row = got.value as Row;
      const list = state.list && { ...state.list, commands: [row, ...state.list.commands.filter(c => c.digest !== digest)] };
      set({ list });
      return settled(row.status) ? keep(undefined, new Set([digest])) : mark(digest);
    }
    // `unusable` may come of a file that failed while it stored this one, and `busy` while an earlier sending of it is stored.
    const shut = got.status === 503 && !['unusable', 'busy'].includes((got.value as { why?: string }).why ?? '');
    mark(digest, got.status === 409 ? 'clash' : got.status === 429 ? 'full' : shut ? 'shut' : got.status < 500 ? 'rejected' : 'lost');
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
    set({ list, read: 'ok', ...(known ? { keys: list.keys } : {}) });
    keep(undefined, new Set(state.kept.filter(k => settled(rows.get(k.digest)?.status)).map(k => k.digest)));
    const all = state.kept.map(k => ({ k, ...(JSON.parse(k.command) as Command) }));
    for (const { k, kind, at } of [...all.filter(c => c.kind === 'withdraw'), ...all.filter(c => c.kind !== 'withdraw')]) {
      if (rows.has(k.digest)) mark(k.digest);
      else if (k.stopped) mark(k.digest, 'stopped');
      else if (k.sending && FINAL.has(k.sending)) continue;
      else if (kind === 'advance' && o.now() - Date.parse(at) >= GOOD_MS) mark(k.digest, 'late');
      else if (!list.open && !(list.withdraw && kind === 'withdraw')) mark(k.digest, 'shut');
      else if (held().some(h => h.digest === k.digest && !h.stopped)) await post(k); // or it was stopped since the list was asked for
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
      keep(s, new Set());
      await post(s);
    },
    /** Forget one that will not be delivered. Not one that is on its way again meanwhile. */
    drop(digest: string) {
      const { sending } = state.kept.find(k => k.digest === digest) ?? {};
      if (sending && (UNSENT.has(sending) || FINAL.has(sending))) keep(undefined, new Set([digest]));
    },
  };
}

/** Not sent again: only another signature helps. */
export const FINAL: ReadonlySet<Sending> = new Set(['late', 'clash', 'rejected', 'stopped']);
/** Certainly not delivered, and sent again as soon as it can be. */
export const UNSENT: ReadonlySet<Sending> = new Set(['login', 'shut', 'full']);
