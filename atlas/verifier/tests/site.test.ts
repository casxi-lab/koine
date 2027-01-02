// From the pages to a session and back (koine/0.4/A02/T01; the numbers are rows of progress/data/koine-0.4/a02-t01-cases.tsv): each
// command is made by the functions of the pages (src/board), signed, and carried out by the real verifier and the real
// launcher on a Mac that is an object (chain.ts); and what the pages say next is worked out from what these two tell the site.

import { afterEach, describe, expect, it } from 'vitest';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { commandText, type Command } from '../../shared/command/command.ts';
import { actsOf, memoryText, putAway, seatsText, sessionActs, wayOf } from '../../src/board/acts.ts';
import { actDraft, advanceDraft, advanceSteps, dispatchDraft, inHand, rowSaid, type AdvanceStep, type Draft, type Row } from '../../src/board/command.ts';
import { launcherOf, type LauncherTopic } from '../../src/board/launcher.ts';
import { sessionsOf } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { taskBoard } from '../../src/board/task.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { taskCore, taskGithub, taskLive } from '../../tests/fixtures/board/task-sample.ts';
import { accounts } from '../../tests/fixtures/sessions/sample.ts';
import type { Report } from '../verifier.ts';
import { Chain } from './chain.ts';
import { removeDirs } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMac();
});

const atlas = buildAtlas({ ...taskCore, repos: taskCore.repos.map(r => ({ ...r, head: 'c0ffee'.padEnd(40, '0') })) });
const sessions = { state: 'ok', accounts: accounts.map(a => ({ ...a, read: 'ok' })), sessions: [], questions: [], heavy: null };

/** The site over a chain: its pages have what the verifier says of the launcher, and the rows of what was signed. */
class Site {
  readonly c = new Chain();
  readonly signed: (Report & { command: Command })[] = [];

  get live(): BoardLive {
    return taskLive({ topics: { github: taskGithub, commands: { open: true, waiting: 0, recent: [] }, sessions, launcher: JSON.parse(JSON.stringify(this.c.v.verifier.launcher ?? null)) } } as Partial<BoardLive>);
  }
  step = (subject: string): AdvanceStep => advanceSteps(atlas, this.live).find(s => s.subject === subject)!;
  way = (subject: string) => wayOf(launcherOf(this.live), sessionsOf(atlas, this.live), this.step(subject));
  acts = (task: string) => actsOf(launcherOf(this.live), task).acts;

  async sign({ command: { kind, ...of }, brief }: Draft) {
    const r = await this.c.sign(kind, { ...of, ...(brief === undefined ? {} : { brief }) });
    this.signed.push(r);
    return r;
  }
  row = (r: Report & { command: Command }): Row => ({ received: '2027-01-15T08:31:00Z', command: commandText(r.command), ...this.c.report(r) } as Row);
  said = (r: Report & { command: Command }): string => rowSaid(this.row(r), r.command, (launcherOf(this.live) as Partial<LauncherTopic>).sessions).word;
  /** Which command of a task is under way, by the same rows. */
  held = (task: string): string | undefined => inHand(this.signed.map(this.row), new Set()).get(task)?.number;

  /** The start of a task, signed on the page, has opened its session and is done; the ledger has its next step. */
  async started(task: string): Promise<this> {
    const { c } = this;
    c.says({ step: { kind: 'start' } }, task);
    await this.sign(await dispatchDraft({ ...this.step(task), action: 'start', batch: undefined, brief: () => `${task}：开工\n` }, 2, undefined));
    await c.wait(2);
    c.mac.world.last.finish('做了');
    await c.wait(2);
    const { action, batch } = this.step(task);
    c.says({ step: { kind: action as 'open-batch', ...(batch === undefined ? {} : { batch }) } }, task);
    return this;
  }
}

const all = advanceSteps(atlas, new Site().live), of = (action: string) => all.find(s => s.action === action)!.subject;
const FIRST = of('start'), BATCH = of('open-batch');

describe('what is signed is what the session gets', () => {
  it('case 50: with what the owner has written at its end, whatever he writes in the box afterwards', async () => {
    const site = new Site(), { c } = site, step = site.step(FIRST);
    c.says({ step: { kind: 'start' } }, FIRST);
    const draft = await dispatchDraft(step, 2, step.crew, '先做桌面。\r\n1. 任务\n手机的下一批再说。');
    const later = await dispatchDraft(step, 2, step.crew, '先做手机。');
    const r = await site.sign(draft);
    expect(r).toMatchObject({ status: 'accepted' });
    await c.wait(2);
    const [got] = c.mac.world.last.got;
    expect(got).toMatchObject({ number: r.number, text: draft.brief });
    expect(got.text.endsWith('. 负责人另外写的（从下一行到末尾）\n先做桌面。\n1. 任务\n手机的下一批再说。')).toBe(true);
    expect(got.text).not.toBe(later.brief);
    expect(c.mac.world.last.account).toBe(c.mac.config.accounts[2]);
  });

  it('case 50: another text beside the signature is refused, also where the first line is the same, and nothing is opened', async () => {
    for (const make of [(s: AdvanceStep, note: string) => dispatchDraft(s, 2, s.crew, note), (s: AdvanceStep, note: string) => advanceDraft(s, s.crew, note)]) {
      const site = new Site(), { c } = site, step = site.step(FIRST);
      const [draft, other] = [await make(step, '先做桌面。'), await make(step, '先做手机。')];
      expect(other.brief!.split('\n')[0]).toBe(draft.brief!.split('\n')[0]);
      const r = await site.sign({ ...draft, brief: other.brief });
      expect(r).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
      await c.wait(3);
      expect([c.mac.world.claudes.length, c.v.ledger.written.length]).toEqual([0, 0]);
      expect(site.said(r)).toContain('说明全文与你签的不是同一份');
    }
  });
});

describe('先停一下 and 继续', () => {
  it('case 64: the next step is 继续 alone, what waits goes in after it, and the ledger hears nothing of either', async () => {
    const site = await new Site().started(BATCH), { c } = site, claude = c.mac.world.last, step = site.step(BATCH);
    expect([site.way(BATCH).by, site.acts(BATCH)]).toEqual(['session', ['pause']]);
    const text = taskBoard(atlas, site.live, BATCH)!.next.text;
    claude.set('busy');
    const a = await site.sign(await advanceDraft(step, step.crew));
    await c.wait(1);
    expect(site.said(a)).toContain('会话在忙');

    const p = await site.sign(actDraft('pause', BATCH));
    await c.wait(1);
    claude.absorb();
    claude.finish('做了', p.number);
    await c.wait(1);
    claude.finish(); // the turn of its own, after that one
    await c.wait(2);
    expect([site.said(p), site.said(a)]).toEqual(['照做了', expect.stringContaining('先停一下')]);
    expect(site.way(BATCH)).toMatchObject({ by: 'none', paused: true });
    expect([site.acts(BATCH), taskBoard(atlas, site.live, BATCH)!.next.text]).toEqual([['resume'], expect.stringContaining('等你让它继续')]);
    expect([c.got(a), site.held(BATCH)]).toEqual([0, a.number]);

    const r = await site.sign(actDraft('resume', BATCH));
    await c.wait(1);
    expect(c.got(r)).toBe(1);
    claude.finish('做了', r.number);
    await c.wait(2);
    expect([c.got(a), claude.got.at(-1)!.number]).toEqual([1, a.number]);
    claude.finish('做了');
    await c.wait(2);
    expect([site.said(r), site.said(a)]).toEqual(['照做了', '照做了']);
    expect([site.way(BATCH).by, site.acts(BATCH), taskBoard(atlas, site.live, BATCH)!.next.text]).toEqual(['session', ['pause'], text]);
    // Of the two there is no event; and that it was paused is nowhere in it, for nobody has told it.
    expect(c.v.ledger.written.map(e => e.command.kind)).toEqual(['dispatch', 'advance']);
  });
});

describe('what is not the launcher\'s to carry out', () => {
  it('case 65: a stage\'s gate is in the ledger and in no session, and the owner hands it on', async () => {
    const site = await new Site().started(BATCH), { c } = site, gate = all.find(s => s.action === 'gate')!, claude = c.mac.world.last, had = claude.got.length;
    expect(site.way(gate.subject)).toMatchObject({ by: 'lead', lead: expect.stringMatching(/^[A-Z][a-z]+ \d+\.\d+$/) });
    const draft = await advanceDraft(gate, undefined, '先看判据 D3。'), r = await site.sign(draft);
    await c.wait(5);
    expect(rowSaid(site.row(r))).toMatchObject({ tone: 'good', word: '已签，由你交给项目会话', next: expect.stringContaining('复制说明') });
    expect(c.v.ledger.written.at(-1)).toMatchObject({ number: r.number, command: { kind: 'advance', target: { stage: gate.subject } } });
    expect([c.got(r), claude.got.length, c.mac.world.claudes.length]).toEqual([0, had, 1]);
  });
});

describe('how many there may be', () => {
  it('case 56: of two starts that come at once, with one seat left, one is opened, and the page says of the other what is full', async () => {
    const site = new Site(), { c } = site, tasks = [FIRST, 'koine/0.4/Z09/T09'], on = () => launcherOf(site.live) as Extract<ReturnType<typeof launcherOf>, { is: 'on' }>;
    c.mac.config.seats.total = 2;
    c.mac.foreign(2, 'Koine 0.4 Z09/T08 证明');
    c.mac.world.swap = 9000;
    c.mac.wait(60);
    await c.wait(6);
    expect([seatsText({ accounts }, on().seats), memoryText(on().memory)]).toEqual(['位子：合计 1／2，Claude Code 1 0／3，Claude Code 2 1／3', 'Mac 内存紧：交换区用了 8 GB 以上。照样能开']);
    const drafts = await Promise.all(tasks.map(t => dispatchDraft({ ...site.step(FIRST), subject: t, target: { task: t }, brief: () => `${t}：开工\n` }, 1, undefined)));
    for (const t of tasks) c.says({ step: { kind: 'start' } }, t);
    const both = [];
    for (const d of drafts) both.push(await site.sign(d));
    await c.wait(6);
    expect(c.mac.world.running()).toHaveLength(1);
    expect([both.map(site.said), both.map(x => c.got(x))]).toEqual([['送到了，等会话回报', '没有做：会话的总数满了'], [1, 0]]);
    expect(site.way(FIRST)).toMatchObject({ by: 'none' });
    expect(seatsText({ accounts }, on().seats)).toBe('位子：合计 2／2，Claude Code 1 1／3，Claude Code 2 1／3');
  });
});

describe('a task that is closed', () => {
  it('cases 59 and 61: its session is put away without a signature, and one signature opens it again, without a seat', async () => {
    const site = await new Site().started(BATCH), { c } = site, { last: claude } = c.mac.world;
    const on = () => launcherOf(site.live) as Extract<ReturnType<typeof launcherOf>, { is: 'on' }>;
    // The ledger says that it is closed, and no event that the agent vouches for has it so.
    c.says({ state: 'complete' }, BATCH);
    await c.wait(11 * 60);
    expect([claude.alive, putAway(on().sessions)[0]]).toEqual([true, []]);
    c.says({ state: 'complete', by: 41 }, BATCH);
    await c.wait(60);
    expect(claude.alive).toBe(false);
    const [away] = putAway(on().sessions)[0];
    expect(away).toMatchObject({ session: claude.name, task: BATCH, status: 'stopped' });
    expect([sessionActs(away), seatsText({ accounts }, on().seats), site.acts(BATCH)]).toEqual([['restart'], '位子：合计 0／6，Claude Code 1 0／3，Claude Code 2 0／3', []]);

    const again = await site.sign(actDraft('restart', away.session));
    await c.wait(3);
    expect([site.said(again), c.mac.world.last.id, c.mac.world.last.resumed, c.got(again)]).toEqual(['照做了', claude.id, true, 1]);
    c.mac.world.last.finish('做了');
    await c.wait(15 * 60);
    expect([c.mac.world.last.alive, putAway(on().sessions).map(x => x.length), (on().seats as { total: number[] }).total]).toEqual([true, [0, 1], [0, 6]]);
  });
});

describe('a start that did not get there', () => {
  it('case 67: is given again with the account as it is, and goes on with the session that is there', async () => {
    const site = new Site(), { c } = site, step = site.step(FIRST), start = (account: number) => dispatchDraft(step, account, step.crew);
    c.says({ step: { kind: 'start' } }, FIRST);
    // It comes up, and what is said to it is lost on the way.
    c.mac.world.boots = x => (x.ready(), (x.take = () => undefined));
    const first = await site.sign(await start(2));
    await c.wait(15);
    const { sessions: [own] } = launcherOf(site.live) as { sessions: { session: string }[] } & { is: 'on' };
    await site.sign(actDraft('stop', own.session));
    await c.wait(3);
    expect([c.got(first), site.said(first)]).toEqual([0, '不知道做没做']);

    c.mac.world.boots = x => x.ready();
    const way = site.way(FIRST);
    expect(way).toMatchObject({ by: 'dispatch', own: { session: own.session, account: 2, status: 'stopped' }, choices: [] });
    expect(sessionActs((way as { own: Parameters<typeof sessionActs>[0] }).own)).toEqual(['restart']);
    // The launcher would not have it in another account.
    const other = await site.sign(await start(1));
    await c.wait(2);
    expect([site.said(other), c.mac.world.running().length]).toEqual(['没有做：Claude Code 2 里已经有它的会话', 0]);

    const again = await site.sign(await start(2));
    await c.wait(3);
    const { claudes, last } = c.mac.world;
    expect([c.got(again), last.resumed, last.name]).toEqual([1, true, own.session]);
    expect([new Set(claudes.map(x => x.id)).size, c.mac.world.running().length, (launcherOf(site.live) as { sessions: unknown[] }).sessions.length]).toEqual([1, 1, 1]);
  });
});
