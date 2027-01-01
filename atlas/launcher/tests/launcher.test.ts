// The launcher on a Mac without processes (world.ts). The numbers are those of progress/data/koine-0.4/a02-t01-cases.tsv.

import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FORMS } from '../../shared/command/command.ts';
import { readSessionName } from '../../shared/session-names.ts';
import { titleOf } from '../launcher.ts';
import { FRESH_MS, WHEN } from '../protocol.ts';
import type { Message } from '../wire.ts';
import { at, BRIEF, type Claude, removeDirs, Rig, SCREENS, START, Stopped, TASK } from './world.ts';

afterEach(removeDirs);

describe('opening', () => {
  it('opens a session for a dispatch, says the brief when it is ready, and reads back what it runs with', async () => {
    const r = new Rig();
    r.world.boots = c => (c.screens = [SCREENS.channels, SCREENS.autocompact, '']);
    const c = await r.do('dispatch', { body: { workspace: 'shared', model: 'sample-6', effort: 'low' } });
    expect(c.answer).toEqual({ ok: true, state: 'received' });
    expect((await r.session()).status).toBe('opening');
    r.wait(2);
    const { last } = r.world;
    expect(last.keys).toEqual(['Enter', 'Escape']);
    expect(last.got).toEqual([{ op: 'send', kind: 'owner-command', number: c.number, seq: 1, text: BRIEF }]);
    expect(await r.of(c)).toEqual({ state: 'delivered' });
    expect(await r.session()).toEqual({
      session: last.id.slice(0, 8), task: TASK, account: 1, status: 'busy', dialog: false, otherVersion: false, oldChannel: false,
      asked: { model: 'sample-6', effort: 'low', ultracode: false }, actual: { model: 'sample-6', effort: 'low', ultracode: false },
    });
    last.finish('做了');
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'done' });
  });

  it('gives it a title that is read as its task, from the task alone', () => {
    expect(titleOf(TASK)).toBe('Koine 0.4 A02/T01');
    expect(readSessionName(titleOf(TASK), ['koine'])?.task).toBe(TASK);
    expect(readSessionName(titleOf(TASK, '测试 '), ['koine'])).toBeUndefined();
  });

  it('case 6: says where the model, the effort or ultracode is another than was asked for, and speaks all the same', async () => {
    for (const [what, change] of [
      ['model', (f: any) => (f.model.id = 'sample-6')], ['effort', (f: any) => (f.effort.level = 'low')], ['ultracode', undefined],
    ] as const) {
      const r = new Rig();
      r.world.boots = c => {
        c.ready();
        const file = c.env('ATLAS_STATUS')!, f = JSON.parse(readFileSync(file, 'utf8'));
        change?.(f);
        writeFileSync(file, JSON.stringify(f));
        if (!change) c.screens = [SCREENS.prompt('○ medium · ultracode · /effort')];
      };
      const c = await r.do('dispatch');
      r.wait(1);
      const { asked, actual } = await r.session();
      expect(Object.keys(asked).filter(k => asked[k as 'model'] !== actual[k as 'model'])).toEqual([what]);
      expect(await r.of(c)).toEqual({ state: 'delivered' });
    }
  });

  it.each([
    ['one that is not on the list', '─'.repeat(200) + '\n  Something new\n  ❯ Yes\n    No\n  Enter to confirm · Esc to cancel\n'],
    ['the resuming from a summary', SCREENS.resume], ['the browser tools', SCREENS.chrome], ['the imports', SCREENS.imports],
    ['one of the list that stands at another option', SCREENS.channels.replace('❯ 1.', '  1.').replace('  2. Exit', '❯ 2. Exit')],
  ])('case 7: presses no key for a dialog it does not know: %s', async (_, screen) => {
    const r = new Rig();
    r.world.boots = c => (c.screens = [screen]);
    const c = await r.do('dispatch');
    r.wait(60);
    expect((await r.session()).dialog).toBe(true);
    r.wait(61);
    expect(r.world.last).toMatchObject({ keys: [], alive: false, got: [] });
    expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'dialog' });
    expect((await r.sync()).sessions).toEqual([]);
  });

  it('case 7: nor for one that comes after one it knows, or that does not say which keys it takes', async () => {
    const plain = `${SCREENS.resume.split('\n').slice(0, -2).join('\n')}\n`;
    for (const [screens, keys, soon] of [[[SCREENS.channels, SCREENS.resume, ''], ['Enter'], true], [[plain], [], false]] as const) {
      const r = new Rig();
      r.world.boots = c => (c.screens = [...screens]);
      const c = await r.do('dispatch');
      r.wait(60);
      expect((await r.session()).dialog).toBe(soon);
      r.wait(61);
      expect(r.world.last).toMatchObject({ keys, alive: false, got: [] });
      expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'dialog' });
    }
  });

  it('presses a key once for a dialog, however long the dialog stays on the screen', async () => {
    const r = new Rig();
    r.world.boots = c => (c.screens = [SCREENS.channels, SCREENS.channels, SCREENS.channels]);
    await r.do('dispatch');
    r.wait(100);
    expect(r.world.last.keys).toEqual(['Enter']);
  });

  it('case 8: presses no key once the session is ready, whatever is on its screen', async () => {
    const r = new Rig(), claude = await r.opened();
    for (const screen of [SCREENS.channels, SCREENS.autocompact]) {
      claude.screens = [screen];
      await r.do('advance');
      r.wait(30);
      claude.finish('做了');
      r.wait(1);
    }
    expect(claude.keys).toEqual([]);
  });

  it.each([
    ['channel', c => c.ready(), c => (c.state = undefined)], ['tools', c => c.ready(), c => (c.state = { ...c.state!, listed: false })],
    ['status', c => c.ready(), c => c.set('waiting')], ['status', c => c.ready(), c => c.set('idle', 'another session')], ['exited', c => c.die(), () => undefined],
  ] as [string, (c: any) => void, (c: any) => void][])('case 9: stops what does not become ready, says where it stood (%s), and leaves no seat taken', async (step, boots, then) => {
    const r = new Rig();
    r.world.boots = c => (boots(c), then(c));
    const c = await r.do('dispatch');
    if (step !== 'exited') {
      r.wait(119);
      expect(await r.of(c)).toEqual({ state: 'received' });
    }
    r.wait(2);
    expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'not-opened', detail: step });
    expect(r.world.running()).toEqual([]);
    expect(r.world.last.got).toEqual([]);
    expect((await r.sync()).sessions).toEqual([]);
  });

  it('says so when tmux opens nothing, or the workspace is not there', async () => {
    const r = new Rig();
    r.world.tmux = false;
    expect(await r.of(await r.do('dispatch').then(c => (r.wait(1), c)))).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'tmux' });
    const away = new Rig({ workspaces: { shared: '/Volumes/not a volume/x' } });
    expect(await away.of(await away.do('dispatch').then(c => (away.wait(1), c)))).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'volume' });
    expect([...r.world.claudes, ...away.world.claudes]).toEqual([]);
  });

  it.each(['channel.mjs', 'mcp.json', 'prompt.md', 'prompt-ultracode.md'])('case 10: opens nothing when one byte of %s is another', async file => {
    const r = new Rig(), where = path.join(r.lib, file), bytes = readFileSync(where);
    bytes[bytes.length >> 1] ^= 1;
    writeFileSync(where, bytes);
    const c = await r.do('dispatch');
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'not-opened', detail: file });
    expect(r.world.claudes).toEqual([]);
  });

  it('case 45: opens nothing for what is not in the config, and says what', async () => {
    const r = new Rig();
    for (const [detail, over] of [
      ['workspace', { body: { workspace: 'other' } }], ['model', { body: { workspace: 'shared', model: 'sample-7' } }],
      ['effort', { body: { workspace: 'shared', effort: 'max' } }], ['account', { account: 3 }],
    ] as const) expect((await r.do('dispatch', over)).answer).toEqual({ ok: true, state: 'not-done', reason: 'not-allowed', detail });
    expect(r.world.claudes).toEqual([]);
  });

  it('case 45: nor puts a brief into the session of a task that has another workspace than it names', async () => {
    const r = new Rig();
    r.config.workspaces.other = r.config.workspaces.shared;
    const claude = await r.opened();
    expect((await r.do('dispatch', { body: { workspace: 'other' } })).answer).toEqual({ ok: true, state: 'not-done', reason: 'not-allowed', detail: 'workspace' });
    expect(claude.got).toHaveLength(1);
  });

  it('design row 28: says so when what was said in the session is not there to go on with, each time, and starts nothing', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.die();
    rmSync(path.join(claude.account, 'projects', '-sample', `${claude.id}.jsonl`));
    r.wait(1);
    for (const kind of ['advance', 'dispatch', 'restart']) {
      const c = await r.do(kind, kind === 'restart' ? { target: { session: claude.name } } : {});
      r.wait(5);
      expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'record' });
    }
    expect(r.world.claudes).toHaveLength(1);
  });

  it('case 46: opens no second session of a task in another account, and names the one that has it', async () => {
    const r = new Rig();
    await r.opened();
    expect((await r.do('dispatch', { account: 2 })).answer).toEqual({ ok: true, state: 'not-done', reason: 'elsewhere', detail: '1' });
    expect(r.world.claudes).toHaveLength(1);
  });

  it('case 46: nor beside one that it did not open, in whichever account, by the name it has or once had', async () => {
    for (const [account, name, over] of [
      [2, 'Koine 0.4 A02/T01', {}], [1, 'Koine 0.4 A02/T01', {}], [2, 'koine 0.4 a02/t01 证明', {}],
      [2, '另一件事', { formerNames: [{ name: 'Sample', until: 1, sessionId: 'a' }, { name: 'Koine 0.4 A02/T01', until: 2, sessionId: 'a' }] }],
    ] as const) {
      const r = new Rig();
      r.foreign(account, name, over);
      expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'not-done', reason: 'elsewhere', detail: String(account) });
      expect((await r.do('dispatch', { account: 2 })).answer).toMatchObject({ reason: 'elsewhere', detail: String(account) });
      expect(r.world.claudes).toHaveLength(0);
    }
  });

  it('DD-617: one that reviews the task, by the name it has, keeps nothing from being opened, gone on with or started anew; one that had the task\'s own name before is the task\'s', async () => {
    const review = 'Koine 0.4 A02/T01 审查 第 1 轮', r = new Rig();
    r.foreign(1, review);
    r.foreign(2, 'Koine 0.4 A02/T01 审查', { formerNames: [{ name: review, until: 1, sessionId: 'a' }] });
    r.foreign(2, 'Sample', { formerNames: [{ name: review, until: 1, sessionId: 'a' }] });
    const claude = await r.opened(), again = await r.restart();
    r.wait(3);
    expect([(await r.of(again)).state, r.world.last.id]).toEqual(['done', claude.id]);
    r.world.last.finish('做了');
    r.world.last.die();
    r.wait(1);
    const a = await r.do('advance');
    r.wait(1);
    expect([(await r.of(a)).state, r.world.claudes.length]).toEqual(['delivered', 3]);
    for (const [name, former] of [[review, 'Koine 0.4 A02/T01'], ['Koine 0.4 A02/T01', review], [review, 'Koine 0.4 A02/T01 证明']]) {
      const other = new Rig();
      other.foreign(2, name, { formerNames: [{ name: former, until: 1, sessionId: 'a' }] });
      expect((await other.do('dispatch')).answer).toMatchObject({ reason: 'elsewhere', detail: '2' });
    }
  });

  it('design row 73: opens one beside the sessions of other tasks, those that lead a project, and those that are over', async () => {
    const r = new Rig();
    for (const name of ['Koine 0.4', 'Koine 0.4 A02/T02', 'Kalyx 0.4 A02/T01', '测试 Koine 0.4 A02/T01', 'Koine']) r.foreign(2, name);
    r.world.others.delete(r.foreign(2, 'Koine 0.4 A02/T01'));
    // The Mac was started anew: what has the pid now is another program.
    r.foreign(2, 'Koine 0.4 A02/T01', { startedAt: START - 60_000 });
    rmSync(path.join(r.config.accounts[1], 'sessions'), { recursive: true });
    const c = await r.sign('dispatch', 0, { account: 2 });
    expect(await r.give(c)).toEqual({ ok: true, state: 'received' });
  });

  it('case 46: one in the background that nobody has named is of no task, and is read', async () => {
    const r = new Rig();
    r.foreign(2, 'Sample', { kind: 'bg', name: undefined });
    expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'received' });
    // By a name it had once it is the task's.
    const other = new Rig();
    other.foreign(2, 'Sample', { kind: 'bg', name: undefined, formerNames: [{ name: 'Koine 0.4 A02/T01', until: 1, sessionId: 'a' }] });
    expect((await other.do('dispatch')).answer).toMatchObject({ reason: 'elsewhere', detail: '2' });
  });

  it('case 46: reads once more what was being written, or has ended', async () => {
    for (const [then, answer] of [
      ['{}', { state: 'not-done', reason: 'elsewhere', detail: 'unread-2' }], ['Koine 0.4 A02/T01', { state: 'not-done', reason: 'elsewhere', detail: '2' }], ['Sample', { state: 'received' }], ['over', { state: 'received' }],
    ] as const) {
      const r = new Rig(), pid = r.foreign(2, then), whole = readFileSync(r.fileOf(2, pid), 'utf8'), { start } = r.world;
      writeFileSync(r.fileOf(2, pid), whole.slice(0, 60));
      let looked = 0;
      r.world.start = p => {
        if (p === pid && ++looked === 2) {
          if (then === 'over') r.world.others.delete(pid);
          else writeFileSync(r.fileOf(2, pid), then === '{}' ? then : whole);
        }
        return start.call(r.world, p);
      };
      expect((await r.do('dispatch')).answer, then).toEqual({ ok: true, ...answer });
      expect(looked, then).toBe(answer.state === 'received' ? 3 : 2); // once more right before it is opened
    }
  });

  it('case 46: opens none while an account cannot be read, and says which', async () => {
    const breaks: ((r: Rig) => void)[] = [
      r => rmSync(r.config.accounts[2], { recursive: true }),
      r => writeFileSync(r.fileOf(2, r.foreign(2, 'Sample')), '{"pid": 9'),
      r => r.foreign(2, 'Sample', { name: undefined }),
      r => r.foreign(2, 'Sample', { kind: 'interactive', name: undefined }),
      r => r.foreign(2, 'Sample', { kind: 'bg', name: null }),
      r => r.foreign(2, 'Sample', { kind: 'bg', name: undefined, startedAt: undefined }),
      r => r.foreign(2, 'Sample', { formerNames: ['Sample'] }),
      r => ((r.world.start = pid => { throw new Error(`cannot say when ${pid} was started`); }), r.foreign(2, 'Sample')),
    ];
    for (const broken of breaks) {
      const r = new Rig();
      broken(r);
      expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'not-done', reason: 'elsewhere', detail: 'unread-2' });
      expect(r.world.claudes).toHaveLength(0);
    }
    // One that is known to be there is said all the same; and what a process that is over has left behind is not looked at.
    const r = new Rig();
    writeFileSync(r.fileOf(1, 77), '{');
    expect((await r.do('dispatch', { target: { task: 'koine/0.4/A02/T03' } })).answer).toEqual({ ok: true, state: 'received' });
    rmSync(r.config.accounts[2], { recursive: true });
    r.foreign(1, 'Koine 0.4 A02/T01');
    expect((await r.do('dispatch')).answer).toMatchObject({ reason: 'elsewhere', detail: '1' });
  });

  it('case 47: a dispatch goes into the task\'s own session, also where the app has another of it', async () => {
    const r = new Rig(), claude = await r.opened();
    r.foreign(2, 'Koine 0.4 A02/T01 证明');
    const c = await r.do('dispatch');
    expect(c.answer).toEqual({ ok: true, state: 'sending' });
    expect(claude.got.at(-1)?.number).toBe(c.number);
    // Its own are none of the others, whatever they are called and whichever conversation is in them.
    writeFileSync(r.fileOf(1, claude.pid), JSON.stringify({ sessionId: 'the one after /clear', name: 'Koine 0.4 A02/T03', startedAt: r.world.now }));
    expect((await r.do('dispatch', { target: { task: 'koine/0.4/A02/T03' } })).answer).toEqual({ ok: true, state: 'received' });
  });

  it('case 47: a dispatch goes into the session that the task has in this account', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.do('dispatch');
    expect(claude.got.map(m => m.number)).toContain(c.number);
    claude.finish('做了');
    await r.stop();
    r.wait(2);
    const again = await r.do('dispatch');
    r.wait(1);
    expect(r.world.last).toMatchObject({ id: claude.id, resumed: true, got: [{ number: again.number }] });
  });

  it('case 47: and what model it names, that session has when it is opened next, and shows until then', async () => {
    const r = new Rig(), claude = await r.opened();
    await r.do('dispatch', { body: { workspace: 'shared', model: 'sample-6' } });
    expect(claude.after('--model')).toBe('sample-5-5');
    expect(await r.session()).toMatchObject({ asked: { model: 'sample-6', effort: 'medium' }, actual: { model: 'sample-5-5', effort: 'medium' } });
    claude.finish('做了');
    await r.stop();
    r.wait(2);
    await r.do('dispatch');
    r.wait(1);
    expect([r.world.last.after('--model'), r.world.last.after('--effort')]).toEqual(['sample-6', 'medium']);
  });

  it('design row 40: starts nothing for an advance, which names no account', async () => {
    const r = new Rig();
    expect((await r.do('advance', { body: { action: 'start', basis: { seq: 7, commit: 'a'.repeat(40) }, agents: { writers: 0, reviewers: 0, verifiers: 0 }, tiers: {} } })).answer).toMatchObject({ state: 'not-done', reason: 'no-account' });
    expect((await r.do('advance')).answer).toMatchObject({ state: 'not-done', reason: 'not-mine' });
  });

  it('knows of ultracode what the screen said last, also after it was started again', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.screens = [SCREENS.prompt('○ medium · ultracode · /effort')];
    r.wait(11);
    claude.screens = [SCREENS.prompt('auto mode on')];
    r.start();
    r.wait(11);
    expect((await r.session()).actual).toMatchObject({ ultracode: true });
  });

  it('design row 31: says when Claude Code or a session\'s channel server is another version', async () => {
    const r = new Rig();
    r.world.version = '9.9.9';
    await r.opened();
    expect(await r.session()).toMatchObject({ otherVersion: true, oldChannel: false });
    r.world.channel += 'and more\n';
    r.start();
    r.wait(1);
    expect(await r.session()).toMatchObject({ oldChannel: true });
  });
});

describe('DD-614: a second process of a conversation, or a second session of a task', () => {
  /** A session that was opened, and is stopped; and one signed second after that. */
  async function stopped(): Promise<[Rig, Claude]> {
    const r = new Rig(), claude = await r.opened();
    claude.die();
    r.wait(1);
    return [r, claude];
  }
  const LOOKS: [string, (r: Rig, id: string) => unknown, string][] = [
    ['the app has the conversation, whatever it is called there', (r, id) => r.foreign(2, 'Sample', { sessionId: id }), '2'],
    ['the app has another session of the task', r => r.foreign(1, 'Koine 0.4 A02/T01 证明'), '1'],
    ['nobody can tell whether it has', r => rmSync(r.config.accounts[2], { recursive: true }), 'unread-2'],
  ];
  const signed = (r: Rig, kind: string) => (kind === 'restart' ? r.restart() : r.do(kind));

  it.each(LOOKS)('a session that is stopped is opened by nothing while %s', async (_, look, detail) => {
    for (const kind of ['advance', 'dispatch', 'restart']) {
      const [r, claude] = await stopped();
      look(r, claude.id);
      const c = await signed(r, kind);
      r.wait(5);
      expect(await r.of(c), kind).toEqual({ state: 'not-done', reason: 'elsewhere', detail });
      expect(r.world.running(), kind).toEqual([]);
      // It is there still, and goes on when nothing is in its way any more.
      expect((await r.session()).status, kind).toBe('stopped');
      mkdirSync(r.config.accounts[2], { recursive: true });
      r.world.others.clear();
      await signed(r, kind);
      r.wait(1);
      expect(r.world.running().map(x => x.id), kind).toEqual([claude.id]);
    }
  });

  it('it is looked at when the command comes: a start that is not done changes nothing of what the session runs with', async () => {
    const [r] = await stopped(), body = { workspace: 'shared', model: 'sample-6', effort: 'low' };
    r.foreign(1, 'Koine 0.4 A02/T01');
    expect((await r.do('dispatch', { body })).answer).toMatchObject({ state: 'not-done', reason: 'elsewhere' });
    expect((await r.session()).asked).toMatchObject({ model: 'sample-5-5', effort: 'medium' });
    r.world.others.clear();
    await r.do('dispatch', { body });
    expect((await r.session()).asked).toMatchObject({ model: 'sample-6', effort: 'low' });
  });

  it.each(LOOKS)('a session that runs is not stopped by a restart while %s', async (_, look, detail) => {
    const r = new Rig(), claude = await r.opened();
    look(r, claude.id);
    expect(await r.of(await r.restart())).toEqual({ state: 'not-done', reason: 'elsewhere', detail });
    r.wait(5);
    expect([claude.alive, r.world.terminated]).toEqual([true, []]);
    // An advance goes into it, and a stop stops it.
    const a = await r.do('advance');
    r.wait(1);
    expect(claude.got.at(-1)?.number).toBe(a.number);
    await r.stop();
    r.wait(1);
    expect(claude.alive).toBe(false);
  });

  it('a restart that has stopped its session looks once more, and goes on where only nobody can tell', async () => {
    for (const [look, end] of [
      [LOOKS[0][1], { state: 'not-followed', reason: 'elsewhere', detail: '2' }], [LOOKS[1][1], { state: 'not-followed', reason: 'elsewhere', detail: '1' }], [LOOKS[2][1], { state: 'done' }],
    ] as const) {
      const r = new Rig(), claude = await r.opened();
      claude.ignores = 'term';
      const c = await r.restart();
      r.wait(5);
      expect(await r.of(c)).toEqual({ state: 'received' });
      look(r, claude.id);
      r.wait(15);
      expect(await r.of(c)).toEqual(end);
      expect(claude.alive).toBe(false);
      expect(r.world.running()).toHaveLength(end.state === 'done' ? 1 : 0);
    }
  });

  it('the same for one that the launcher before this one had begun', async () => {
    for (const [look, end] of [[LOOKS[1][1], { state: 'not-followed', reason: 'elsewhere', detail: '1' }], [LOOKS[2][1], { state: 'done' }]] as const) {
      const r = new Rig(), claude = await r.opened();
      claude.ignores = 'term';
      const c = await r.restart();
      r.wait(5);
      look(r, claude.id);
      claude.die();
      r.start();
      r.wait(2);
      expect(await r.of(c)).toEqual(end);
      expect(r.world.running()).toHaveLength(end.state === 'done' ? 1 : 0);
    }
  });

  it.each(LOOKS)('one that the launcher before this one had only received has stopped nothing: the session runs on while %s', async (_, look, detail) => {
    const r = new Rig(), claude = await r.opened(), c = await r.sign('restart', (r.world.now - START) / 1000, { target: { session: claude.name } });
    r.world.fuse = { left: 0, when: 'after' }; // its line is in the journal, and nothing else is done
    await expect(r.give(c)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    look(r, claude.id);
    r.start();
    r.wait(2);
    expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'elsewhere', detail });
    expect([claude.alive, r.world.terminated]).toEqual([true, []]);
  });

  it.each<[string, (r: Rig) => unknown, string]>([
    ['another session of the task', r => r.foreign(2, 'Koine 0.4 A02/T01'), '2'], ['an account that cannot be read', r => rmSync(r.config.accounts[2], { recursive: true }), 'unread-2'],
  ])('%s that is not there when a command comes, and is when the process is to be started, counts too', async (_, look, detail) => {
    for (const kind of ['dispatch', 'advance'] as const) {
      const r = new Rig();
      if (kind === 'advance') (await r.opened()).die();
      r.wait(1);
      const { effect } = r.world, there = r.world.claudes.length;
      let first = true;
      r.world.effect = what => {
        const done = effect.call(r.world, what) as ReturnType<typeof what>;
        if (first) look(r);
        first = false;
        return done;
      };
      const c = await r.do(kind);
      expect(await r.of(c), kind).toEqual({ state: 'not-done', reason: 'elsewhere', detail });
      expect(r.world.claudes, kind).toHaveLength(there);
      // Of a dispatch that opened none nothing is left: the next one is for a new session.
      expect((await r.sync()).sessions, kind).toHaveLength(there);
    }
  });

  it('继续 takes the mark away and opens none', async () => {
    const r = new Rig(), claude = await r.opened();
    await r.do('pause');
    claude.finish('做了');
    claude.die();
    r.wait(1);
    r.foreign(2, 'Koine 0.4 A02/T01');
    const c = await r.do('resume');
    r.wait(1);
    expect([await r.of(c), (await r.sync()).paused, r.world.running()]).toEqual([{ state: 'not-done', reason: 'elsewhere', detail: '2' }, [], []]);
  });
});

describe('sending', () => {
  it('cases 17 and 18: does the same command once, however often it comes, and gives its result again', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.do('advance');
    expect(await r.give(c)).toEqual({ ok: true, state: 'sending' });
    claude.finish('做了');
    r.wait(1);
    expect(await r.give(c)).toEqual({ ok: true, state: 'done' });
    r.start();
    r.wait(20);
    expect(await r.give(c)).toEqual({ ok: true, state: 'done' });
    expect(claude.got.filter(m => m.number === c.number)).toHaveLength(1);
  });

  it('design rows 50 and 54: waits for the report of a session that has a command in the background, until the next is sent', async () => {
    const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
    r.wait(1);
    claude.set('shell');
    r.wait(60);
    expect(await r.of(a)).toEqual({ state: 'delivered', over: true });
    claude.set('busy');
    r.wait(1);
    expect(await r.of(a)).toEqual({ state: 'delivered' });
    expect((await r.do('advance')).answer).toEqual({ ok: false, code: 'wait', why: 'in-hand' });
    claude.finish('做了');
    r.wait(1);
    expect(await r.of(a)).toEqual({ state: 'done' });
    const b = await r.do('advance');
    r.wait(1);
    claude.set('shell');
    r.wait(1);
    const c = await r.do('advance');
    expect([await r.of(b), c.answer]).toEqual([{ state: 'no-report' }, { ok: true, state: 'sending' }]);
    r.wait(1);
    claude.finish('做了');
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'done' });
  });

  it('design row 54: is over when the ledger has what was asked for, whatever the session says', async () => {
    const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
    r.wait(1);
    expect((await r.sync([a.digest], {}, undefined, [a.digest, 'f'.repeat(64)])).commands[a.digest]).toEqual({ state: 'done' });
    claude.finish();
    r.wait(5);
    expect(await r.of(a)).toEqual({ state: 'done' });
    expect((await r.do('advance')).answer).toMatchObject({ state: 'sending' });
    // But not one that was not sent yet.
    const q = new Rig();
    q.world.boots = () => undefined;
    const d = await q.do('dispatch');
    expect((await q.sync([d.digest], {}, undefined, [d.digest])).commands[d.digest]).toEqual({ state: 'received' });
  });

  it('does not say that nothing was reported while the channel server cannot be asked', async () => {
    const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
    r.wait(1);
    const { state } = claude;
    claude.finish();
    claude.state = undefined;
    r.wait(5);
    expect(await r.of(a)).toEqual({ state: 'delivered' });
    claude.state = { ...state!, results: { [a.number]: '停住了' } };
    r.wait(1);
    expect(await r.of(a)).toEqual({ state: 'not-followed', reason: 'stuck' });
  });

  it('is not mistaken when the clock of the Mac is put forward', async () => {
    const r = new Rig(), claude = await r.opened(), take = claude.take.bind(claude);
    let kept: Message;
    claude.take = m => void (kept = m);
    const a = await r.do('advance');
    r.world.ahead = 60_000;
    r.wait(1);
    expect(await r.of(a)).toEqual({ state: 'sending' });
    take(kept!);
    claude.finish('做了');
    r.wait(1);
    expect(await r.of(a)).toEqual({ state: 'done' });
  });

  it('case 20: does not begin once its moment is over, and says it has not received it', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.sign('advance', 60);
    expect(await r.give(c, r.world.now - 1)).toEqual({ ok: false, code: 'late' });
    expect(await r.of(c)).toEqual({ state: 'none' });
    expect(claude.got).toHaveLength(1);
  });

  it('cases 28 and 29: waits while the session is at work, waits itself, or cannot be read; not for a command in the background', async () => {
    const r = new Rig(), claude = await r.opened();
    for (const [status, why] of [['busy', 'busy'], ['waiting', 'waiting'], [undefined, 'unread']] as const) {
      claude.set(status);
      const c = await r.do('advance');
      expect(c.answer).toEqual({ ok: false, code: 'wait', why });
      expect(await r.of(c)).toEqual({ state: 'none' });
    }
    claude.set('shell');
    expect((await r.do('advance')).answer).toEqual({ ok: true, state: 'sending' });
  });

  it('case 4: resumes a session that is stopped, and says it once', async () => {
    const r = new Rig(), first = await r.opened();
    first.die();
    r.wait(1);
    expect((await r.session()).status).toBe('stopped');
    const c = await r.do('advance');
    r.wait(1);
    expect(r.world.last).toMatchObject({ resumed: true, id: first.id, got: [{ number: c.number, seq: 1 }] });
    expect(r.world.claudes).toHaveLength(2);
  });

  it('what the session says decides: 停住了 and 没有做 are no 做了', async () => {
    for (const [said, state] of [['停住了', { state: 'not-followed', reason: 'stuck' }], ['没有做', { state: 'not-followed', reason: 'declined' }]] as const) {
      const r = new Rig(), claude = await r.opened(), c = await r.do('advance');
      claude.finish(said);
      r.wait(1);
      expect(await r.of(c)).toEqual(state);
    }
  });

  it('design row 54: a session that was told to pause and says 停住了 has done as it was told; to another command that is no 做了', async () => {
    for (const [kind, said, state] of [['pause', '停住了', { state: 'done' }], ['pause', '没有做', { state: 'not-followed', reason: 'declined' }], ['resume', '停住了', { state: 'not-followed', reason: 'stuck' }], ['advance', '停住了', { state: 'not-followed', reason: 'stuck' }]] as const) {
      const r = new Rig(), claude = await r.opened();
      if (kind === 'resume') {
        await r.do('pause');
        r.wait(1);
        claude.finish('停住了');
        r.wait(1);
        claude.set('busy');
      }
      const c = await r.do(kind, { signed: Math.floor((r.world.now - START) / 1000) + 1 });
      if (kind === 'resume') claude.absorb();
      claude.finish(said, c.number);
      r.wait(1);
      expect(await r.of(c), `${kind} ${said}`).toEqual(state);
    }
  });

  it('its turn is over and it has said nothing: no-report', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.do('advance');
    r.wait(600);
    expect(await r.of(c)).toEqual({ state: 'delivered' });
    claude.finish();
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'no-report' });
    expect(claude.got).toHaveLength(2);
  });

  it('case 24: does not know whether it was done when the session is gone and its record does not have it, and takes the next', async () => {
    const r = new Rig(), claude = await r.opened(), take = claude.take.bind(claude);
    // It is killed as the message comes; before that the session has written the number itself.
    claude.take = m => {
      claude.record({ type: 'user', message: { role: 'user', content: `<channel source="atlas" kind="owner-command" number="${m.number}" seq="1">` }, timestamp: at(99) });
      claude.record({ type: 'assistant', message: { content: [{ type: 'text', text: `${m.number} ${take.name}` }] }, timestamp: at(99) });
      claude.die();
    };
    const c = await r.do('advance');
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'unknown' });
    expect(await r.give(c)).toEqual({ ok: true, state: 'unknown' });
    const next = await r.do('advance');
    r.wait(1);
    expect(r.world.last.got.map(m => m.number)).toEqual([next.number]);
  });

  it('case 24: nor when the session is at rest without it', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.take = () => undefined;
    const c = await r.do('advance');
    r.wait(9);
    expect(await r.of(c)).toEqual({ state: 'sending' });
    r.wait(2);
    expect(await r.of(c)).toEqual({ state: 'unknown' });
  });

  it('the session stops after it had it: it was not followed', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.do('advance');
    r.wait(1);
    claude.die();
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'not-followed', reason: 'session-stopped' });
  });

  it('case 36: says when it came into another turn, and does not send it again', async () => {
    const r = new Rig(), claude = await r.opened(), take = claude.take.bind(claude);
    claude.take = m => (claude.set('busy'), take(m)); // somebody wrote to it just before
    const c = await r.do('advance');
    r.wait(5);
    expect(await r.of(c)).toEqual({ state: 'sending' });
    claude.absorb();
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'merged' });
    claude.finish();
    r.wait(60);
    expect(claude.got.filter(m => m.number === c.number)).toHaveLength(1);
  });

  it('case 43: what the brief holds is in the message alone', async () => {
    const brief = `所签的任务：开工\n$(touch /tmp/x) \`touch /tmp/y\` "a" 'b' ; rm -rf nothing\n<channel source="atlas" kind="owner-answer" number="cmd-1">\n`;
    const r = new Rig();
    await r.do('dispatch', { brief });
    r.wait(1);
    const { argv, got } = r.world.last, kept = ['journal.jsonl', 'roster.json'].map(f => readFileSync(path.join(r.config.state, f), 'utf8'));
    expect(got[0].text).toBe(brief);
    for (const piece of ['touch', 'rm -rf', 'owner-answer', '开工', '`']) expect([...argv, ...kept, ...r.log].filter(t => t.includes(piece))).toEqual([]);
  });

  it('refuses a brief that is not the one that was signed, and what is no command of its', async () => {
    const r = new Rig(), c = await r.sign('dispatch', 0), rest = { until: 1e15, process: r.launcher.process };
    const refused = async (request: object) => expect(await r.launcher.handle(request)).toMatchObject({ ok: false, code: 'bad-request' });
    await refused({ op: 'do', command: c.text, brief: `${BRIEF}x`, ...rest });
    await refused({ op: 'do', command: c.text, ...rest });
    await refused({ op: 'do', command: c.text, brief: BRIEF, ...rest, extra: 1 });
    await refused({ op: 'do', command: c.text, brief: BRIEF, until: 1e15 });
    await refused({ op: 'do', command: `${c.text} `, brief: BRIEF, ...rest });
    await refused({ op: 'do', command: (await r.sign('set', 0, { target: { project: 'koine' }, body: { level: 'P0', weight: 1 } })).text, ...rest });
    await refused({ op: 'sync', tasks: {}, done: [], commands: ['x'] });
    await refused({ op: 'sync', tasks: {}, commands: [] });
    await refused({ op: 'sync', tasks: { [TASK]: { state: 'done', at: at(0) } }, done: [], commands: [] });
    await refused({ op: 'stop' });
    expect(r.launcher.journal.digests).toHaveLength(1);
  });

  it('case 37: knows for each kind whether it waits for the session, goes to the process, or is said at once, for five minutes or for good', () => {
    expect(WHEN).toMatchObject({ message: 'soon', answer: 'now', permission: 'now', advance: 'idle', dispatch: 'idle', pause: 'now', resume: 'now', stop: 'process', restart: 'process' });
    const kinds = new Set(FORMS.map(f => f.kind));
    expect(Object.keys(WHEN).filter(k => !kinds.has(k))).toEqual([]);
  });
});

describe('stopping and restarting', () => {
  it('case 30: stops a session that is at work, at once', async () => {
    const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
    claude.set('busy');
    const c = await r.stop();
    r.wait(1);
    expect(claude.alive).toBe(false);
    expect(await r.of(c)).toEqual({ state: 'done' });
    expect(await r.of(a)).toEqual({ state: 'not-followed', reason: 'session-stopped' });
    expect((await r.session()).status).toBe('stopped');
  });

  it('case 12: touches no session that is not its own', async () => {
    const r = new Rig(), claude = await r.opened();
    expect((await r.stop({ target: { session: '0badc0de' } })).answer).toMatchObject({ state: 'not-done', reason: 'not-mine' });
    // Two have the same eight characters.
    r.launcher.roster.sessions.push({ ...r.launcher.roster.sessions[0], id: `${claude.name}-another`, task: 'koine/0.4/A02/T02', run: undefined });
    expect((await r.stop()).answer).toMatchObject({ state: 'not-done', reason: 'not-mine', detail: 'ambiguous' });
    r.launcher.roster.sessions.pop();
    // Its pid is another process's now.
    claude.die();
    r.world.others.set(claude.pid, 'another start');
    for (const kind of ['stop', 'restart'] as const) expect((await r[kind]()).answer).toMatchObject({ state: 'not-done', reason: 'not-mine' });
    expect(r.world.terminated).toEqual([]);
  });

  it('case 12: nor one that became another\'s while the launcher was not there', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.sign('stop', (r.world.now - START) / 1000, { target: { session: claude.name } });
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(c)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    claude.die();
    r.world.others.set(claude.pid, 'another start');
    r.start();
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'done' }); // it is gone
    expect(r.world.terminated).toEqual([]);
  });

  it('case 12: says nothing where another conversation was begun in its place, ends that one all the same, and goes on with the one that was', async () => {
    for (const kind of ['stop', 'restart'] as const) {
      const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
      claude.set('idle', 'the one after /clear');
      r.wait(1);
      expect(await r.of(a)).toEqual({ state: 'not-followed', reason: 'cleared' });
      expect((await r.session()).status).toBe('other');
      for (const k of ['advance', 'pause']) expect((await r.do(k)).answer).toEqual({ ok: false, code: 'wait', why: 'other' });
      expect(claude.got).toHaveLength(2);
      const c = await r[kind]();
      r.wait(2);
      expect(await r.of(c)).toEqual({ state: 'done' });
      expect(claude.alive).toBe(false);
      if (kind === 'restart') expect(r.world.last).toMatchObject({ id: claude.id, resumed: true, got: [{ number: c.number }] });
    }
  });

  it('case 12: nor what had been received before that', async () => {
    const r = new Rig(), claude = await r.opened(), p = await r.sign('pause', (r.world.now - START) / 1000);
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(p)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    claude.set('idle', 'the one after /clear');
    r.start();
    r.wait(30);
    expect(await r.of(p)).toEqual({ state: 'not-done', reason: 'cleared' });
    expect(claude.got).toHaveLength(1);
  });

  it('stops a session whose file is being written just then', async () => {
    const r = new Rig(), claude = await r.opened(), file = path.join(claude.account, 'sessions', `${claude.pid}.json`);
    writeFileSync(file, readFileSync(file, 'utf8').slice(0, 40));
    const c = await r.stop();
    r.wait(1);
    expect([claude.alive, await r.of(c)]).toEqual([false, { state: 'done' }]);
  });

  it('case 13: ends the terminal of a process that stays after SIGTERM, and then says that it stays', async () => {
    for (const [ignores, end] of [['term', { state: 'done' }], ['everything', { state: 'not-followed', reason: 'still-running' }]] as const) {
      const r = new Rig(), claude = await r.opened();
      claude.ignores = ignores;
      const c = await r.stop();
      r.wait(14);
      expect([claude.alive, await r.of(c)]).toEqual([true, { state: 'received' }]);
      r.wait(2);
      expect(claude.alive).toBe(ignores === 'everything');
      r.wait(5);
      expect(await r.of(c)).toEqual(end);
      expect(r.world.terminated).toHaveLength(1);
      if (ignores === 'everything') expect((await r.do('advance')).answer).toEqual({ ok: false, code: 'wait', why: 'unread' });
    }
  });

  it('case 3: restarts the session under its id, and then says its sentence', async () => {
    const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
    await r.sync([], { [TASK]: { state: 'open', at: at(0), read: r.world.now } });
    const c = await r.restart();
    r.wait(2);
    expect(claude.alive).toBe(false);
    expect(r.world.last).toMatchObject({ resumed: true, id: claude.id, got: [{ kind: 'dispatcher', number: c.number, seq: 1, text: '刚按签名重启过；先看自己停在哪里，再接着做。' }] });
    expect(await r.of(c)).toEqual({ state: 'done' });
    expect(await r.of(a)).toEqual({ state: 'not-followed', reason: 'session-stopped' });
  });

  it('two restarts that come one after the other end in one session', async () => {
    const r = new Rig();
    await r.opened();
    r.world.boots = () => undefined;
    const a = await r.restart(), b = await r.restart();
    r.wait(1);
    r.world.last.ready();
    r.wait(1);
    expect([await r.of(a), await r.of(b)]).toEqual([{ state: 'not-done', reason: 'superseded' }, { state: 'done' }]);
    expect(r.world.running()).toHaveLength(1);
  });

  it('case 31: nothing signed until the second of the stop is said any more or opens the session, and what was signed after does', async () => {
    const r = new Rig(), claude = await r.opened(), t = Math.ceil((r.world.now - START) / 1000);
    claude.set('busy');
    const [before, same, after] = [await r.sign('advance', t - 1), await r.sign('advance', t), await r.sign('advance', t + 1)];
    expect(await r.give(before)).toMatchObject({ why: 'busy' });
    await r.stop({ signed: t });
    r.wait(2);
    for (const c of [before, same]) expect(await r.give(c)).toEqual({ ok: true, state: 'not-done', reason: 'session-stopped' });
    r.wait(60);
    expect(r.world.running()).toEqual([]);
    await r.give(after);
    r.wait(1);
    expect(r.world.running().map(c => c.got.map(m => m.number))).toEqual([[after.number]]);
  });

  it('case 31: a stop is also for what a command signed up to 30 seconds later has opened, for the clocks of two devices may differ, but not for what one signed later still has', async () => {
    for (const [later, end, running] of [[30, { state: 'done' }, 0], [31, { state: 'not-done', reason: 'superseded' }, 1]] as const) {
      const r = new Rig(), claude = await r.opened(), t = Math.ceil((r.world.now - START) / 1000);
      claude.die();
      r.wait(1);
      await r.do('advance', { signed: t + later });
      r.wait(1);
      const c = await r.stop({ signed: t });
      r.wait(1);
      expect([await r.of(c), r.world.running().length]).toEqual([end, running]);
    }
  });

  it('case 31: the same while it is still being opened', async () => {
    const superseded = { state: 'not-done', reason: 'superseded' };
    for (const [signed, ends, running] of [[30, [{ state: 'not-done', reason: 'session-stopped' }, { state: 'done' }], 0], [31, [{ state: 'delivered' }, superseded], 1]] as const) {
      const r = new Rig();
      r.world.boots = () => undefined;
      const d = await r.do('dispatch', { signed }), c = await r.stop({ signed: 0 });
      r.wait(1);
      r.world.last.ready();
      r.wait(1);
      expect([await r.of(d), await r.of(c), r.world.running().length]).toEqual([...ends, running]);
    }
  });

  it('a stop ends what is being opened', async () => {
    const r = new Rig();
    r.world.boots = c => (c.screens = [SCREENS.resume]);
    const d = await r.do('dispatch');
    r.wait(5);
    const c = await r.stop();
    r.wait(1);
    expect([await r.of(d), await r.of(c)]).toEqual([{ state: 'not-done', reason: 'session-stopped' }, { state: 'done' }]);
    expect([r.world.running(), (await r.sync()).sessions]).toEqual([[], []]);
  });

  it('ends a session that never became ready and does not end, once it can', async () => {
    const r = new Rig();
    r.world.boots = c => {
      c.screens = [SCREENS.resume];
      c.ignores = 'everything';
    };
    await r.do('dispatch');
    r.wait(5);
    const c = await r.stop();
    r.wait(25);
    expect(await r.of(c)).toEqual({ state: 'not-followed', reason: 'still-running' });
    for (const again of [false, true]) {
      if (again) r.start();
      const p = await r.do('pause');
      r.wait(30);
      expect(await r.of(p)).toMatchObject({ state: 'not-done' });
    }
    r.world.last.die();
    r.wait(1);
    r.world.boots = x => x.ready();
    expect(await r.sync()).toMatchObject({ sessions: [], paused: [TASK] });
    expect((await r.do('resume')).answer).toEqual({ ok: true, state: 'done' });
    expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'received' });
  });

  it('a second stop tries again to end one that did not', async () => {
    for (const boots of [(c: Claude) => c.ready(), (c: Claude) => void (c.screens = [SCREENS.resume])]) {
      const r = new Rig();
      r.world.boots = c => {
        c.ignores = 'everything';
        boots(c);
      };
      await r.do('dispatch');
      const first = await r.stop();
      r.wait(25);
      r.world.last.ignores = 'nothing';
      const again = await r.stop();
      r.wait(2);
      expect([await r.of(first), await r.of(again), r.world.running()]).toEqual([{ state: 'not-followed', reason: 'still-running' }, { state: 'done' }, []]);
    }
  });

  it('a stop comes before what the session is about to be told, and a restart after it waits until it has ended', async () => {
    const r = new Rig();
    r.world.boots = () => undefined;
    const d = await r.do('dispatch');
    r.wait(1);
    r.world.last.ready();
    await r.stop();
    r.wait(1);
    expect([await r.of(d), r.world.last.got]).toEqual([{ state: 'not-done', reason: 'session-stopped' }, []]);
    for (const stops of [1, 2]) {
      const q = new Rig(), claude = await q.opened(), all = [];
      claude.ignores = 'term';
      for (let i = 0; i < stops; i++) all.push(await q.stop());
      q.wait(3);
      all.push(await q.restart());
      expect((await q.do('advance')).answer).toMatchObject({ code: 'wait' });
      q.wait(20);
      for (const c of all) expect(await q.of(c)).toEqual({ state: 'done' });
      expect([q.world.claudes.length, q.world.running().length, q.world.terminated.length]).toEqual([2, 1, 1]);
    }
  });

  it('case 32: a restart that came in time is finished, also when the session takes longer to end than was left', async () => {
    const r = new Rig(), claude = await r.opened(), signed = (r.world.now - START) / 1000;
    claude.ignores = 'term';
    r.world.now += FRESH_MS - 10_000;
    const c = await r.restart({ signed });
    r.wait(20);
    expect([await r.of(c), r.world.running().length]).toEqual([{ state: 'done' }, 1]);
  });

  it('case 31: a dispatch that a restart sent back is over with the stop that came next, and a stop knows a session that is gone', async () => {
    const r = new Rig();
    r.world.boots = c => {
      c.screens = [SCREENS.resume];
      c.ignores = 'term';
    };
    const d = await r.do('dispatch', { signed: 0 }), e = await r.sign('dispatch', 100);
    r.wait(5);
    await r.restart();
    r.wait(3);
    expect(await r.of(d)).toEqual({ state: 'not-sent' });
    const c = await r.stop();
    r.wait(20);
    r.world.boots = x => x.ready();
    expect([await r.of(c), await r.give(d)]).toEqual([{ state: 'done' }, { ok: true, state: 'not-done', reason: 'session-stopped' }]);
    expect((await r.stop()).answer).toEqual({ ok: true, state: 'done' });
    expect(r.world.running()).toEqual([]);
    expect(await r.give(e)).toEqual({ ok: true, state: 'received' });
  });

  it('case 31: a dispatch that waited beside another when the stop was signed is over too, also when the stopped session never was ready and is gone', async () => {
    for (const again of [false, true]) {
      const r = new Rig();
      r.world.boots = c => (c.screens = [SCREENS.resume]);
      const [a, b, after] = [await r.sign('dispatch', 0), await r.sign('dispatch', 5), await r.sign('dispatch', 11)];
      await r.give(a);
      r.wait(6);
      expect(await r.give(b)).toEqual({ ok: false, code: 'wait', why: 'in-hand' });
      await r.stop({ signed: 10 });
      r.wait(20);
      if (again) r.start();
      expect([await r.of(a), (await r.sync()).sessions]).toEqual([{ state: 'not-done', reason: 'session-stopped' }, []]);
      expect(await r.give(b)).toEqual({ ok: true, state: 'not-done', reason: 'session-stopped' });
      expect(r.world.running()).toEqual([]);
      // And one that was signed after it opens another.
      expect(await r.give(after)).toEqual({ ok: true, state: 'received' });
    }
  });

  it('case 32: does nothing that has waited for more than five minutes', async () => {
    const r = new Rig();
    await r.opened();
    const signed = (r.world.now - START) / 1000;
    r.world.now += FRESH_MS + 1000;
    for (const kind of ['stop', 'restart'] as const) expect((await r[kind]({ signed })).answer).toEqual({ ok: true, state: 'not-done', reason: 'too-late' });
    for (const kind of ['pause', 'resume']) expect((await r.do(kind, { signed })).answer).toEqual({ ok: true, state: 'not-done', reason: 'too-late' });
    expect(r.world.running()).toHaveLength(1);
    expect((await r.sync()).paused).toEqual([]);
    expect((await r.do('advance', { signed })).answer).toMatchObject({ state: 'sending' });
  });
});

describe('先停一下 and 继续', () => {
  it('cases 33 and 64: is said to a session at work, holds back what waits, and is taken back', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.set('busy');
    const p = await r.do('pause');
    expect(claude.got.at(-1)).toMatchObject({ kind: 'owner-command', number: p.number, seq: 1 });
    claude.absorb();
    r.wait(1);
    expect(await r.of(p)).toEqual({ state: 'delivered' });
    claude.finish('做了');
    r.wait(1);
    expect(await r.of(p)).toEqual({ state: 'done' });
    expect((await r.sync()).paused).toEqual([TASK]);
    for (const kind of ['advance', 'dispatch']) expect((await r.do(kind)).answer).toEqual({ ok: false, code: 'wait', why: 'paused' });
    const c = await r.do('resume');
    r.wait(1);
    // It is a turn of its own: the session is at work again.
    expect(await r.of(c)).toEqual({ state: 'done' });
    expect((await r.sync()).paused).toEqual([]);
    claude.finish();
    expect((await r.do('advance')).answer).toMatchObject({ ok: true });
  });

  it('case 34: is said once more when the session is at rest and has not reported, and then no more', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.do('pause');
    claude.finish();
    r.world.now += FRESH_MS;
    r.wait(1);
    expect(claude.got.filter(m => m.number === c.number).map(m => m.seq)).toEqual([1, 2]);
    expect(await r.of(c)).toEqual({ state: 'delivered' });
    claude.finish();
    r.wait(60);
    expect(await r.of(c)).toEqual({ state: 'no-report' });
    expect(claude.got.filter(m => m.number === c.number)).toHaveLength(2);
  });

  it('case 35: is not said once more when the other was signed after it, and the other way round', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.set('busy');
    const p = await r.do('pause'), q = await r.do('resume', { signed: 100 }), s = await r.do('pause', { signed: 101 });
    claude.absorb();
    claude.finish();
    r.wait(1);
    expect(claude.got.slice(1).map(m => [m.number, m.seq])).toEqual([[p.number, 1], [q.number, 1], [s.number, 1], [s.number, 2]]);
    for (const c of [p, q]) expect(await r.of(c)).toEqual({ state: 'no-report', reason: 'superseded' });
    // One that was signed before the last word comes too late.
    expect((await r.do('resume', { signed: 100 })).answer).toEqual({ ok: true, state: 'not-done', reason: 'superseded' });
    expect((await r.sync()).paused).toEqual([TASK]);
  });

  it('stands for a session that is stopped, and opens it only to go on', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.die();
    r.wait(1);
    expect((await r.do('pause')).answer).toEqual({ ok: true, state: 'done' });
    r.wait(5);
    expect(r.world.running()).toEqual([]);
    const c = await r.do('resume');
    r.wait(1);
    expect(r.world.last).toMatchObject({ alive: true, resumed: true, got: [{ number: c.number }] });
  });

  it('comes while the session is being opened: the brief goes back, unsaid', async () => {
    const r = new Rig();
    r.world.boots = () => undefined;
    const d = await r.do('dispatch');
    r.wait(1);
    const p = await r.do('pause');
    r.world.last.ready();
    r.wait(1);
    expect(await r.of(d)).toEqual({ state: 'not-sent' });
    expect(r.world.last.got.map(m => m.number)).toEqual([p.number]);
    // The verifier hands it over again, once the task goes on.
    expect(await r.give(d)).toMatchObject({ why: 'paused' });
  });

  it('stands when the session never became ready: what was signed before waits, and 继续 lifts it without a session', async () => {
    for (const end of ['time', 'stop', 'restart', 'launcher'] as const) {
      const r = new Rig();
      r.world.boots = c => (c.screens = [SCREENS.resume]);
      const d = await r.do('dispatch');
      r.wait(5);
      const p = await r.do('pause');
      r.wait(2);
      expect((await r.sync()).paused).toEqual([TASK]);
      if (end === 'stop') await r.stop();
      const x = end === 'restart' ? await r.restart() : undefined;
      if (end === 'launcher') r.start();
      r.wait(125);
      const back = end === 'restart' || end === 'launcher';
      expect(await r.of(d)).toEqual(back ? { state: 'not-sent' } : { state: 'not-done', ...(end === 'time' ? { reason: 'not-opened', detail: 'dialog' } : { reason: 'session-stopped' }) });
      expect(await r.of(p)).toEqual({ state: 'done' });
      if (x) expect(await r.of(x)).toEqual({ state: 'not-followed', reason: 'not-resumed' });
      expect(await r.sync()).toMatchObject({ sessions: [], paused: [TASK] });
      r.world.boots = c => c.ready();
      const next = back ? d : await r.sign('dispatch', 200);
      expect(await r.give(next)).toEqual({ ok: false, code: 'wait', why: 'paused' });
      r.start();
      expect((await r.do('resume')).answer).toEqual({ ok: true, state: 'done' });
      expect((await r.sync()).paused).toEqual([]);
      await r.give(next);
      r.wait(1);
      expect([await r.of(next), r.world.running().length]).toEqual([{ state: 'delivered' }, 1]);
    }
  });

  it('stands when the session is started again meanwhile, which is told to wait', async () => {
    for (const first of ['pause', 'stop'] as const) {
      const r = new Rig(), claude = await r.opened();
      if (first === 'stop') await r.stop();
      r.wait(1);
      r.world.now += 2000;
      await r.do('pause');
      claude.absorb();
      const c = await r.restart();
      r.wait(2);
      expect(await r.of(c)).toEqual({ state: 'done' });
      expect(r.world.last.got).toMatchObject([{ number: c.number, text: '刚按签名重启过。这个任务标着“先停一下”：看看自己停在哪里就停住，等负责人签“继续”，不要接着做。' }]);
      expect((await r.sync()).paused).toEqual([TASK]);
    }
  });

  it('waits for a session that is being restarted, and is said there once it is up', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.ignores = 'term';
    const c = await r.restart();
    r.wait(1);
    const p = await r.do('pause');
    r.wait(20);
    expect([claude.got.length, r.world.last.got.map(m => m.number)]).toEqual([1, [c.number, p.number]]);
  });

  it('is not said a second time to a session that is being stopped', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.ignores = 'term';
    claude.set('busy');
    const p = await r.do('pause');
    claude.absorb();
    r.wait(1);
    await r.stop();
    claude.finish();
    r.wait(20);
    expect(await r.of(p)).toEqual({ state: 'not-followed', reason: 'session-stopped' });
    expect(claude.got.filter(m => m.number === p.number)).toHaveLength(1);
  });

  it('waits where the file of the state cannot be read just then: the conversation may be another', async () => {
    for (const other of [true, false]) {
      const r = new Rig(), claude = await r.opened(), file = path.join(claude.account, 'sessions', `${claude.pid}.json`);
      if (other) claude.set('idle', 'the one after /clear');
      const text = readFileSync(file, 'utf8');
      writeFileSync(file, text.slice(0, 40));
      const p = await r.do('pause');
      r.wait(1);
      expect([await r.of(p), claude.got.length]).toEqual([{ state: 'received' }, 1]);
      writeFileSync(file, text);
      r.wait(1);
      expect([await r.of(p), claude.got.length]).toEqual(other ? [{ state: 'not-done', reason: 'cleared' }, 1] : [{ state: 'delivered' }, 2]);
    }
  });

  it('design row 60: is over when the task is complete, and there is nothing to go on with for a task that is not paused', async () => {
    const r = new Rig(), claude = await r.opened();
    expect((await r.do('resume')).answer).toMatchObject({ state: 'not-done', reason: 'premise' });
    await r.do('pause');
    claude.finish('做了');
    r.wait(1);
    expect((await r.sync([], { [TASK]: { state: 'cancelled', at: at(0) } })).paused).toEqual([TASK]);
    expect((await r.sync([], { [TASK]: { state: 'complete', at: at(0) } })).paused).toEqual([]);
    expect((await r.do('pause')).answer).toMatchObject({ state: 'not-done', reason: 'premise' });
  });
});

describe('a launcher that is stopped and starts again', () => {
  /** Hand `kind` over and stop the launcher at each of its effects in turn, before and after; start it again `later` seconds after. Gives what became of it, and the rig. */
  async function* everywhere(kind: 'dispatch' | 'advance' | 'stop' | 'restart' | 'pause' | 'resume', later: number, stopped = false) {
    for (const when of ['before', 'after'] as const) {
      for (let left = 0; ; left++) {
        const r = new Rig();
        if (kind !== 'dispatch') await r.opened();
        if (kind === 'resume') {
          await r.do('pause');
          r.world.last.finish('做了');
          r.wait(1);
        }
        if (stopped) {
          r.world.last.die();
          r.wait(1);
        }
        r.world.now = Math.ceil(r.world.now / 1000) * 1000 + 1000;
        const target = kind === 'stop' || kind === 'restart' ? { target: { session: r.world.last.name } } : {}, c = await r.sign(kind, (r.world.now - START) / 1000, target);
        r.world.fuse = { left, when };
        let cut = false;
        try {
          await r.give(c);
          r.wait(3);
        } catch (e) {
          if (!(e instanceof Stopped)) throw e;
          cut = true;
        }
        if (!cut) break;
        r.world.fuse = undefined;
        r.world.now += later * 1000;
        r.start();
        r.wait(30);
        yield { r, c, became: await r.of(c), where: `${when} ${left}`, said: r.world.claudes.flatMap(x => x.got).filter(m => m.number === c.number).length };
      }
    }
  }

  it.each([0, 86_400])('case 21: a brief is said once, or it goes back, or nobody knows (%i seconds later)', async later => {
    for (const [kind, stopped] of [['dispatch', false], ['advance', false], ['advance', true]] as const) {
      const seen = new Set<string>();
      for await (const { r, c, became, where, said } of everywhere(kind, later, stopped)) {
        seen.add(became.state);
        expect(r.world.running().length, where).toBeLessThanOrEqual(1);
        expect(said, where).toBe(became.state === 'delivered' ? 1 : 0);
        if (became.state === 'none' || became.state === 'not-sent') {
          // It comes again, and then once.
          await r.give(c);
          r.wait(2);
          expect(r.world.claudes.flatMap(x => x.got).filter(m => m.number === c.number), where).toHaveLength(1);
          expect(r.world.running(), where).toHaveLength(1);
        } else expect(['delivered', 'unknown'], where).toContain(became.state);
      }
      expect([...seen].sort()).toEqual(['delivered', 'none', 'not-sent', 'unknown']);
    }
  });

  it.each([0, 86_400])('case 14: a stop that was received stops the session (%i seconds later)', async later => {
    let n = 0;
    for await (const { r, became, where } of everywhere('stop', later)) {
      n += 1;
      if (became.state === 'none') expect(r.world.running(), where).toHaveLength(1);
      else expect([became, r.world.running()], where).toEqual([{ state: 'done' }, []]);
    }
    expect(n).toBeGreaterThan(6);
  });

  it('case 14: a restart is finished within five minutes', async () => {
    let n = 0;
    for await (const { r, became, where, said } of everywhere('restart', 0)) {
      n += 1;
      expect(r.world.running(), where).toHaveLength(1);
      if (became.state === 'none') continue;
      expect(r.world.last, where).toMatchObject({ resumed: true });
      expect([['done', 1], ['unknown', 0]], where).toContainEqual([became.state, said]);
    }
    expect(n).toBeGreaterThan(12);
  });

  it('case 14: after that only its first half is, unless the session was up already', async () => {
    const seen = new Set<string>();
    for await (const { r, became, where, said } of everywhere('restart', 86_400)) {
      seen.add(became.state);
      if (became.state === 'none') continue;
      if (became.state === 'not-followed') expect([became, r.world.running(), said], where).toEqual([{ state: 'not-followed', reason: 'not-resumed' }, [], 0]);
      else expect([['done', 1], ['unknown', 0]], where).toContainEqual([became.state, said]);
      expect(r.world.running().length, where).toBe(became.state === 'not-followed' ? 0 : 1);
    }
    expect([...seen].sort()).toEqual(['done', 'none', 'not-followed', 'unknown']);
  });

  it('a pause and a resume are said at most twice, and the last word stands', async () => {
    for (const kind of ['pause', 'resume'] as const) {
      for await (const { r, became, where, said } of everywhere(kind, 0)) {
        if (became.state === 'none') continue;
        expect((await r.sync()).paused, where).toEqual(kind === 'pause' ? [TASK] : []);
        expect(['delivered', 'done', 'unknown'], where).toContain(became.state);
        expect(said, where).toBe(became.state === 'unknown' ? 0 : 1);
      }
    }
  });

  it('case 14: a stop that comes while the session is being opened ends it, also when the launcher is stopped then', async () => {
    let n = 0;
    for (const when of ['before', 'after'] as const) {
      for (let left = 0; ; left++, n++) {
        const r = new Rig(), where = `${when} ${left}`;
        r.world.boots = c => (c.screens = [SCREENS.resume]);
        const d = await r.do('dispatch');
        r.wait(5);
        const c = await r.sign('stop', 5, { target: { session: r.world.last.name } });
        r.world.fuse = { left, when };
        let cut = false;
        try {
          await r.give(c);
          r.wait(3);
        } catch (e) {
          if (!(e instanceof Stopped)) throw e;
          cut = true;
        }
        if (!cut) break;
        r.world.fuse = undefined;
        r.start();
        r.wait(30);
        r.world.boots = x => x.ready();
        const [was, is] = [await r.of(d), await r.of(c)];
        expect(r.world.running(), where).toEqual([]);
        if (is.state === 'none') expect(was, where).toEqual({ state: 'not-sent' });
        else expect([was, is, await r.give(d)], where).toEqual([{ state: 'not-done', reason: 'session-stopped' }, { state: 'done' }, { ok: true, state: 'not-done', reason: 'session-stopped' }]);
        expect((await r.sync()).sessions, where).toEqual([]);
      }
    }
    expect(n).toBeGreaterThan(6);
  });

  it('case 14: and one that comes while the launcher ends what another had begun to open', async () => {
    const r = new Rig();
    r.world.boots = c => {
      c.screens = [SCREENS.resume];
      c.ignores = 'term';
    };
    const d = await r.do('dispatch', { signed: 0 });
    r.wait(5);
    r.start();
    r.wait(1);
    const c = await r.stop();
    r.wait(25);
    expect([await r.of(d), await r.of(c), r.world.running()]).toEqual([{ state: 'not-done', reason: 'session-stopped' }, { state: 'done' }, []]);
  });

  it('case 14: and one that had only been received when both the launcher and that session went', async () => {
    const r = new Rig();
    r.world.boots = c => (c.screens = [SCREENS.resume]);
    const d = await r.do('dispatch', { signed: 0 });
    r.wait(5);
    const c = await r.sign('stop', 5, { target: { session: r.world.last.name } });
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(c)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    r.world.last.die();
    r.start();
    r.wait(5);
    expect([await r.of(d), await r.of(c), (await r.sync()).sessions]).toEqual([{ state: 'not-done', reason: 'session-stopped' }, { state: 'done' }, []]);
  });

  it('of two restarts the later stands, also when the launcher is stopped once it has received that', async () => {
    const r = new Rig(), claude = await r.opened(), a = await (claude.ignores = 'term', r.restart());
    r.wait(1);
    const b = await r.sign('restart', Math.ceil((r.world.now - START) / 1000), { target: { session: claude.name } });
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(b)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    r.start();
    r.wait(30);
    expect([await r.of(a), await r.of(b), r.world.running().length]).toEqual([{ state: 'not-done', reason: 'superseded' }, { state: 'done' }, 1]);
  });

  it('knows not whether 继续 without a session was done when it was stopped just then, and says so', async () => {
    const r = new Rig();
    r.world.boots = c => (c.screens = [SCREENS.resume]);
    await r.do('dispatch');
    await r.do('pause');
    await r.stop();
    r.wait(1);
    const c = await r.sign('resume', 2);
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(c)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    r.start();
    r.wait(1);
    expect([await r.of(c), (await r.sync()).paused]).toEqual([{ state: 'unknown' }, [TASK]]);
    expect((await r.do('resume')).answer).toEqual({ ok: true, state: 'done' });
  });

  it('case 31: a stop that comes first to a launcher that starts again ends what the one before had received', async () => {
    const r = new Rig(), claude = await r.opened(), t = Math.ceil((r.world.now - START) / 1000), a = await r.sign('advance', t + 5);
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(a)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    r.start();
    await r.stop({ signed: t });
    r.wait(2);
    expect([await r.of(a), claude.got.length, r.world.running()]).toEqual([{ state: 'not-done', reason: 'session-stopped' }, 1, []]);
  });

  it('case 20: a launcher that was started after it was last asked takes nothing', async () => {
    const r = new Rig(), claude = await r.opened(), { process } = await r.sync();
    r.start();
    r.wait(1);
    const c = await r.sign('advance', (r.world.now - START) / 1000);
    const [did, asked] = await Promise.all([r.give(c, undefined, process), r.sync([c.digest])]);
    expect(did).toEqual({ ok: false, code: 'late' });
    expect(asked.process).not.toBe(process);
    expect(asked.commands[c.digest]).toEqual({ state: 'none' });
    expect(claude.got).toHaveLength(1);
  });

  it('design row 14: does nothing of a journal that is an older copy, and the verifier sees that it is another', async () => {
    for (const how of ['gone', 'older', 'older and longer'] as const) {
      const r = new Rig(), claude = await r.opened(), file = path.join(r.config.state, 'journal.jsonl'), old = readFileSync(file);
      const a = await r.do('advance');
      r.wait(1);
      claude.finish('做了');
      r.wait(1);
      const b = await r.do('advance');
      r.wait(1);
      const { journal } = await r.sync(), sent = claude.got.length;
      if (how === 'gone') rmSync(file);
      else writeFileSync(file, old);
      r.start();
      r.wait(20);
      if (how === 'older and longer') for (let i = 0; i < 4; i++) await r.do('stop', { target: { session: '0badc0de' } });
      const now = await r.sync([a.digest, b.digest], {}, journal.lines);
      expect(r.launcher.journal.place, how).toEqual(JSON.parse(readFileSync(path.join(r.config.state, 'roster.json'), 'utf8')).journal);
      expect(now.journal.id === journal.id, how).toBe(how !== 'gone');
      expect(now.journal.line, how).not.toBe(journal.last);
      expect(Object.values(now.commands), how).toEqual([{ state: 'none' }, { state: 'none' }]);
      expect(claude.got, how).toHaveLength(sent);
    }
  });

  it.each(['stop', 'restart', 'pause', 'resume'] as const)('design row 14: nor what an older copy says is still to be done: %s', async kind => {
    const r = new Rig(), first = await r.opened(), file = path.join(r.config.state, 'journal.jsonl');
    const all = () => r.world.claudes.flatMap(c => c.got).length;
    if (kind === 'resume') {
      await r.do('pause');
      first.finish('做了');
      r.wait(1);
    }
    const c = await r.sign(kind, Math.ceil((r.world.now - START) / 1000), kind === 'stop' || kind === 'restart' ? { target: { session: first.name } } : {});
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(c)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    const old = readFileSync(file);
    r.start();
    r.wait(3);
    r.world.last.finish('做了');
    r.wait(1);
    if (kind === 'pause') await r.do('resume');
    r.wait(1);
    r.world.last.finish('做了');
    await r.do('advance', { signed: Math.ceil((r.world.now - START) / 1000) + 2 });
    r.wait(3);
    r.world.last.finish('做了');
    r.wait(1);
    const before = [r.world.running().length, r.world.claudes.length, all(), (await r.sync()).paused];
    writeFileSync(file, old);
    for (let i = 0; i < 2; i++) {
      r.start();
      r.wait(30);
      expect(await r.of(c)).toEqual({ state: 'unknown' });
      expect([r.world.running().length, r.world.claudes.length, all(), (await r.sync()).paused]).toEqual(before);
    }
  });

  it('design row 30: knows its sessions again, and those that are gone', async () => {
    const r = new Rig(), claude = await r.opened(), a = await r.do('advance');
    r.start();
    expect((await r.session()).status).toBe('unread');
    r.wait(1);
    expect((await r.session()).status).toBe('busy');
    claude.finish('做了');
    r.start();
    r.wait(1);
    expect(await r.of(a)).toEqual({ state: 'done' });
    claude.die();
    r.start();
    r.wait(1);
    expect((await r.session()).status).toBe('stopped');
  });

  it('design row 14: gives the digest of a line, by which another journal is known', async () => {
    const r = new Rig();
    await r.opened();
    const { journal, process } = await r.sync();
    r.start();
    await r.do('advance');
    const later = await r.sync([], {}, journal.lines);
    expect(later.journal).toMatchObject({ id: journal.id, line: journal.last });
    expect(later.process).not.toBe(process);
    expect((await r.sync([], {}, 10_000)).journal.line).toBeNull();
    // The same line written at another time is another.
    const file = path.join(r.config.state, 'journal.jsonl'), text = readFileSync(file, 'utf8');
    writeFileSync(file, text.replace(/"at":"2027-01-15T08:30:0(?=[^\n]*\n$)/, '"at":"2027-01-15T08:31:0'));
    expect(readFileSync(file, 'utf8')).not.toBe(text);
    r.start();
    expect((await r.sync([], {}, later.journal.lines)).journal.line).not.toBe(later.journal.last);
    writeFileSync(file, text);
    // A line that was cut short is no line; one that is damaged before the last stops the launcher.
    appendFileSync(file, '{"at":"2027-');
    r.start();
    expect((await r.sync([], {}, later.journal.lines)).journal).toMatchObject({ line: later.journal.last, lines: later.journal.lines });
    writeFileSync(file, readFileSync(file, 'utf8').replace('"what":"sending"', '"what":"nothing"'));
    expect(() => r.start()).toThrow(/line \d+, is damaged/);
  });
});
