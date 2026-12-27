// What the page 命令 sends and reads (koine/0.4/A02/T00 D3): GET and POST /api/commands (deploy/atlas_server/commands.py).
//
// A command that was signed is kept in this browser, in its storage, from before it is first sent until the server's list
// says what became of it: whatever happens on the way (an expired login, no connection, no answer, a server whose
// volume was lost), it is there when the page is opened again, and says whether it was delivered. After each reading of the
// list one that is not in it is sent again: the same bytes, which the server and the verifier know by their digest, so it
// cannot become two. An advance is good for 5 minutes and is not sent after that; an answer and a withdrawal have no end.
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

/** What GET /api/commands gives; `questions`: null while the server cannot read its ledger. */
export interface Listed {
  open: boolean;
  /** The credential ids of the passkeys that count. */
  keys: string[];
  /** The last first; then those the Mac holds and the server does not have. */
  commands: Row[];
  questions: Question[] | null;
}

export interface CommandsState {
  /** The last list that was read; null before the first. */
  list: Listed | null;
  /** How the last reading of it ended. */
  read: 'none' | 'ok' | 'login' | 'failed';
  /** What was signed here and has no result yet, the last first, each with how it stands while it is not in the list. */
  kept: readonly (Signed & { sending?: Sending })[];
  /** The browser does not store them: they are gone with the page. */
  volatile: boolean;
}

export interface CommandsOptions {
  fetch(url: string, init: RequestInit): Promise<Pick<Response, 'type' | 'status' | 'json'>>;
  /** The path of /api/commands. */
  url: string;
  /** The stored text; `set` says whether it is stored now. */
  storage: { get(): string | null; set(text: string): boolean };
  now(): number;
}

type Answer = { status: number; value: unknown } | 'login' | 'none';

export function createCommands(o: CommandsOptions) {
  const signed = (): Signed[] | undefined => {
    try {
      const kept = JSON.parse(o.storage.get() ?? '[]') as unknown;
      return Array.isArray(kept) ? (kept as Signed[]) : undefined;
    } catch {
      return undefined;
    }
  };
  let state: CommandsState = { list: null, read: 'none', kept: (signed() ?? []).map(k => ({ ...k, sending: 'lost' })), volatile: false };
  const listeners = new Set<() => void>();
  const set = (more: Partial<CommandsState>) => {
    state = { ...state, ...more };
    listeners.forEach(l => l());
  };

  /** Change what is kept, from what is stored: another tab may have signed or settled one meanwhile. */
  function keep(add: Signed | undefined, gone: ReadonlySet<string>): void {
    const how = new Map(state.kept.map(k => [k.digest, k.sending]));
    const held = state.volatile ? state.kept : signed() ?? state.kept;
    const kept = [...(add ? [add] : []), ...held.filter(k => k.digest !== add?.digest && !gone.has(k.digest))];
    const volatile = !o.storage.set(JSON.stringify(kept.map(({ number, digest, command, assertion, brief }) => ({ number, digest, command, assertion, brief }))));
    set({ kept: kept.map(k => ({ ...k, sending: how.has(k.digest) ? how.get(k.digest) : 'lost' })), volatile });
  }
  const mark = (digest: string, sending?: Sending) => set({ kept: state.kept.map(k => (k.digest === digest ? { ...k, sending } : k)) });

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
    mark(digest, got.status === 409 ? 'clash' : got.status === 429 ? 'full' : got.status === 503 ? 'shut' : got.status < 500 ? 'rejected' : 'lost');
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
    if (got === 'login') return set({ read: 'login', kept: state.kept.map(k => (k.sending && !FINAL.has(k.sending) ? { ...k, sending: 'login' } : k)) });
    if (got === 'none' || got.status !== 200) return set({ read: 'failed' });
    const list = got.value as Listed;
    const rows = new Map(list.commands.map(c => [c.digest, c]));
    set({ list, read: 'ok' });
    keep(undefined, new Set(state.kept.filter(k => settled(rows.get(k.digest)?.status)).map(k => k.digest)));
    for (const k of state.kept) {
      if (rows.has(k.digest)) mark(k.digest);
      else if (k.sending && FINAL.has(k.sending)) continue;
      else if (!stillGood(k)) mark(k.digest, 'late');
      else if (list.open) await post(k);
      else mark(k.digest, 'shut');
    }
  }

  function stillGood(k: Signed): boolean {
    const { kind, at } = JSON.parse(k.command) as Command;
    return kind !== 'advance' || o.now() - Date.parse(at) < GOOD_MS;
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
    /** Forget one that will not be delivered. */
    drop: (digest: string) => keep(undefined, new Set([digest])),
  };
}

/** Not sent again: only another signature helps. */
export const FINAL: ReadonlySet<Sending> = new Set(['late', 'clash', 'rejected']);
