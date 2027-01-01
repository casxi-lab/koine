// The Antigravity App for the tests, as the real one was seen to answer (koine/0.4/A02/T04, D1): a server on this machine, and the file that says where it
// listens, with its token. It opens a conversation each time it is asked, whatever the tag; keeps what is said to one at work until its turn is over, where no
// reading shows it; and lets that out with the next words after a stop. What a test wants besides it says with `fault`. All names here are made up.

import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppConfig } from '../config.ts';
import { tempDir } from './world.ts';

/** Marks, to be looked for where they do not belong. */
export const TOKEN = 'mark-of-the-token', ONE = 'mark-one@example.com', TWO = 'mark-two@example.com', THREE = 'mark-three@example.com';
export const MODEL = 'sample-light', OTHER = 'sample-strong';

interface Step { type: string; status: string; user?: string; of?: string }
export class Talk {
  readonly id = randomUUID();
  archived = false;
  run: 'IDLE' | 'RUNNING' | 'CANCELLING' | 'NEW' = 'IDLE';
  steps: Step[] = [];
  queue: { user: string; of?: string }[] = [];
  behind = 0;
  /** What does not stop: its turn, or what runs in the background. */
  ignores?: 'turn' | 'background';
  /** How often it still says that it is stopping. */
  private ends = 0;
  constructor(readonly login: string, readonly title: string, public model: string, readonly tags: string[]) {}

  /** Words of the user's, whoever sends them, and by what name. */
  say(user: string, of?: string): void {
    this.queue.push({ user, of });
    if (this.run === 'IDLE') this.next();
  }
  /** All that waits comes in together. */
  private next(): void {
    this.steps.push(...this.queue.splice(0).map(q => ({ type: 'USER_INPUT', status: 'DONE', ...q })));
    this.run = 'RUNNING';
  }
  /** It runs something, or asks him, and waits. */
  does(status: 'RUNNING' | 'WAITING'): void {
    this.steps.push({ type: status === 'WAITING' ? 'ASK_QUESTION' : 'RUN_COMMAND', status });
  }
  /** Its turn is over, and what waits is the next. What was stopped before stays so. */
  finish(): void {
    this.steps = [...this.steps.map(s => (s.status === 'CANCELED' ? s : { ...s, status: 'DONE' })), { type: 'PLANNER_RESPONSE', status: 'DONE' }];
    this.run = 'IDLE';
    if (this.queue.length > 0) this.next();
  }
  stop(background: boolean): void {
    if (background && this.ignores !== 'background') this.behind = 0;
    if (this.ignores === 'turn' || this.run === 'IDLE') return;
    [this.run, this.ends] = ['CANCELLING', 2];
    for (const s of this.steps) if (s.status !== 'DONE') s.status = 'CANCELED';
  }
  /** What it says that it does. Whoever asks after a stop hears twice that it is stopping. */
  says(): string {
    const is = this.run;
    if (is === 'CANCELLING' && --this.ends === 0) this.run = 'IDLE';
    return is;
  }
}

/** What goes wrong with one call: `done`, it is done all the same. `hang`: no answer; `cut`: the connection ends; `half`: in the middle of the answer; or another answer. */
export interface Fault { done?: boolean; then: 'hang' | 'cut' | 'half' | { status: number; body: unknown; location?: string } }

export class FakeApp {
  readonly home: string;
  readonly folder = tempDir();
  readonly config: AppConfig;
  /** Whose is signed in; undefined: nobody. */
  login?: string = ONE;
  models: Record<string, string> = { [MODEL]: 'M1', [OTHER]: 'M2' };
  readonly talks: Talk[] = [];
  readonly calls: { method: string; body: Record<string, any> }[] = [];
  /** The headers of the last call. */
  headers: http.IncomingHttpHeaders = {};
  /** New conversations keep their first words back. */
  keeps = false;
  fault?: (method: string, body: Record<string, any>) => Fault | undefined | void;
  /** Connections that are not answered. */
  readonly hangs = new Set<http.ServerResponse>();
  private readonly server = http.createServer((req, res) => void this.take(req, res));

  private constructor() {
    const root = path.join(tempDir(), 'g');
    this.home = path.join(root, 'antigravity');
    mkdirSync(path.join(this.home, 'daemon'), { recursive: true });
    mkdirSync(path.join(root, 'config', 'projects'), { recursive: true });
    this.config = { accounts: { 1: ONE, 2: TWO.replace('mark', 'Mark') }, folder: this.folder, models: [MODEL, OTHER, 'sample-gone'], model: MODEL };
    this.project('p1', this.folder);
  }
  static async start(): Promise<FakeApp> {
    const app = new FakeApp();
    await new Promise<void>(resolve => app.server.listen(0, '127.0.0.1', resolve));
    app.hub();
    return app;
  }
  get address(): AddressInfo {
    return this.server.address() as AddressInfo;
  }
  /** The file that says where it listens: of a process that is there, or of another. */
  hub(pid = process.pid, name = 'hub_1.json', port = this.address.port, token = TOKEN): void {
    writeFileSync(path.join(this.home, 'daemon', name), JSON.stringify({ httpPort: port, csrfToken: token, pid }));
  }
  /** As when somebody ends it. */
  quit = (): void => rmSync(path.join(this.home, 'daemon', 'hub_1.json'), { force: true });
  project(id: string, folder: string): void {
    writeFileSync(path.join(path.dirname(this.home), 'config', 'projects', `${id}.json`), JSON.stringify({ id, projectResources: { resources: [{ folderUri: pathToFileURL(folder).href }] } }));
  }
  async close(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise(resolve => this.server.close(resolve));
  }

  get last(): Talk {
    return this.talks.at(-1)!;
  }
  /** How often it was asked for this. */
  asked = (method: string): number => this.calls.filter(c => c.method === method).length;
  get opens(): number {
    return this.asked('CreateConversation');
  }
  /** A conversation that the launcher did not open. */
  add(title: string, more: Partial<Talk> = {}, login = this.login!): Talk {
    const t = Object.assign(new Talk(login, title, MODEL, []), more);
    this.talks.push(t);
    return t;
  }

  private async take(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    let text = '';
    for await (const chunk of req.setEncoding('utf8')) text += chunk;
    const method = req.url!.split('/').at(-1)!, body = JSON.parse(text) as Record<string, any>;
    this.calls.push({ method, body });
    this.headers = req.headers;
    const fault = this.fault?.(method, body) || undefined, then = fault?.then;
    let [status, said]: [number, unknown] = fault && !fault.done ? [200, {}] : req.headers['x-antigravity-csrf-token'] === TOKEN ? this.answer(method, body) : [401, { code: 'unauthenticated' }];
    if (then === 'hang') {
      this.hangs.add(res);
      return void res.on('close', () => this.hangs.delete(res));
    }
    if (then === 'cut') return void res.destroy();
    if (typeof then === 'object') [status, said] = [then.status, then.body];
    const data = Buffer.from(JSON.stringify(said));
    res.writeHead(status, { ...(typeof then === 'object' && then.location && { location: then.location }), 'content-type': 'application/json', 'content-length': data.length });
    if (then !== 'half') return void res.end(data);
    res.write(data.subarray(0, data.length >> 1), () => res.destroy());
  }

  private answer(method: string, body: Record<string, any>): [number, unknown] {
    const none: [number, unknown] = [404, { code: 'not_found' }], own = this.talks.filter(t => t.login === this.login), t = own.find(t => t.id === (body.conversationId ?? body.cascadeId));
    if (method === 'GetAuthStatus') return [200, { authResult: this.login ? { hasValidAuth: true } : {} }];
    if (!this.login) return [500, { code: 'internal' }];
    switch (method) {
      case 'GetUserStatus': return [200, { userStatus: { email: this.login } }];
      case 'GetAvailableModels': return [200, { response: { models: Object.fromEntries(Object.entries(this.models).map(([n, model]) => [n, { model }])) } }];
      case 'GetAllCascadeTrajectories':
        return [200, own.length === 0 ? {} : { trajectorySummaries: Object.fromEntries(own.map(t => [t.id, { annotations: { title: t.title, ...(t.archived && { archived: true }) }, ...((t.behind > 0 || t.run !== 'IDLE') && { notFullyIdle: true }), ...(t.behind > 0 && { backgroundTaskCount: t.behind }) }])) }];
      case 'CreateConversation': {
        if (body.projectId !== 'p1') return none;
        if (!Object.hasOwn(this.models, body.model)) return [400, { code: 'invalid_argument' }];
        const one = this.add(body.title);
        one.model = body.model;
        one.tags.push(...body.tags);
        if (this.keeps) one.queue.push({ user: body.prompt[0].text });
        else one.say(body.prompt[0].text);
        return [200, { conversation: { id: one.id } }];
      }
      case 'ListConversations': {
        const found = own.filter(t => (body.tags ?? []).every((x: string) => t.tags.includes(x)) && (body.includeArchived || !t.archived));
        return [200, found.length === 0 ? {} : { conversations: found.map(({ id }) => ({ id })) }];
      }
      case 'GetConversation': return t ? [200, { state: { runState: `RUN_STATE_${t.says()}` }, annotations: { title: t.title } }] : none;
      case 'GetConversationMetadata': return t ? [200, { metadata: { staticConfig: { builtinAgent: { model: this.models[t.model] ?? t.model } } } }] : none;
      case 'GetCascadeTrajectorySteps':
        return t ? [200, { steps: t.steps.slice(body.stepOffset ?? 0).map(s => ({ type: `CORTEX_STEP_TYPE_${s.type}`, status: `CORTEX_STEP_STATUS_${s.status}`, metadata: {}, ...(s.user !== undefined && { userInput: { items: [{ text: s.user }], ...(s.of !== undefined && { clientMessageId: s.of }) } }) })) }] : none;
      case 'CancelCascadeInvocation':
        if (!t) return [500, { code: 'internal' }];
        t.stop(body.killBackgroundTasks === true);
        return [200, {}];
      case 'SendUserCascadeMessage':
        if (!t) return none;
        t.say(body.items[0].text, body.clientMessageId);
        return [200, {}];
      case 'UpdateConversation':
        if (!t) return none;
        t.archived = body.annotations.archived;
        return [200, {}];
      default: return [500, { code: 'unimplemented' }];
    }
  }
}
