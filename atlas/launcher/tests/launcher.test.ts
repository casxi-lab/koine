// The launcher on a Mac without processes (world.ts). The numbers are those of progress/data/koine-0.4/a02-t01-cases.tsv.

import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FORMS } from '../../shared/command/command.ts';
import { readSessionName } from '../../shared/session-names.ts';
import { titleOf } from '../launcher.ts';
import { FRESH_MS, WHEN } from '../protocol.ts';
import { at, BRIEF, removeDirs, Rig, SCREENS, START, Stopped, TASK } from './world.ts';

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

  it('case 46: opens no second session of a task in another account, and names the one that has it', async () => {
    const r = new Rig();
    await r.opened();
    expect((await r.do('dispatch', { account: 2 })).answer).toEqual({ ok: true, state: 'not-done', reason: 'elsewhere', detail: '1' });
    expect(r.world.claudes).toHaveLength(1);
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
    claude.set('idle', 'another session');
    expect((await r.do('advance')).answer).toMatchObject({ why: 'unread' });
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
    const r = new Rig(), c = await r.sign('dispatch', 0);
    const refused = async (request: object) => expect(await r.launcher.handle(request)).toMatchObject({ ok: false, code: 'bad-request' });
    await refused({ op: 'do', command: c.text, brief: `${BRIEF}x`, until: 1e15 });
    await refused({ op: 'do', command: c.text, until: 1e15 });
    await refused({ op: 'do', command: c.text, brief: BRIEF, until: 1e15, extra: 1 });
    await refused({ op: 'do', command: `${c.text} `, brief: BRIEF, until: 1e15 });
    await refused({ op: 'do', command: (await r.sign('set', 0, { target: { project: 'koine' }, body: { level: 'P0', weight: 1 } })).text, until: 1e15 });
    await refused({ op: 'sync', tasks: {}, commands: ['x'] });
    await refused({ op: 'sync', tasks: { [TASK]: { state: 'done', at: at(0) } }, commands: [] });
    await refused({ op: 'stop' });
    expect(r.launcher.journal.digests).toHaveLength(1);
  });

  it('case 37: knows for each kind whether it waits for the session, goes to the process or is said at once', () => {
    expect(WHEN).toMatchObject({ message: 'idle', answer: 'now', permission: 'now', advance: 'idle', dispatch: 'idle', pause: 'now', resume: 'now', stop: 'process', restart: 'process' });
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
    // Its process runs another session now; and then its pid is another process's.
    claude.set('idle', 'another session');
    expect((await r.stop()).answer).toMatchObject({ state: 'not-done', reason: 'not-mine' });
    claude.die();
    r.world.others.set(claude.pid, 'another start');
    expect((await r.stop()).answer).toMatchObject({ state: 'not-done', reason: 'not-mine' });
    expect(r.world.terminated).toEqual([]);
  });

  it('case 12: nor one that became another\'s while the launcher was not there', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.sign('stop', (r.world.now - START) / 1000, { target: { session: claude.name } });
    r.world.fuse = { left: 0, when: 'after' };
    await expect(r.give(c)).rejects.toThrow(Stopped);
    r.world.fuse = undefined;
    claude.set('idle', 'another session');
    r.start();
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'not-done', reason: 'not-mine' });
    expect(r.world.terminated).toEqual([]);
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

  it('case 31: a stop that comes after what was signed later stops what ran before, not what that has opened', async () => {
    const r = new Rig(), claude = await r.opened(), t = Math.ceil((r.world.now - START) / 1000);
    claude.die();
    r.wait(1);
    await r.do('advance', { signed: t + 1 });
    r.wait(1);
    expect((await r.stop({ signed: t })).answer).toEqual({ ok: true, state: 'not-done', reason: 'superseded' });
    expect(r.world.running()).toHaveLength(1);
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
    // A line that was cut short is no line; one that is damaged before the last stops the launcher.
    const file = path.join(r.config.state, 'journal.jsonl');
    appendFileSync(file, '{"at":"2027-');
    r.start();
    expect((await r.sync([], {}, later.journal.lines)).journal).toMatchObject({ line: later.journal.last, lines: later.journal.lines });
    writeFileSync(file, readFileSync(file, 'utf8').replace('"what":"sending"', '"what":"nothing"'));
    expect(() => r.start()).toThrow(/line \d+, is damaged/);
  });
});
