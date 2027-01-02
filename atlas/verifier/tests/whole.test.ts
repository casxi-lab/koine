// The whole way of a command (koine/0.4/A02/T01): from the page's request at the atlas server to a session and back to the server's list.
// The programs are real, and what lies between them (./programs.ts). Not real are the Mac and the Claude Codes on it, koine's main, the
// passkey, and the time: it goes by only while the verifier has nothing to do, a hundred times as fast. With a page in a browser it
// is ../../e2e/whole.spec.ts. "Case n" is a row of progress/data/koine-0.4/a02-t01-cases.tsv.

import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FRESH_MS } from '../../launcher/protocol.ts';
import { type Means, write } from '../../launcher/writer.ts';
import { type Ask, askedOf } from '../../shared/ask.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify, type Question, questionDigest } from '../../shared/command/digest.ts';
import { makeKeys, sendPushes } from '../pushes.ts';
import type { Report } from '../verifier.ts';
import { BASIS, type Chain, TASK } from './chain.ts';
import { Phone, PushService } from './phones.ts';
import { Programs, RECORD } from './programs.ts';
import { tempDir } from './rig.ts';

const LIMIT = { timeout: 20_000, interval: 10 };
const CREW = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
const OPEN = { action: 'open-batch', batch: 1, ...CREW, basis: BASIS };

const ends: (() => unknown)[] = [];
afterEach(async () => {
  for (const end of ends.splice(0).reverse()) await end();
});

class Whole extends Programs {
  async start(): Promise<this> {
    ends.push(() => this.end());
    await super.start();
    await vi.waitFor(async () => expect(await this.site()).toMatchObject({ open: true }), LIMIT);
    return this;
  }

  /**
   * The launcher reads the next command that it is given, and does not come to it until it wakes: the verifier waits 20 seconds of its own,
   * and asks again after that. `given`: how many it was given; `answer`: what it says of the first then.
   */
  hangs(): { given: number; wake: () => void; answer?: unknown } {
    const program = this.c.wire.program!, handle = program.handle.bind(program);
    let wake!: () => void;
    const awake = new Promise<void>(r => (wake = r)), hung: ReturnType<Whole['hangs']> = { given: 0, wake };
    program.handle = async r => {
      if ((r as { op: string }).op !== 'do' || hung.given++ > 0) return handle(r);
      await awake;
      return (hung.answer = await handle(r)) as never;
    };
    return hung;
  }

  async page(method: string, url: string, body?: unknown): Promise<any> {
    const res = await fetch(this.server.pages + url, { method, headers: { 'X-authentik-username': 'test', origin: this.server.commands!.origin, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    expect(res.status, url).toBeLessThan(300);
    return res.json();
  }
  site = (): Promise<{ open: boolean; commands: Report[] }> => this.page('GET', '/api/commands');
  live = async (): Promise<any> => ((await this.page('GET', '/api/live')) as { topics: Record<string, unknown> }).topics.launcher;

  /** Sign a command and send it as the page does. */
  async sign(kind: string, more: Parameters<Chain['command']>[1] = {}): Promise<{ command: Command; number: string; again(): Promise<unknown> }> {
    const { command, brief } = await this.c.command(kind, more), { brief: _, ...d } = await this.c.v.delivery(command);
    const again = () => this.page('POST', '/api/commands', { ...d, ...(brief === undefined ? {} : { brief }) });
    await again();
    return { command, number: (await identify(command)).number, again };
  }
  async withdraw(command: Command): Promise<string> {
    const w = await this.c.v.withdrawal(command, { at: new Date(this.c.mac.world.now).toISOString().replace(/\.\d+/, '') });
    await this.page('POST', '/api/commands', await this.c.v.delivery(w));
    return (await identify(w)).number;
  }

  /** What the site's list says of a command. */
  async says(number: string): Promise<string> {
    const r = (await this.site()).commands.find(x => x.number === number);
    return [r?.status === 'accepted' && r.stage ? undefined : r?.status, r?.reason, r?.stage?.at, r?.stage?.reason, r?.stage?.detail].filter(Boolean).join(' ');
  }
  until = (number: string, what: string) => vi.waitFor(async () => expect(await this.says(number)).toBe(what), LIMIT);
  /** Let the time of the Mac go on. */
  async pass(seconds: number): Promise<void> {
    const { world } = this.c.mac, then = world.now + seconds * 1000;
    await vi.waitFor(() => expect(world.now).toBeGreaterThanOrEqual(then), LIMIT);
  }

  /** The task is started, in a session that is at rest. */
  async started(): Promise<this> {
    const d = await this.sign('dispatch');
    await this.until(d.number, 'delivered');
    await this.merged();
    this.c.mac.world.last.finish('做了');
    await this.until(d.number, 'done');
    return this;
  }
  got = (number: string): number => this.c.got({ number });

  /** Its session asks these, and its channel server writes what the launcher has it write, as from the worktree of the task; what the session is told of them. */
  async asks(...questions: Ask[]): Promise<{ number?: string }[]> {
    const claude = this.c.mac.world.last, call = claude.ask(...questions);
    const ledger = { socket: '', agent: 0, projects: ['koine'], koine: '/w' }, means: Means = {
      readPeer: () => undefined as never, planned: async () => ({ commit: this.main.commit, criteria: ['D1', 'D2'], decisions: 'OD-D' }), ask: (async (_, r) => this.agent.agent.handle(r, '/w/worktrees/koine/0.4-x')) as Means['ask'],
    };
    for (let n = claude.drafts.length; ; n++) {
      await vi.waitFor(() => expect(claude.drafts.length > n || claude.heard[call]?.at(-1)?.is === 'asked').toBe(true), LIMIT);
      const draft = claude.drafts[n];
      if (!draft) return claude.heard[call].at(-1)!.asked!;
      const { written, ...more } = await write({ task: TASK, ledger, draft }, means);
      claude.writes(written, { id: draft.id, ...more });
    }
  }
}
const whole = () => new Whole().start();

describe('from the page to a session and back', () => {
  it('a dispatch, then a batch: each is said once, the site shows how far it is, and both are done when the ledger says so (case 41)', async () => {
    const w = await whole(), d = await w.sign('dispatch');
    await w.until(d.number, 'delivered');
    const claude = w.c.mac.world.last;
    expect(claude.got[0].text).toContain(`${TASK}：开工`);
    expect(await w.live()).toMatchObject({ answers: true, sessions: [{ session: claude.name, task: TASK, account: 1, status: 'busy' }], paused: [] });
    // Before the session says a word the start is there, by a record that cites the dispatch.
    await w.merged();
    await w.until(d.number, 'done');
    claude.finish('做了');

    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'delivered');
    expect(await w.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], ...CREW, command: a.number })).toMatchObject({ ok: true });
    await w.until(a.number, 'handed done');
    claude.finish('做了');
    expect([w.got(d.number), w.got(a.number)]).toEqual([1, 1]);
    // Nothing of a brief, of a path or of an account's name is where it does not belong.
    const said = [...w.log, ...w.c.v.log, JSON.stringify(await w.live())].join('\n');
    for (const secret of ['开工', 'projects', w.c.mac.config.accounts['1'], w.c.mac.config.state]) expect(said).not.toContain(secret);
  });

  it('koine/0.4/A02/T02, cases 1 and 10: a message is said once, and its answer is at the site once, also when both programs are started anew before it gets there', async () => {
    const w = await whole(), d = await w.sign('dispatch');
    await w.until(d.number, 'delivered');
    const claude = w.c.mac.world.last;
    claude.finish('做了');
    await w.until(d.number, 'done');
    expect(await w.live()).toMatchObject({ talk: true });
    const m = await w.sign('message', { body: { text: '停在哪里？' } }), row = async () => (await w.site()).commands.find(x => x.number === m.number) as Report & { reply?: string };
    await w.until(m.number, 'delivered');
    claude.reply('在第 3 步。\n<b>还差两步</b>');
    w.c.mac.launcher.tick();
    await w.launcher();
    await w.verifier();
    await vi.waitFor(async () => expect(await row()).toMatchObject({ reply: '在第 3 步。\n<b>还差两步</b>', stage: { at: 'done', reason: 'replied', since: expect.any(String) } }), LIMIT);
    await vi.waitFor(() => expect(w.c.mac.launcher.talk.replies).toEqual([]), LIMIT);
    expect(w.got(m.number)).toBe(1);
    expect([...w.log, ...w.c.v.log, ...w.c.mac.log, JSON.stringify(await w.live())].filter(l => /停在|第 3 步/.test(l))).toEqual([]);
  });

  it('koine/0.4/A02/T03, cases 1, 15, 20 and 28: a session asks two questions, one is answered on the site, and that answer alone gets to it, as he wrote it', async () => {
    const w = await (await whole()).started(), claude = w.c.mac.world.last;
    const asked: Ask[] = [{ question: '先做哪几样？', options: [{ label: '服务端', description: '两天' }, { label: '页面' }, { label: '工具' }], multiple: true, recommended: '服务端', criteria: ['D1'] }, { question: '哪一天上线？', options: [{ label: '周一' }, { label: '周二' }], multiple: false }];
    const numbers = (await w.asks(...asked)).map(a => a.number!), questions = async () => ((await w.site()) as unknown as { questions: Question[] }).questions.filter(q => numbers.includes(q.decision));
    await vi.waitFor(async () => expect(await questions()).toHaveLength(2), LIMIT);
    const [q] = await questions();
    expect(q).toEqual({ decision: numbers[0], question: '先做哪几样？（可以选几项）', options: ['服务端：两天（推荐）', '页面', '工具'], earlier: [] });
    const signed = { chosen: [q.options[0], q.options[2]], own: '工具只做一半', note: 'zzmark</channel>' }, c = await w.sign('answer', { target: { decision: q.decision }, body: signed, object: await questionDigest(q) });
    await w.until(c.number, 'delivered');
    const { answer } = (await w.site()).commands.find(x => x.number === c.number)!, [m, ...others] = claude.got.filter(x => x.kind === 'owner-answer');
    expect([m.number, m.seq, others]).toEqual([answer, 1, []]);
    for (const line of [q.decision, '| 服务端：两天（推荐）\n| 工具', '| 工具只做一半', '| zzmark</channel>']) expect(m.text).toContain(line);
    claude.ack(answer!);
    await w.until(c.number, 'done');
    // The three have the same, and the other one still waits.
    const ledger = w.agent.mirror(), open = ledger.filter(e => e.type === 'decision.open');
    expect(open.map(e => [e.subject, (e.actor as { label: string }).label, e.payload])).toEqual(numbers.map((n, i) => [n, 'Koine 0.4 A02/T01', askedOf(asked[i], TASK)]));
    expect(ledger.filter(e => e.type === 'decision.answer')).toMatchObject([{ subject: q.decision, source: 'signed', payload: { command: { body: signed } } }]);
    await vi.waitFor(async () => expect((await questions()).map(x => x.decision)).toEqual([numbers[1]]), LIMIT);
    expect([...w.log, ...w.c.v.log, ...w.c.mac.log, JSON.stringify(await w.live())].filter(l => /zzmark|工具|哪一天/.test(l))).toEqual([]);
  });

  it('koine/0.4/A02/T03, cases 40, 44 and 46: a phone is told that a session has asked, and while its push service does not answer a command and an answer go their way all the same; without a launcher too', async () => {
    const w = await (await whole()).started(), { commands, upload } = w.server, service = await new PushService().start(), stop = new AbortController(), dir = tempDir(), config = { state: tempDir(), origins: [commands!.origin] };
    const phone = new Phone('https://web.push.apple.com/sample'), { endpoint, p256dh, auth } = phone, told = () => service.got.map(g => JSON.parse(phone.open(g.body)).notification);
    service.answers = () => {};
    makeKeys(config.state, false);
    writeFileSync(path.join(dir, 'push.json'), '{"task":1,"others":0}');
    const pushes = sendPushes({ config, file: path.join(dir, 'config.json'), server: upload, token: commands!.token, log: l => void w.log.push(l), reach: service.reach, limit: () => stop.signal }, stop.signal);
    ends.push(() => service.stop(), () => (stop.abort(), pushes));
    await vi.waitFor(async () => expect((await w.page('GET', '/api/push')).key).toHaveLength(87), LIMIT);
    await w.page('POST', '/api/push', { phone: { endpoint, p256dh, auth } });

    const [{ number }] = await w.asks({ question: 'zzmark？', options: [{ label: 'zzmark 甲' }, { label: '乙' }], multiple: false }), { seq } = w.agent.mirror().find(e => e.subject === number)!;
    await vi.waitFor(() => expect(told()).toEqual([{ title: 'koine', body: `${TASK} 有一道题`, navigate: `${commands!.origin}/decisions`, tag: String(seq) }]), LIMIT);
    const [q] = ((await w.site()) as unknown as { questions: Question[] }).questions, answer = await w.sign('answer', { target: { decision: q.decision }, body: { chosen: [q.options[0]] }, object: await questionDigest(q) });
    await w.until(answer.number, 'delivered');
    w.c.mac.world.last.ack((await w.site()).commands.find(x => x.number === answer.number)!.answer!);
    w.c.mac.world.last.finish('做了');
    await w.until(answer.number, 'done');
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'delivered');
    expect([service.got.length, w.log.filter(l => l.startsWith('push'))]).toEqual([1, []]); // that one is still on its way

    // The next one is told by a service that answers, and with no launcher there.
    stop.abort();
    await pushes;
    await w.launcher(false);
    service.answers = () => 201;
    const end = new AbortController(), anew = sendPushes({ config, file: path.join(dir, 'config.json'), server: upload, token: commands!.token, log: l => void w.log.push(l), reach: service.reach, now: () => Date.parse('2027-01-15T08:00:01Z') }, end.signal); // when agent.ts asks
    ends.push(() => (end.abort(), anew));
    await w.agent.asks({ decision: 'OD-D990' });
    await vi.waitFor(async () => expect((await w.page('GET', '/api/push')).phones).toMatchObject([{ service: 'Apple', sent: expect.any(String) }]), LIMIT);
    expect(told()).toHaveLength(2);
    expect([...w.log, ...w.c.v.log, readFileSync(path.join(config.state, 'pushes.json'), 'utf8'), JSON.stringify([await w.page('GET', '/api/push'), told()])].filter(l => /zzmark|OD-D|sample/.test(l))).toEqual([]);
  });

  it('case 10: a fixed file that is not as packaged: the site has its name, and the launcher is heard all the same', async () => {
    const w = await whole(), { mac } = w.c;
    for (const file of ['channel.mjs', 'mcp.json', 'prompt.md', 'prompt-ultracode.md']) {
      const at = path.join(mac.lib, file), as = readFileSync(at, 'utf8');
      appendFileSync(at, ' ');
      const d = await w.sign('dispatch');
      await w.until(d.number, `not-done not-opened ${file}`);
      writeFileSync(at, as);
      expect([await w.live(), mac.world.running()]).toMatchObject([{ answers: true }, []]);
    }
    await w.started();
    const s = await w.sign('stop');
    await w.until(s.number, 'done');
    expect(w.log.filter(l => /launcher/.test(l))).toEqual([]);
  });

  it('more sessions than the site takes, and one that runs with what it does not take: it still has the launcher, and how far each command is', async () => {
    const w = await (await whole()).started(), { launcher, world } = w.c.mac, [open] = launcher.roster.sessions, { run: _, ...stopped } = open;
    launcher.roster.sessions.unshift(...Array.from({ length: 51 }, (_, i) => ({ ...stopped, id: `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`, task: 'koine/0.4/A01/T00' })));
    world.last.line({ model: { id: 'Sample 5.5' }, effort: { level: 'low' } });
    // It is told with what else there is to tell, and else within 25 seconds: before that is said the launcher has read it.
    await w.pass(11);
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'delivered');
    await vi.waitFor(async () => expect((await w.live()).sessions[0]).toMatchObject({ session: open.id.slice(0, 8), actual: { model: null, effort: 'low' } }), LIMIT);
    expect((await w.live()).sessions).toHaveLength(50);
    expect(w.log.filter(l => /launcher/.test(l))).toEqual([]);
  });

  it('case 15: what was signed for has changed while it waited: a batch is open, the task is stopped, or a decision holds it up that names no task and is only named by the task\'s wait', async () => {
    const changes: Record<string, (w: Whole) => Promise<unknown>> = {
      'a batch': w => w.agent.stores('batch.open', TASK, { batch: 1, criteria: ['D1'] }),
      'a stop': w => w.agent.stores('task.stop', TASK, { rule: 1, record: RECORD.record, until: '样例' }),
      'a decision': async w => {
        await w.agent.asks({ decision: 'OD-D990' });
        await w.agent.stores('wait.set', TASK, { reason: 'owner-decision', criteria: [], on: 'OD-D990', until: '样例' });
      },
    };
    for (const [what, change] of Object.entries(changes)) {
      const w = await (await whole()).started(), claude = w.c.mac.world.last;
      claude.set('busy');
      const a = await w.sign('advance', { body: OPEN });
      await w.until(a.number, 'queued busy');
      await change(w);
      claude.finish();
      await w.until(a.number, 'not-done premise');
      if (what === 'a decision') {
        // It holds again, and that one is still over.
        await w.agent.stores('decision.answer', 'OD-D990', { answer: '页面', answered_by: '负责人', file: 'x.json', sha256: 'b'.repeat(64) }, 'transcribed');
        await w.pass(40);
      }
      expect([await w.says(a.number), w.got(a.number)], what).toEqual(['not-done premise', 0]);
    }
  });

  it('case 17: sent twice, and again after the verifier and the launcher have started anew: once', async () => {
    const w = await (await whole()).started(), a = await w.sign('advance', { body: OPEN });
    await a.again();
    await w.until(a.number, 'delivered');
    await w.verifier();
    await a.again();
    await w.launcher();
    await a.again();
    await w.pass(20);
    expect([await w.says(a.number), w.got(a.number), w.c.mac.world.running().length]).toEqual(['delivered', 1, 1]);
  });

  it('case 20: the launcher hangs with a command, which is taken back meanwhile, and another is signed: only that is done', async () => {
    const w = await (await whole()).started(), hung = w.hangs(), { verifier } = w.c.v, { taken } = verifier;
    // The withdrawal gets to the verifier in real time, and here ten seconds are a tenth of one: on a slow machine the command would be handed
    // over anew before that (the next case). So no time goes by until both of them are there.
    w.stands = () => verifier.taken < taken + 2;
    const a = await w.sign('advance', { body: OPEN });
    await vi.waitFor(() => expect(hung.given).toBe(1), LIMIT);
    const back = await w.withdraw(a.command);
    await vi.waitFor(async () => expect(await w.says(a.number)).toBe('withdrawn'), { timeout: 40_000, interval: 50 });
    const b = await w.sign('advance', { body: OPEN });
    hung.wake();
    await w.until(b.number, 'delivered');
    expect([hung.given, hung.answer, await w.says(back), w.got(a.number), w.got(b.number)]).toEqual([2, { ok: false, code: 'late' }, 'accepted', 0, 1]);
  });

  it('case 20: the withdrawal gets to the verifier only after the command was handed over anew: that is done once, the withdrawal is refused as late, and another is taken once it is over', async () => {
    const w = await (await whole()).started(), hung = w.hangs(), ask = fetch;
    vi.stubGlobal('fetch', async (url: URL | string, o: RequestInit) => {
      const res = await ask(url, o);
      const isLate = String(url).endsWith('/next') && (await res.clone().text()).includes('withdraw');
      while (isLate && hung.given < 2) await sleep(5, undefined, { signal: o.signal! });
      return res;
    });
    ends.push(() => vi.unstubAllGlobals());
    const a = await w.sign('advance', { body: OPEN });
    await vi.waitFor(() => expect(hung.given).toBe(1), LIMIT);
    const back = await w.withdraw(a.command);
    await vi.waitFor(async () => expect(await w.says(a.number)).toBe('delivered'), { timeout: 40_000, interval: 50 });
    await w.until(back, 'refused already-started');
    // No other is taken while it is not over; and the launcher, awake, says of what it was given first that it has it.
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'refused in-hand');
    hung.wake();
    await vi.waitFor(() => expect(hung.answer).toEqual({ ok: true, state: 'delivered' }), LIMIT);
    await w.pass(20);
    w.c.mac.world.last.finish('做了');
    await w.until(a.number, 'done');
    const d = await w.sign('advance', { body: OPEN });
    await w.until(d.number, 'delivered');
    expect([w.got(a.number), w.got(b.number), w.got(d.number), w.c.mac.world.running().length]).toEqual([1, 0, 1, 1]);
  });

  it('case 21: the launcher is killed once it had received a command, and once it was about to send one: the first is done by the next launcher, of the second nobody knows; the task goes on', async () => {
    const w = await (await whole()).started(), { world } = w.c.mac;
    // The journal and the roster are written for `received`; then, to send it, the journal again.
    for (const [left, ends_, times] of [[2, 'delivered', 1], [4, 'unknown', 0]] as const) {
      world.last.set('idle');
      world.fuse = { left, when: 'before' };
      const a = await w.sign('advance', { body: OPEN });
      await vi.waitFor(() => expect(world.fuse!.left).toBeLessThan(0), LIMIT);
      world.fuse = undefined;
      await w.launcher();
      await w.until(a.number, ends_);
      expect(w.got(a.number)).toBe(times);
      if (times) world.last.finish('做了');
      if (times) await w.until(a.number, 'done');
    }
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'delivered');
  });

  it('cases 28 and 33: at work, an advance waits for its own turn, one taken back is not sent, and 先停一下 is said at once', async () => {
    const w = await (await whole()).started(), claude = w.c.mac.world.last;
    claude.set('busy');
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'queued busy');
    const back = await w.withdraw(a.command);
    await w.until(a.number, 'withdrawn');
    await w.until(back, 'accepted');
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'queued busy');
    const p = await w.sign('pause');
    await vi.waitFor(() => expect(w.got(p.number)).toBe(1), LIMIT);
    claude.absorb();
    await w.until(p.number, 'delivered merged');
    claude.finish('做了');
    await vi.waitFor(() => expect(w.got(p.number)).toBe(2), LIMIT);
    claude.finish();
    await w.until(p.number, 'done');
    await w.until(b.number, 'queued paused');
    expect((await w.live()).paused).toEqual([TASK]);
    const r = await w.sign('resume');
    await w.until(r.number, 'done');
    claude.finish('做了');
    await w.until(b.number, 'delivered');
    expect([w.got(a.number), w.got(b.number), claude.queue]).toEqual([0, 1, []]);
  });

  it('cases 30 and 31: a stop and a restart are done at once, at work and without the ledger; what waited is over, and only what is signed after the stop goes on', async () => {
    const w = await (await whole()).started(), { world } = w.c.mac;
    world.last.set('busy');
    const r = await w.sign('restart');
    await w.until(r.number, 'done');
    world.last.set('busy');
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'queued busy');
    w.agent.close();
    const s = await w.sign('stop');
    await w.until(s.number, 'done');
    expect(world.running()).toEqual([]);
    await w.agent.start();
    await w.until(a.number, 'not-done session-stopped');
    await w.pass(1);
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'delivered');
    expect([world.running().length, w.got(a.number), w.got(b.number)]).toEqual([1, 0, 1]);
  });

  it('case 32: signed while the launcher is not there, and it comes after five minutes: none of the four is done, and the advance is', async () => {
    const w = await (await whole()).started();
    await w.launcher(false);
    const four = [await w.sign('stop'), await w.sign('restart'), await w.sign('pause'), await w.sign('resume')], a = await w.sign('advance', { body: OPEN });
    for (const x of [...four, a]) await w.until(x.number, 'queued launcher');
    expect(await w.live()).toMatchObject({ answers: false, since: expect.stringMatching(/Z$/) });
    w.c.mac.world.now += FRESH_MS;
    for (const x of four) await w.until(x.number, 'not-done no-launcher');
    await w.launcher();
    await w.until(a.number, 'delivered');
    expect([w.c.mac.world.terminated, four.map(x => w.got(x.number))]).toEqual([[], [0, 0, 0, 0]]);
  });

  it('case 40: one that came to nothing: taken back, the ledger no longer has it and what the site says stands; not taken back, a batch can still be opened on it; and another is taken', async () => {
    const w = await (await whole()).started();
    // Of a batch that is not the next one.
    const a = await w.sign('advance', { body: { ...OPEN, batch: 2 } });
    await w.until(a.number, 'not-done premise');
    await w.withdraw(a.command);
    await w.until(a.number, 'withdrawn not-done premise');
    // Another is not sent, for the task is stopped meanwhile; it goes on, and a session opens the batch on that one.
    w.c.mac.world.last.set('busy');
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'queued busy');
    await w.agent.stores('task.stop', TASK, { rule: 1, record: RECORD.record, until: '样例' });
    await w.until(b.number, 'not-done premise');
    await w.agent.stores('task.resume', TASK, { basis: '样例' });
    const d = await w.sign('advance', { body: OPEN });
    await w.until(d.number, 'queued busy');
    const opens = (command: string) => w.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], ...CREW, command });
    expect(await opens(a.number)).toMatchObject({ ok: false, outcomes: [{ code: 'command-withdrawn' }] });
    expect(await opens(b.number)).toMatchObject({ ok: true });
    await w.until(b.number, 'handed not-done premise');
    expect([w.got(a.number), w.got(b.number)]).toEqual([0, 0]);
  });
});
