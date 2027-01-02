// The loop that tells the owner's phones of a question (../pushes.ts; koine/0.4/A02/T03, D4). "Case n" is a row of progress/data/koine-0.4/a02-t03-cases.tsv.
// The site is the test's, and holds a request as the real one does; the push service is that of ./phones.ts, over https. All times are of one clock, which
// goes on only while the loop waits, whether for the site or by itself: nothing here takes as long as it says. What the real site gives is in
// ./whole.test.ts and ../../deploy/tests/test_push.py.

import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { chmodSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import { type AddressInfo, createServer as createRaw } from 'node:net';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { writeWhole } from '../../ledger/agent/store.ts';
import { run } from '../commands.ts';
import { makeKeys, sendPushes } from '../pushes.ts';
import { LAB, PUBLIC } from './passkey.ts';
import { Phone, type Pushed, PushService } from './phones.ts';
import { AT, removeDirs, tempDir } from './rig.ts';

const service = new PushService();
beforeAll(() => service.start());
afterAll(() => service.stop());
const ends: (() => unknown)[] = [];
afterEach(async () => {
  for (const end of ends.splice(0)) await end();
  removeDirs();
});

const A = 'koine/0.4/A02/T03', B = 'krepi/0.1/F00/T02', START = Date.parse(AT), HOUR = 3600;
interface Question { seq: number; at: string; project: string; task?: string; own: boolean }
interface Listed { id: string; endpoint: string; p256dh: string; auth: string; origin: string; after: number; test?: { id: string; at: string } }
interface Said { key: string; mark: string; wait: number; tested: string[]; phones: { id: string; sent?: string; failed?: { at: string; why: string }; state?: string }[] }
const at = (seconds: number) => new Date(START + seconds * 1000).toISOString().replace('.000', '');
let phones = 0;

class Pushes {
  now = START;
  questions: Question[] = [];
  listed: Listed[] = [];
  readonly log: string[] = [];
  /** What the loop has said with its requests. */
  readonly said: Said[] = [];
  /** What the site answers in place of that, or how. */
  answers?: () => number | object;
  /** Of a push: what ends it is the test's. */
  limits: { ms: number; ends: AbortController }[] = [];
  write = writeWhole;
  /** Where the push service is, for the loop. */
  readonly reach = { ...service.reach };
  readonly config = { state: tempDir(), origins: [LAB, PUBLIC] };
  readonly file = path.join(tempDir(), 'config.json');
  private readonly real = new Map<string, Phone>();
  private until = START;
  private resume = () => {};
  private there = () => {};
  private stopped?: () => Promise<void>;
  private url = '';

  static async with(push: object | null = {}): Promise<Pushes> {
    const t = new Pushes();
    makeKeys(t.config.state, false);
    if (push) writeFileSync(path.join(path.dirname(t.file), 'push.json'), JSON.stringify(push));
    const server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c)).on('end', () => void t.site(JSON.parse(Buffer.concat(chunks).toString('utf8')) as Said).then(a => (typeof a === 'number' ? res.writeHead(a).end('{}') : res.end(JSON.stringify(a)))));
    });
    await once(server.listen(0, '127.0.0.1'), 'listening');
    t.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    service.got.length = service.connections = 0;
    service.answers = () => 201;
    ends.push(() => t.stop(), () => (server.closeAllConnections(), server.close()));
    return t;
  }

  /** As the site does: at once what is not what the loop has, and else when it has waited. Not before the test goes on. */
  private async site(said: Said): Promise<number | object> {
    this.said.push(said);
    for (let waits = said.wait * 1000; ;) {
      if (this.now >= this.until) {
        await new Promise<void>(resolve => {
          this.resume = resolve;
          this.there();
        });
      }
      if (this.answers) return this.answers();
      const value = { phones: this.listed, questions: this.questions }, mark = createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);
      if (mark !== said.mark || waits <= 0) return { mark, ...value };
      const step = Math.min(waits, Math.max(1, this.until - this.now));
      this.now += step;
      waits -= step;
    }
  }
  /** Start it (again, as a new process would: from its files alone), and wait for its first request. */
  async start(): Promise<this> {
    await this.stop();
    const end = new AbortController(), arrives = new Promise<void>(resolve => (this.there = resolve));
    const done = sendPushes({
      config: this.config, file: this.file, server: this.url, token: 'x', log: l => void this.log.push(l), now: () => this.now, pause: async ms => void (this.now += Math.ceil(ms)),
      limit: ms => {
        const ends = new AbortController();
        this.limits.push({ ms, ends });
        return ends.signal;
      },
      reach: this.reach, write: (...given) => this.write(...given),
    }, end.signal);
    this.stopped = async () => {
      end.abort();
      this.resume();
      await done;
    };
    await Promise.race([arrives, done]);
    return this;
  }
  async stop(): Promise<void> {
    await this.stopped?.();
    this.stopped = undefined;
  }
  /** Let so many seconds go by; it waits for the site again then. */
  async run(seconds: number): Promise<void> {
    this.until = this.now + seconds * 1000;
    const arrives = new Promise<void>(resolve => (this.there = resolve));
    this.resume();
    await arrives;
  }

  /** Questions of a task, or of none (''), registered now one after the other. */
  ask(task = A, { own = true, n = 1, seq = (this.questions.at(-1)?.seq ?? 0) + 1, when = at(Math.floor((this.now - START) / 1000)) } = {}): number {
    for (let i = 0; i < n; i++) this.questions.push({ seq: seq + i, at: when, project: task.split('/')[0] || 'koine', ...(task && { task }), own });
    return seq;
  }
  answer = (...seqs: number[]) => void (this.questions = this.questions.filter(q => !seqs.includes(q.seq)));
  /** A phone turns its notifications on. */
  phone(more: Partial<Listed> = {}, host = 'web.push.apple.com'): Listed {
    const p = new Phone(`https://${host}/sample-${++phones}`), { endpoint, p256dh, auth } = p;
    const row = { id: phones.toString(16).padStart(16, '0'), endpoint, p256dh, auth, origin: PUBLIC, after: this.questions.at(-1)?.seq ?? 0, ...more };
    this.real.set(row.endpoint, p);
    this.listed.push(row);
    return row;
  }
  opened = (g: Pushed) => JSON.parse(this.real.get(g.url)!.open(g.body)) as { notification: Record<string, string> };
  /** What was sent, or to one phone alone, opened. */
  got = (p?: Listed) => service.got.filter(g => !p || g.url === p.endpoint).map(g => this.opened(g).notification);
  bodies = (p?: Listed) => this.got(p).map(n => n.body);
  /** What the site was told of a phone last. */
  of = ({ id }: Listed) => this.said.at(-1)!.phones.find(p => p.id === id);
  account = () => readFileSync(path.join(this.config.state, 'pushes.json'), 'utf8');
}
const to = (p: Listed) => (g: Pushed) => g.url === p.endpoint;

describe('a question', () => {
  it('A02/T03, case 40: of a task\'s own session is told after 10 seconds without an answer, one of another session after 10 minutes, and one that was answered never', async () => {
    const t = await (await Pushes.with()).start();
    t.phone();
    const own = t.ask(A), quick = t.ask(A, { own: false }), slow = t.ask(B, { own: false });
    await t.run(9);
    expect(t.got()).toEqual([]);
    await t.run(2);
    expect(t.bodies()).toEqual([`${A} 有一道题`]);
    t.answer(quick, own);
    await t.run(580);
    expect(t.got()).toHaveLength(1);
    await t.run(11);
    expect(t.got().slice(1)).toEqual([{ title: 'krepi', body: `${B} 有一道题`, navigate: `${PUBLIC}/decisions`, tag: String(slow) }]);
    await t.run(2 * HOUR);
    expect(t.got()).toHaveLength(2);
  });

  it('A02/T03, case 40: one of the task\'s own does not wait for one that another session asks of the same task right after it', async () => {
    const t = await (await Pushes.with()).start();
    t.phone();
    t.ask(A);
    await t.run(6);
    t.ask(A, { own: false });
    await t.run(6);
    expect(t.bodies()).toEqual([`${A} 有一道题`]);
    await t.run(600);
    expect(t.bodies()).toEqual([`${A} 有一道题`, `${A} 有一道题`]);
  });

  it('A02/T03, case 40: the two times are what push.json says, where it says so', async () => {
    const t = await (await Pushes.with({ task: 30, others: 60 })).start();
    t.phone();
    t.ask(A);
    t.ask(B, { own: false });
    await t.run(28);
    expect(t.bodies()).toEqual([]);
    await t.run(4);
    expect(t.bodies()).toEqual([`${A} 有一道题`]);
    await t.run(30);
    expect(t.bodies()).toEqual([`${A} 有一道题`, `${B} 有一道题`]);
  });

  it('A02/T03, case 43: those that a task asks together are one notification, those of two tasks two, and of one without a task there is the project alone', async () => {
    const t = await (await Pushes.with()).start();
    t.phone();
    t.ask(A, { n: 3 });
    t.ask(B);
    t.ask('');
    await t.run(8);
    const last = t.ask(A); // of those that came together the last one counts
    await t.run(6);
    expect(t.got().map(({ title, body }) => [title, body])).toEqual([['krepi', `${B} 有一道题`], ['koine', '有一道题']]);
    await t.run(5);
    expect(t.got().slice(2)).toEqual([{ title: 'koine', body: `${A} 有 4 道题`, navigate: `${PUBLIC}/decisions`, tag: String(last) }]);
    // What another session has asked of the same task long ago is a question of its own: nothing keeps it back.
    t.ask(A, { own: false });
    await t.run(300);
    t.ask(A, { own: false });
    await t.run(302);
    expect(t.bodies().slice(3)).toEqual([`${A} 有一道题`]);
    await t.run(300);
    expect(t.bodies().slice(3)).toEqual([`${A} 有一道题`, `${A} 有一道题`]);
  });

  it('A02/T03, case 42: is told though a later one was sent before it, also by a verifier that was started again; and no phone is told of what was there before it', async () => {
    const t = await (await Pushes.with()).start(), first = t.phone();
    t.ask(A, { own: false });
    await t.run(602);
    expect(t.bodies()).toHaveLength(1); // the first time; and now it is busy
    service.answers = (_, res) => void res.writeHead(503, { 'retry-after': '120' }).end();
    t.ask(A, { own: false });
    await t.run(602);
    expect(t.bodies()).toHaveLength(2);
    service.answers = () => 201;
    t.ask(B);
    await t.run(12);
    expect(t.bodies().slice(2)).toEqual([`${B} 有一道题`]);
    await t.start();
    const second = t.phone();
    await t.run(125);
    expect(t.bodies().slice(3)).toEqual([`${A} 有一道题`]);
    t.ask(B);
    await t.run(12);
    expect([t.bodies(first).slice(4), t.bodies(second)]).toEqual([[`${B} 有一道题`], [`${B} 有一道题`]]);
  });

  it('A02/T03, case 45: is told once, whether the verifier is started again, the site has lost its file and gets it back, or names an event from before', async () => {
    const t = await (await Pushes.with()).start(), p = t.phone();
    t.ask(A, { n: 2 });
    await t.run(12);
    expect(t.bodies()).toEqual([`${A} 有 2 道题`]);
    await t.start();
    await t.run(60);
    const { listed } = t;
    t.listed = [];
    await t.run(60);
    await t.start();
    await t.run(60);
    t.listed = listed;
    await t.run(60);
    p.after = 5;
    for (const seq of [1, 2, 3, 5]) t.ask(B, { seq });
    await t.run(60);
    expect(t.got()).toHaveLength(1);
    t.ask(B, { seq: 6 });
    await t.run(12);
    expect(t.bodies().slice(1)).toEqual([`${B} 有一道题`]);
    // A day after it was registered it is forgotten, and not told any more.
    expect(Object.keys(JSON.parse(t.account())[p.id].items)).toEqual(['1', '2', '6']);
    t.ask(B, { seq: 7, when: at(-24 * HOUR) });
    await t.run(24 * HOUR);
    expect(t.got()).toHaveLength(2);
    expect(JSON.parse(t.account())).toEqual({ [p.id]: { sent: expect.any(String), items: {} } });
  });

  it('A02/T03, case 42: one that was being sent when the verifier was stopped is not sent again; one that the service wants later is', async () => {
    const t = await (await Pushes.with()).start(), p = t.phone();
    t.ask(A);
    let there = () => {};
    const arrives = new Promise<void>(resolve => (there = resolve));
    service.answers = () => there(); // and nothing more
    void t.run(12);
    await arrives;
    expect(JSON.parse(t.account())[p.id].items).toEqual({ 1: { at: START, is: 'sending', times: 1 } });
    await t.stop();
    service.answers = () => 201;
    await t.start();
    await t.run(HOUR);
    expect(t.got()).toHaveLength(1);
    service.answers = () => 429;
    t.ask(A);
    await t.run(12);
    expect(JSON.parse(t.account())[p.id].items[2]).toMatchObject({ is: 'later', times: 1 });
    service.answers = () => 201;
    await t.start();
    await t.run(31);
    expect([t.got().length, JSON.parse(t.account())[p.id].items[2]]).toEqual([3, { at: expect.any(Number), is: 'sent', times: 2 }]);
  });

  it('A02/T03, case 44: nothing but the project, the task, how many and where to open it is on its way, in the log, in the account or in what the site is told', async () => {
    const t = await (await Pushes.with()).start(), p = t.phone({}, 'fcm.googleapis.com');
    // A site that says more than it is to.
    t.questions.push({ seq: 1, at: AT, project: 'koine', task: A, own: true, ...{ decision: 'OD-D901', question: 'zzmark', options: ['zzmark'] } });
    await t.run(12);
    const [g] = service.got, text = [...t.log, t.account(), JSON.stringify(t.said), JSON.stringify(g.headers)].join('\n');
    expect(t.opened(g)).toEqual({ web_push: 8030, notification: { title: 'koine', body: `${A} 有一道题`, navigate: `${PUBLIC}/decisions`, tag: '1' } });
    for (const never of ['zzmark', 'OD-D', p.endpoint, p.p256dh, p.auth]) expect(text, never).not.toContain(never);
    expect(text).not.toContain(JSON.parse(readFileSync(path.join(t.config.state, 'push-key.json'), 'utf8')).privateKey);
    expect(t.log).toEqual(['push: phone 1 (fcm.googleapis.com): 201']);
  });
});

describe('the push service', () => {
  it('A02/T03, case 46: answers 404 or 410, and nothing goes to that phone until its notifications are turned on again; 413 and 302 are the end of that one', async () => {
    for (const status of [404, 410, 413, 302, 400]) {
      const t = await (await Pushes.with()).start(), p = t.phone(), isGone = status === 404 || status === 410;
      service.answers = () => status;
      t.ask(A);
      await t.run(12);
      service.answers = () => 201;
      t.ask(B);
      await t.run(HOUR);
      expect(t.bodies(), String(status)).toEqual([`${A} 有一道题`, ...(isGone ? [] : [`${B} 有一道题`])]);
      expect(t.of(p), String(status)).toEqual(isGone ? { id: p.id, state: 'reopen' } : { id: p.id, sent: expect.any(String) });
      if (!isGone) continue;
      // It is another one then, with what comes after that.
      t.listed = [];
      const anew = t.phone();
      t.ask(A);
      await t.run(12);
      expect(t.bodies(anew), String(status)).toEqual([`${A} 有一道题`]);
      await t.stop();
    }
  });

  it('A02/T03, case 46: is asked again after 429 and 5xx, when it says or each time later, five times in all', async () => {
    const t = await (await Pushes.with()).start(), p = t.phone(), times: number[] = [];
    service.answers = () => (times.push(t.now), times.length % 2 ? 500 : 429);
    t.ask(A);
    await t.run(120);
    expect(t.of(p)).toEqual({ id: p.id }); // it may be sent yet
    await t.run(HOUR);
    expect(times.map((x, i) => Math.round((x - (times[i - 1] ?? START)) / 1000)).map((s, i) => s - [10, 30, 60, 120, 240][i]).every(late => late >= 0 && late <= 2), JSON.stringify(times)).toBe(true);
    expect(times).toHaveLength(5);
    expect(t.of(p)).toEqual({ id: p.id, failed: { at: expect.any(String), why: '500' } });
    for (const [says, seconds] of [['100', 100], [new Date(Date.now()).toUTCString(), 30]] as const) {
      times.length = 0;
      service.answers = (_, res) => (times.push(t.now), times.length === 1 ? void res.writeHead(503, { 'retry-after': says }).end() : 201);
      t.ask(A);
      await t.run(200);
      expect(times, says).toHaveLength(2);
      expect(Math.round((times[1] - times[0]) / 1000) - seconds, says).toBeLessThanOrEqual(2);
      expect(times[1] - times[0], says).toBeGreaterThanOrEqual(seconds * 1000);
    }
    // Later than a day after the question there is nothing more to tell.
    times.length = 0;
    service.answers = (_, res) => (times.push(t.now), void res.writeHead(503, { 'retry-after': String(25 * HOUR) }).end());
    t.ask(A);
    await t.run(26 * HOUR);
    expect([times.length, t.of(p)]).toEqual([1, { id: p.id, sent: expect.any(String), failed: { at: expect.any(String), why: 'a-day' } }]);
    // One that has its answer before it is sent again is no failure, then or a day later.
    const other = t.phone(), last = t.ask(A);
    await t.run(20);
    t.answer(last);
    await t.run(25 * HOUR);
    expect([times.length, t.of(other)]).toEqual([3, { id: other.id }]); // one to each
  });

  it('A02/T03, case 46: has it, and does not answer, or not with a status of its own: that is the end of it, and the next one is sent', async () => {
    const t = await (await Pushes.with()).start(), p = t.phone();
    let there = () => {};
    const ways: [string, string, (res: ServerResponse) => void][] = [
      ['nothing', 'ABORT_ERR', () => there()], // for 10 seconds
      ['closed', 'ECONNRESET', res => void res.socket!.destroy()],
      ['half an answer', 'ECONNRESET', res => void res.socket!.end('HTTP/1.1 201 Crea')],
      ['another protocol', 'closed without an answer', res => void res.socket!.write('HTTP/1.1 101 Switching Protocols\r\nupgrade: x\r\nconnection: upgrade\r\n\r\n')],
    ];
    for (const [how, why, answers] of ways) {
      const arrives = new Promise<void>(resolve => (there = resolve));
      t.log.length = t.limits.length = service.got.length = 0;
      service.answers = (_, res) => answers(res);
      t.ask(A);
      const runs = t.run(HOUR);
      if (how === 'nothing') {
        await arrives;
        expect(t.limits.map(l => l.ms)).toEqual([10_000]);
        t.limits[0].ends.abort();
      }
      await runs;
      expect([t.got().length, t.of(p)!.failed, t.log], how).toEqual([1, { at: expect.any(String), why: 'no-answer' }, [`push: phone 1 (web.push.apple.com): no-answer ${why}`]]);
      service.answers = () => 201;
      t.ask(A);
      await t.run(12);
      expect(t.of(p), how).toEqual({ id: p.id, sent: expect.any(String) });
    }
  });

  it('A02/T03, case 46: has nothing of it while there is no connection: it is tried again like one that the service wants later, five times in all', async () => {
    const raw = createRaw(c => void c.on('error', () => {}).once('data', () => c.destroy()));
    await once(raw.listen(0, '127.0.0.1'), 'listening');
    ends.push(() => raw.close());
    const { port } = raw.address() as AddressInfo;
    for (const [how, reach, why] of [['nobody there', { port: 1 }, 'ECONNREFUSED'], ['closed in the handshake', { port }, 'ECONNRESET'], ['another certificate', { ca: undefined }, 'DEPTH_ZERO_SELF_SIGNED_CERT']] as const) {
      const t = await (await Pushes.with()).start(), p = t.phone(), line = `push: phone 1 (web.push.apple.com): no-answer ${why}`;
      Object.assign(t.reach, reach);
      t.ask(A);
      await t.run(12);
      expect([t.of(p), t.log], how).toEqual([{ id: p.id }, [line]]); // it may be sent yet
      Object.assign(t.reach, service.reach);
      await t.run(32);
      expect([t.got().length, t.of(p)], how).toEqual([1, { id: p.id, sent: expect.any(String) }]);
      Object.assign(t.reach, reach);
      t.log.length = 0;
      t.ask(A);
      await t.run(HOUR);
      expect([t.log, t.of(p)?.failed, t.got().length], how).toEqual([Array(5).fill(line), { at: expect.any(String), why: 'no-answer' }, 1]);
    }
  });

  it('A02/T03, case 47: of two phones the one that was not told is told later, also after a start; 403 stops one alone', async () => {
    const t = await (await Pushes.with()).start(), one = t.phone(), two = t.phone();
    service.answers = g => (to(two)(g) ? 503 : 201);
    t.ask(A);
    await t.run(12);
    expect([t.got(one).length, t.got(two).length]).toEqual([1, 1]);
    await t.start();
    service.answers = () => 201;
    await t.run(40);
    expect([t.got(one).length, t.got(two).length]).toEqual([1, 2]);
    service.answers = g => (to(one)(g) ? 403 : 201);
    t.ask(A);
    await t.run(12);
    service.answers = () => 201;
    t.ask(A);
    await t.run(12);
    expect([t.got(one).length, t.got(two).length]).toEqual([2, 4]);
    expect([t.of(one), t.of(two)]).toEqual([{ id: one.id, sent: expect.any(String), state: 'refused' }, { id: two.id, sent: expect.any(String) }]);
    // Both: the page says then that it is the key. Each is told again once its notifications are turned on anew.
    service.answers = () => 403;
    t.ask(A);
    await t.run(12);
    expect([t.of(one)?.state, t.of(two)?.state]).toEqual(['refused', 'refused']);
    service.answers = () => 201;
    t.listed = [];
    const anew = [t.phone(), t.phone()];
    t.ask(B);
    await t.run(12);
    expect(anew.map(p => t.bodies(p))).toEqual([[`${B} 有一道题`], [`${B} 有一道题`]]);
  });

  it('A02/T03, case 48: gets the same signature for an hour, and then another', async () => {
    const t = await (await Pushes.with()).start();
    t.phone();
    for (const seconds of [12, 1500, 2200, 12]) {
      t.ask(A);
      await t.run(seconds);
    }
    const [a, b, c, d] = service.got.map(g => g.headers.authorization);
    expect([b, c]).toEqual([a, a]);
    expect(d).not.toBe(a);
    expect(d).toMatch(/^vapid t=[\w.-]+, k=[\w-]{87}$/);
  });

  it('A02/T03, case 49: an address that is none of the three services\', or keys that are none, are not gone to, and the other phones are told', async () => {
    const t = await (await Pushes.with()).start(), bad = ['https://evil.example/x', 'http://web.push.apple.com/x', 'https://web.push.apple.com:8443/x', 'https://u:p@web.push.apple.com/x', 'https://xfcm.googleapis.com/x', 'https://127.0.0.1/x'].map(endpoint => t.phone({ endpoint }));
    bad.push(t.phone({ p256dh: Buffer.alloc(65, 4).toString('base64url') }), t.phone({ origin: 'https://evil.example' }));
    const good = t.phone({}, 'updates.push.services.mozilla.com');
    t.ask(A);
    await t.run(12);
    expect([service.connections, t.bodies(good)]).toEqual([1, [`${A} 有一道题`]]);
    for (const p of bad) expect(t.of(p), p.endpoint).toEqual({ id: p.id, failed: { at: expect.any(String), why: 'unfit' } });
    expect(t.log.join()).not.toMatch(/evil|8443|127\.0\.0\.1/);
  });
});

describe('the loop', () => {
  it('sends a test that the owner has asked for, once, and says that it did', async () => {
    const t = await (await Pushes.with()).start(), p = t.phone(), test = { id: `test-${'a'.repeat(16)}`, at: AT };
    p.test = test;
    await t.run(3);
    expect(t.got()).toEqual([{ title: 'atlas', body: '测试通知', navigate: `${PUBLIC}/decisions`, tag: test.id }]);
    expect(t.said.at(-1)!.tested).toEqual([test.id]);
    await t.start();
    await t.run(30);
    expect([t.got().length, t.said.at(-1)!.tested]).toEqual([1, [test.id]]);
    // To one that gets nothing any more there is none, and it is over too.
    service.answers = () => 410;
    t.ask(A);
    await t.run(12);
    p.test = { ...test, id: `test-${'b'.repeat(16)}` };
    await t.run(12);
    expect([t.got().length, t.said.at(-1)!.tested]).toEqual([2, [p.test.id]]);
    // One that the service wants later than in a day is over then, and was not sent. The site gives it no more once it hears that.
    service.answers = (_, res) => void res.writeHead(503, { 'retry-after': String(25 * HOUR) }).end();
    const other = t.phone();
    other.test = { id: `test-${'c'.repeat(16)}`, at: at(Math.floor((t.now - START) / 1000)) };
    await t.run(24 * HOUR - 60);
    expect([t.of(other), t.said.at(-1)!.tested.includes(other.test.id)]).toEqual([{ id: other.id }, false]);
    delete other.test;
    await t.run(120);
    expect(t.of(other)).toEqual({ id: other.id, failed: { at: expect.any(String), why: 'a-day' } });
  });

  it('A02/T03, case 59: without push.json there is nothing of it; without a key, or with a file that is not as it should be, that is in the log', async () => {
    const t = await (await Pushes.with(null)).start();
    expect([t.said, t.log]).toEqual([[], []]);
    const push = (o: Pushes) => path.join(path.dirname(o.file), 'push.json'), state = (o: Pushes, name: string) => path.join(o.config.state, name);
    const wrong: [string, (o: Pushes) => void][] = [
      ['push.json is not', o => writeFileSync(push(o), '{"task":-1}')],
      ['push.json is not', o => writeFileSync(push(o), '{"tasks":1}')],
      ['push.json is not', o => writeFileSync(push(o), '[]')],
      ['push.json', o => chmodSync(push(o), 0o666)],
      ['there is no key yet', o => rmSync(state(o, 'push-key.json'))],
      ['push-key.json has mode 644', o => chmodSync(state(o, 'push-key.json'), 0o644)],
      ['pushes.json is not as it was written', o => writeFileSync(state(o, 'pushes.json'), '{"x":1}', { mode: 0o600 })],
    ];
    for (const [why, spoil] of wrong) {
      const o = await Pushes.with();
      spoil(o);
      await o.start();
      expect([o.said, o.log], why).toEqual([[], [expect.stringMatching(new RegExp(`^push: no phone is told: .*${why}`))]]);
    }
  });

  it('A02/T03, case 59: leaves a site that knows nothing of it alone for 5 minutes, and waits longer each time for one that fails', async () => {
    const t = await (await Pushes.with()).start(), times: number[] = [];
    t.phone();
    t.ask(A);
    t.answers = () => (times.push(t.now), 404);
    await t.run(1000);
    expect(times.map((x, i) => (x - (times[i - 1] ?? x)) / 1000)).toEqual([0, 300, 300, 300]);
    times.length = 0;
    for (const bad of [503, [], { phones: [], questions: [] }, { mark: 'x', phones: [], questions: {} }, { mark: 'x', phones: null, questions: [] }, { mark: 'x', phones: Array(11).fill(t.listed[0]), questions: [] }, { mark: 'x', phones: [], questions: Array.from({ length: 1001 }, () => ({ seq: 1, at: AT, project: 'koine', own: true })) }]) {
      t.answers = () => (times.push(t.now), bad);
      await t.run(130);
      expect(t.said.at(-1)!.mark, JSON.stringify(bad).slice(0, 60)).toBe('');
    }
    expect(times.length).toBeGreaterThanOrEqual(7);
    expect(new Set(t.log)).toEqual(new Set(['the site knows nothing of them', 'it answers 503', 'its answer is not one of questions'].map(why => `push: no questions from the site: ${why}`)));
    t.answers = undefined;
    await t.run(130);
    expect(t.bodies()).toEqual([`${A} 有一道题`]);
  });

  it('A02/T03, case 44: a question or a phone that is not as it should be is left out alone; of a task that is none of its project the project is told, and no word of it anywhere', async () => {
    const t = await (await Pushes.with()).start(), odd = t.phone({ after: -1 }), p = t.phone(), words = '要不要照 OD-D901 的第二种做';
    t.ask(A);
    for (const task of [words, `${A} ${words}`, B]) t.questions.push({ seq: t.questions.length + 1, at: AT, project: 'koine', task, own: true });
    t.questions.push({ seq: 5, at: AT, project: `koine ${words}`, own: true }, { seq: 6, at: words, project: 'koine', own: true });
    await t.run(60);
    expect([t.bodies(p), t.got(odd)]).toEqual([[`${A} 有一道题`, '有 3 道题'], []]);
    expect(t.log).toEqual(['the task of the question #2', 'the task of the question #3', 'the task of the question #4', 'a question', 'phone 1'].map(what => `push: left out of what the site gives: ${what}`).concat(Array(2).fill('push: phone 2 (web.push.apple.com): 201')));
    for (const where of [JSON.stringify(t.got()), t.log.join(), t.account(), JSON.stringify(t.said)]) for (const word of [words, 'OD-D901', B]) expect(where).not.toContain(word);
  });

  it('writes down that it sends before it does: what cannot be written is not sent, and is once it can', async () => {
    const t = await (await Pushes.with()).start();
    t.phone();
    t.ask(A);
    t.write = () => {
      throw Object.assign(new Error('full'), { code: 'ENOSPC' });
    };
    await t.run(60);
    expect([service.connections, t.log]).toEqual([0, ['push: the account cannot be written: full']]);
    t.write = writeWhole;
    await t.run(40);
    expect(t.bodies()).toEqual([`${A} 有一道题`]);
  });

  it('has a key that is made once, is its user\'s alone, and is another one only where that is said', async () => {
    const state = tempDir(), config = { state, rpId: 'x', origins: [LAB], enrolOrigin: LAB }, file = path.join(state, 'push-key.json'), said: string[] = [];
    const t = { say: (l: string) => void said.push(l) } as unknown as Parameters<typeof run>[2], key = () => JSON.parse(readFileSync(file, 'utf8')) as { publicKey: string; privateKey: string };
    expect(await run(['push-key'], config, t)).toBe(0);
    const first = key();
    expect([statSync(file).mode & 0o777, said]).toEqual([0o600, [`made: ${first.publicKey}`]]);
    expect(await run(['push-key'], config, t)).toBe(0);
    expect([key(), said.at(-1)]).toEqual([first, `there is one already, and it stays: ${first.publicKey}`]);
    expect(await run(['push-key', '--replace'], config, t)).toBe(0);
    expect(key()).not.toEqual(first);
    expect(said.join()).not.toContain(key().privateKey);
    for (const wrong of [['push-key', '--other'], ['push-key', '--replace', 'x']]) expect(await run(wrong, config, t)).toBe(2);
    expect(existsSync(path.join(state, 'pushes.json'))).toBe(false);
  });
});
