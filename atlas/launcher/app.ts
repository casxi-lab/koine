// The Antigravity App on this Mac as the launcher has it (koine/0.4/A02/T04, design rows 9 to 14): its own server on 127.0.0.1, which is not
// documented and is as the App 2.43.1 answers it (deploy/atlas_antigravity/app.py is the same for the command agy-session).
//
// It takes only calls with a token, which is in a file that the App writes when it starts. Of atlas's Node this file alone reads that one, anew for
// each call, and the token goes into the call's header and nowhere else. So no error of this file's has more in it than one of five words and the
// name of what was asked: nothing of the request, of the answer, of the port or of who is signed in.
//
// Nothing here waits, and nothing is called back: what was asked is an `Asked`, and what came of it stands there when the launcher looks with its next
// tick. One that takes too long is cut off, and what it would have said is nothing.
//
// It may never be asked for one conversation after another: that took the App gigabytes of memory, and minutes. So each call here is of one
// that the launcher has opened, or of one tag, or is the one table of them all.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isObj } from '../shared/ledger/validate.ts';
import type { AppConfig } from './config.ts';

/**
 * Why the App did not do what it was asked, or did not say it: `closed`, it does not run; `signed-out`; `none`, it knows nothing by that id; `refused`, it
 * does not take what it was asked; `unreadable`, there was no answer, or one of another shape than known. Of these the last alone may have been done.
 */
export type No = 'closed' | 'signed-out' | 'none' | 'refused' | 'unreadable';
export type Said<T> = { ok: T } | { no: No };
export interface Asked<T> {
  readonly said?: Said<T>;
  /** How long that took, in milliseconds. */
  readonly took?: number;
  /** Wait for it no more. */
  end(): void;
}

/** A step of a conversation: whether it waits for the owner, or was stopped; and of what was said in his name the text, and by what name whoever said it has called that (`of`). */
export interface Step { is: 'waiting' | 'stopped' | 'other'; user?: string; of?: string }

/** What the launcher asks (antigravity.ts). The tests put themselves between. */
export interface AppCalls {
  tick(): void;
  who(): Asked<number | 'other'>;
  table(ids: readonly string[], title?: string): Asked<{ behind: Record<string, boolean>; titled: boolean }>;
  models(): Asked<string[]>;
  project(): string | undefined;
  create(o: { project: string; title: string; model: string; tag: string; text: string }): Asked<string>;
  find(tag: string): Asked<string[]>;
  state(id: string): Asked<'idle' | 'busy' | 'stopping'>;
  steps(id: string, from: number): Asked<Step[]>;
  model(id: string): Asked<{ is: string; names: string[] }>;
  stop(id: string): Asked<true>;
  /** That it took the words is not that they are in the conversation: only its steps say that, where they have this name (`of`). */
  say(o: { id: string; of: string; text: string }): Asked<true>;
  /** Put it away, or take it out again. */
  archive(id: string, is: boolean): Asked<true>;
}

const CONVERSATIONS = 'product.v1.ConversationService', SERVER = 'exa.language_server_pb.LanguageServerService', STOP = 'CancelCascadeInvocation';
/** How long the App has for an answer, and for its table. */
const CALL_MS = 10_000, TABLE_MS = 30_000;
/** No answer is as long as this. */
const LONGEST = 64 << 20;
const IDENT = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const RUN_STATES: Readonly<Record<string, 'idle' | 'busy' | 'stopping'>> = { RUN_STATE_IDLE: 'idle', RUN_STATE_RUNNING: 'busy', RUN_STATE_CANCELLING: 'stopping' };
const STEP_STATES: Readonly<Record<string, Step['is']>> = { CORTEX_STEP_STATUS_WAITING: 'waiting', CORTEX_STEP_STATUS_CANCELED: 'stopped' };

class AppError extends Error {
  readonly no: No;
  constructor(no: No, method: string) {
    super(`${method}: ${no}`);
    this.no = no;
  }
}

/** Where the App keeps its files. Who starts the launcher says it; nothing here goes by it on its own. */
export const appHome = (): string => path.join(homedir(), '.gemini', 'antigravity');

export interface AppOptions extends AppConfig {
  home: string;
  /** The machine's clock, in milliseconds. */
  clock: () => number;
  log?: (line: string) => void;
}

type Ask = <T>(service: string, method: string, body: object, take: (answer: Record<string, unknown>) => T, ms?: number) => Promise<T>;

export class App implements AppCalls {
  private readonly o: AppOptions;
  /** Those on their way, and until when. */
  private readonly open = new Set<{ until: number; end(): void }>();
  /** What failed last of each that is asked, for the log to have it once. */
  private readonly failed = new Map<string, No>();

  constructor(o: AppOptions) {
    this.o = o;
  }

  tick(): void {
    for (const a of this.open) if (this.o.clock() >= a.until) a.end();
  }

  /** The number of the account that is signed in, or that it is one the config does not have. Its address stays here. */
  who = (): Asked<number | 'other'> => this.ask(async call => {
    if (!(await call(SERVER, 'GetAuthStatus', {}, a => flag(obj(a.authResult).hasValidAuth)))) throw new AppError('signed-out', 'GetAuthStatus');
    const address = (await call(SERVER, 'GetUserStatus', {}, a => text(obj(a.userStatus).email ?? ''))).toLowerCase();
    if (address === '') throw new AppError('signed-out', 'GetUserStatus');
    const own = Object.entries(this.o.accounts).find(([, a]) => a.toLowerCase() === address);
    return own ? Number(own[0]) : 'other';
  });

  /**
   * Of the App's one table of all conversations of the account that is signed in: of each of `ids` that is in it whether something of it still runs, in the
   * background too, and whether one that is not archived has this title. What is there of any other goes no further.
   */
  table = (ids: readonly string[], title?: string): ReturnType<AppCalls['table']> => this.ask(call => call(SERVER, 'GetAllCascadeTrajectories', {}, a => {
    const rows = Object.entries(obj(a.trajectorySummaries ?? {})).map(([id, row]) => ({ id, row: obj(row), its: obj(obj(row).annotations ?? {}) }));
    // Titles have another name by now.
    if (rows.length > 0 && !rows.some(r => r.its.title)) throw new Error('not as it was');
    return {
      // `hasRunningSubagents` was only ever seen to be empty, never true: that it means what it says is taken from its name.
      behind: Object.fromEntries(rows.filter(r => ids.includes(r.id)).map(({ id, row }) => [id, [flag(row.notFullyIdle), count(row.backgroundTaskCount) > 0, flag(row.hasRunningSubagents)].includes(true)])),
      titled: title !== undefined && rows.some(r => r.its.title === title && !flag(r.its.archived)),
    };
  }, TABLE_MS));

  /** The names that a conversation can be opened with. */
  models = (): Asked<string[]> => this.ask(call => call(SERVER, 'GetAvailableModels', {}, a => Object.keys(modelsIn(a))));

  /** The App's own project that is the config's folder and nothing else, by its files. */
  project(): string | undefined {
    const dir = path.join(path.dirname(this.o.home), 'config', 'projects'), folder = pathToFileURL(this.o.folder).href;
    for (const file of filesIn(dir, /\.json$/)) {
      const p = readJson(path.join(dir, file)), of = isObj(p) && isObj(p.projectResources) ? p.projectResources.resources : undefined;
      if (isObj(p) && typeof p.id === 'string' && Array.isArray(of) && of.length === 1 && isObj(of[0]) && of[0].folderUri === folder) return p.id;
    }
    return undefined;
  }

  /** Open a conversation with its first words; its id. */
  create = ({ project, title, model, tag, text: words }: Parameters<AppCalls['create']>[0]): Asked<string> =>
    this.ask(call => call(CONVERSATIONS, 'CreateConversation', { projectId: project, title, model, tags: [tag], prompt: [{ text: words }] }, a => ident(obj(a.conversation).id)));

  /** The ids of those with this tag, archived ones too: two are as good as more. */
  find = (tag: string): Asked<string[]> =>
    this.ask(call => call(CONVERSATIONS, 'ListConversations', { tags: [tag], includeArchived: true, pageSize: 10 }, a => list(a.conversations).map(c => ident(obj(c).id))));

  state = (id: string): ReturnType<AppCalls['state']> => this.ask(call => call(CONVERSATIONS, 'GetConversation', { conversationId: id }, a => {
    const is = obj(a.state).runState;
    if (typeof is !== 'string' || !Object.hasOwn(RUN_STATES, is)) throw new Error('not as it was');
    return RUN_STATES[is];
  }));

  /** Its steps from one on, which is counted from 0. */
  steps = (id: string, from: number): Asked<Step[]> => this.ask(call => call(SERVER, 'GetCascadeTrajectorySteps', { cascadeId: id, stepOffset: from }, a => list(a.steps).map(s => {
    const { status, userInput } = obj(s), { items, clientMessageId: of } = obj(userInput ?? {});
    return { is: STEP_STATES[text(status)] ?? 'other', ...(userInput !== undefined && { user: list(items).map(i => text(obj(i).text ?? '')).join('') }), ...(typeof of === 'string' && { of }) };
  })));

  /** The model that it runs with, as the App calls it, and by which names that one is asked for. */
  model = (id: string): ReturnType<AppCalls['model']> => this.ask(async call => {
    const is = await call(SERVER, 'GetConversationMetadata', { conversationId: id }, a => {
      const its = obj(obj(a.metadata).staticConfig ?? {}), planner = obj(obj(its.cascadeConfig ?? {}).plannerConfig ?? {});
      return text(obj(its.builtinAgent ?? {}).model ?? planner.planModel);
    });
    return { is, names: await call(SERVER, 'GetAvailableModels', {}, a => Object.entries(modelsIn(a)).filter(([, m]) => m === is).map(([name]) => name)) };
  });

  /** Stop what it does, what runs in the background too. */
  stop = (id: string): Asked<true> => this.ask(call => call(SERVER, STOP, { cascadeId: id, killBackgroundTasks: true }, () => true as const));

  /**
   * Say something in one in the user's name. The App does not look whether it was said before: twice is twice. What comes while it is at work waits where no reading shows it, and a stop
   * leaves it there. This strategy has it come in with the next words, and not by itself after them; it is named each time, for without a name it is as the App is set.
   */
  say = ({ id, of, text: words }: Parameters<AppCalls['say']>[0]): Asked<true> => this.ask(call =>
    call(SERVER, 'SendUserCascadeMessage', { cascadeId: id, clientMessageId: of, deliveryStrategy: 'MESSAGE_DELIVERY_STRATEGY_NEXT_INVOCATION', items: [{ text: words }] }, () => true as const));

  archive = (id: string, is: boolean): Asked<true> => this.ask(call => call(CONVERSATIONS, 'UpdateConversation', { conversationId: id, annotations: { archived: is } }, () => true as const));

  private ask<T>(what: (call: Ask) => Promise<T>): Asked<T> {
    const began = this.o.clock(), end = new AbortController(), asked: { said?: Said<T>; took?: number; end(): void } = { end: () => over({ no: 'unreadable' }) }, one = { until: 0, end: asked.end };
    const over = (said: Said<T>) => {
      if (!asked.said) Object.assign(asked, { said, took: this.o.clock() - began });
      this.open.delete(one);
      end.abort();
    };
    const call: Ask = async (service, method, body, take, ms = CALL_MS) => {
      one.until = this.o.clock() + ms;
      try {
        const answer = take(obj(await this.send(`/${service}/${method}`, method, JSON.stringify(body), end.signal)));
        this.failed.delete(method);
        return answer;
      } catch (e) {
        // What the error says itself may be of the answer: its word alone goes on.
        const no = e instanceof AppError ? e.no : 'unreadable';
        if (this.failed.get(method) !== no) this.o.log?.(`the Antigravity App, ${method}: ${no}`);
        this.failed.set(method, no);
        throw new AppError(no, method);
      }
    };
    this.open.add(one);
    what(call).then(ok => over({ ok }), e => over({ no: e instanceof AppError ? e.no : 'unreadable' }));
    return asked;
  }

  private async send(url: string, method: string, body: string, signal: AbortSignal): Promise<unknown> {
    const { port, token } = this.hub(method);
    // An agent of its own: none that the environment gives a proxy, and no connection that is kept for a later call. `http` follows no redirect.
    const agent = new http.Agent({ keepAlive: false }), headers = { 'content-type': 'application/json', 'connect-protocol-version': '1', 'x-antigravity-csrf-token': token };
    const res = await new Promise<http.IncomingMessage>((resolve, reject) => {
      http.request({ host: '127.0.0.1', port, path: url, method: 'POST', agent, headers, signal }, resolve).on('error', reject).end(body);
    }).catch(e => {
      throw new AppError((e as NodeJS.ErrnoException).code === 'ECONNREFUSED' ? 'closed' : 'unreadable', method);
    });
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of res as AsyncIterable<Buffer>) {
      if ((size += chunk.length) > LONGEST) throw new AppError('unreadable', method);
      chunks.push(chunk);
    }
    const said = Buffer.concat(chunks).toString('utf8');
    if (res.statusCode === 200) return JSON.parse(said);
    if (res.statusCode === 404 && obj(JSON.parse(said)).code === 'not_found') throw new AppError('none', method);
    // A stop of one that it does not have it answers with 500.
    const isRefused = res.statusCode === 400 || (res.statusCode === 500 && method === STOP);
    throw new AppError(res.statusCode === 401 ? 'signed-out' : isRefused ? 'refused' : 'unreadable', method);
  }

  /** Where the App that runs listens, and the token: of several files that of the one that was started last. */
  private hub(method: string): { port: number; token: string } {
    const dir = path.join(this.o.home, 'daemon');
    const found = filesIn(dir, /^hub_.*\.json$/).flatMap(name => {
      const file = path.join(dir, name), h = readJson(file);
      if (!isObj(h) || !isPort(h.httpPort) || typeof h.csrfToken !== 'string' || !isThere(h.pid)) return [];
      return [{ at: statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0, port: h.httpPort, token: h.csrfToken }];
    });
    if (found.length === 0) throw new AppError('closed', method);
    return found.reduce((last, h) => (h.at > last.at ? h : last));
  }
}

// What an answer may be. What is of another shape throws, and is `unreadable`. A value that is nothing, false or empty the App leaves out.

const not = (): never => {
  throw new Error('not as it was');
};
const obj = (v: unknown): Record<string, unknown> => (isObj(v) ? v : not());
const text = (v: unknown): string => (typeof v === 'string' ? v : not());
const ident = (v: unknown): string => (IDENT.test(text(v)) ? (v as string) : not());
const flag = (v: unknown): boolean => (v === undefined || v === null ? false : typeof v === 'boolean' ? v : not());
const count = (v: unknown): number => (v === undefined || v === null ? 0 : typeof v === 'number' ? v : not());
const list = (v: unknown): unknown[] => (v === undefined || v === null ? [] : Array.isArray(v) ? v : not());
const modelsIn = (a: Record<string, unknown>): Record<string, string> => Object.fromEntries(Object.entries(obj(obj(a.response).models)).map(([name, m]) => [name, text(obj(m).model)]));
const isPort = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) < 65_536;

function isThere(pid: unknown): boolean {
  if (!Number.isSafeInteger(pid) || (pid as number) <= 0) return false;
  try {
    process.kill(pid as number, 0); // it only asks
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}
function filesIn(dir: string, name: RegExp): string[] {
  try {
    return readdirSync(dir).filter(f => name.test(f)).sort();
  } catch {
    return [];
  }
}
function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}
