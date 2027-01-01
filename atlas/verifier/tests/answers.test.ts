// Whether an answer is the owner's (../answers.ts; koine/0.4/A02/T02). The numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv.
// As another user than the owner, and where a session itself tries, it is tested on a Mac of its own: ci/verifier-mac.sh.

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify, questionDigest } from '../../shared/command/digest.ts';
import { ownerAnswer, type Signed } from '../answers.ts';
import { parseConfig } from '../config.ts';
import { Rig, removeDirs, tempDir } from './rig.ts';

const readPeer = loadPeercred(PEERCRED_PATH), me = process.getuid!();
const ends: (() => unknown)[] = [];
afterEach(() => {
  ends.splice(0).forEach(f => f());
  removeDirs();
});

const OPTIONS = ['服务端', '页面', '两样都做'], Q = { decision: 'OD-D999', options: OPTIONS }, NUMBER = 'koine-20270115T083012Z';
const answered = (r: Rig, body: object, q = Q, over: Partial<Command> = {}) => r.answer(q, { body: body as Command['body'], ...over });

/** The socket of `r`'s verifier, and the program with these arguments: its exit status, the answer it printed, and its words. */
async function asks(r: Rig, owner = me) {
  const dir = tempDir(), log: string[] = [];
  chmodSync(dir, 0o750);
  const socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0];
  const server = await listen({ path: socket, owner, readPeer, handle: async q => r.verifier.answered(q), log: l => void log.push(l) });
  ends.push(() => server.close());
  const ask = async (argv: string[], answers: string | undefined = socket, peer = readPeer): Promise<[number, Signed | undefined, string]> => {
    let said: [string, string] = ['', ''];
    const code = await ownerAnswer(argv, () => ({ answers }) as never, () => peer, (...x) => (said = x));
    return [code, said[0] ? JSON.parse(said[0]) : undefined, said[1]];
  };
  return { ask, dir, server, log };
}

describe('owner-answer', () => {
  it('case 17: 0 where all is as he signed it, whatever the order, and it prints what that is', async () => {
    const r = new Rig(), c = await answered(r, { chosen: ['服务端', '页面'] });
    expect(await r.send(c)).toMatchObject({ status: 'accepted', answer: NUMBER });
    const { ask } = await asks(r), signed = { number: NUMBER, decision: 'OD-D999', chosen: ['服务端', '页面'], question: await questionDigest({ ...Q, question: '先做哪一半？', earlier: [] }), key: 'k1' };
    expect(await ask([NUMBER, 'OD-D999', '页面', '服务端'])).toEqual([0, signed, '是负责人的回答']);
    // 1, and what it really is: one option less, one more, the same one twice, another one, another decision.
    for (const [decision, ...chosen] of [['OD-D999', '服务端'], ['OD-D999'], ['OD-D999', ...OPTIONS], ['OD-D999', '服务端', '服务端'], ['OD-D999', '服务端', '两样都做'], ['OD-D998', '服务端', '页面']]) {
      expect(await ask([NUMBER, decision, ...chosen]), [decision, ...chosen].join()).toEqual([1, signed, expect.stringMatching(decision === 'OD-D999' ? /^对不上：所选的不一样/ : /^对不上：决定不是 "OD-D998"/)]);
    }
  });

  it('case 17: 3 where he wrote something besides, or that alone', async () => {
    const both = new Rig(), own = new Rig();
    await both.send(await answered(both, { chosen: ['服务端'], note: '先别动页面' }));
    await own.send(await answered(own, { chosen: [], own: '都不做' }));
    expect(await (await asks(both)).ask([NUMBER, 'OD-D999', '服务端'])).toMatchObject([3, { chosen: ['服务端'], note: '先别动页面' }, '是负责人的回答，另有备注：照印出来的字办']);
    const { ask } = await asks(own);
    expect(await ask([NUMBER, 'OD-D999'])).toMatchObject([3, { chosen: [], own: '都不做' }, '是负责人的回答，另有自填：照印出来的字办']);
    expect(await ask([NUMBER, 'OD-D999', '服务端'])).toMatchObject([1, { own: '都不做' }, expect.any(String)]);
  });

  it('cases 16 and 17: 1 for what is none: a number that is made up, a command\'s, one that was refused, is only tried, or waits', async () => {
    const r = new Rig(), step = await r.command(), first = await answered(r, { chosen: ['服务端'] });
    await r.send(step);
    await r.send(first);
    // To a question that is answered by then.
    const second = await r.command({ kind: 'answer', at: '2027-01-15T08:30:13Z', target: { decision: 'OD-D999' }, body: { chosen: ['页面'] }, object: first.object });
    expect(await r.send(second)).toMatchObject({ status: 'refused' });
    r.ledger.down = true;
    expect(await r.send(await answered(r, { chosen: ['页面'] }, { ...Q, decision: 'OD-D998' }, { at: '2027-01-15T08:30:14Z' }))).toMatchObject({ status: 'waiting' });
    const { ask } = await asks(r);
    for (const number of ['koine-20270115T083999Z', 'x', (await identify(step)).number, (await identify(first)).number, 'koine-20270115T083013Z', 'koine-20270115T083014Z']) {
      for (const argv of [[number, 'OD-D999', '服务端'], [number, 'OD-D999', '页面']]) expect(await ask(argv), number).toEqual([1, undefined, expect.stringMatching(/^不是负责人的回答/)]);
    }
    expect((await ask([NUMBER, 'OD-D999', '服务端']))[0]).toBe(0);
    const trial = new Rig(undefined, true);
    expect(await trial.send(await answered(trial, { chosen: ['服务端'] }))).toMatchObject({ status: 'tried' });
    expect((await (await asks(trial)).ask([NUMBER, 'OD-D999', '服务端']))[0]).toBe(1);
  });

  it('case 17: 2 where nobody says: the verifier does not run, takes no command, or another is in its place, and it does not say it to another user', async () => {
    const r = new Rig();
    await r.send(await answered(r, { chosen: ['服务端'] }));
    const good = [NUMBER, 'OD-D999', '服务端'], { ask, dir, server } = await asks(r), none = (what: RegExp) => [2, undefined, expect.stringMatching(what)];
    expect(await ask(good, undefined)).toEqual([0, expect.anything(), expect.any(String)]);
    expect(await ownerAnswer(good, () => parseConfig('{"state":"/s"}'), () => readPeer, () => undefined)).toBe(2);
    expect(await ask(good, undefined, () => ({ uid: me + 1, gid: 0, pid: 0 }))).toEqual(none(/^问不到，不能当作负责人的回答：uid \d+ is at the socket/));
    chmodSync(dir, 0o770);
    expect(await ask(good)).toEqual(none(/may write it/));
    chmodSync(dir, 0o750);
    const other = await asks(r, me + 1);
    expect([await other.ask(good), other.log]).toEqual([none(/is not the owner's/), [expect.stringMatching(/refused peer-uid/)]]);
    // It is not held up by the ledger, which another question waits for.
    r.ledger.question = () => new Promise(() => undefined);
    void r.send(await answered(r, { chosen: ['页面'] }, { ...Q, decision: 'OD-D997' }, { at: '2027-01-15T08:30:14Z' }));
    await sleep(20);
    expect((await ask(good))[0]).toBe(0);
    r.now -= 3_600_000;
    r.start();
    expect(r.verifier.halt).toMatchObject({ code: 'clock' });
    expect(await ask(good)).toEqual(none(/takes no command \(clock\)/));
    server.close();
    expect(await ask(good)).toEqual(none(/ENOENT|ECONNREFUSED/));
  });

  it('is used with a number and a decision, and the verifier answers that question alone', async () => {
    const r = new Rig(), { ask } = await asks(r);
    for (const argv of [[], [NUMBER], ['', 'OD-D999']]) expect(await ask(argv)).toEqual([64, undefined, expect.stringMatching(/^用法：/)]);
    for (const q of [undefined, {}, { op: 'answer' }, { op: 'answers', number: NUMBER }, { op: 'answer', number: NUMBER, all: true }]) expect(r.verifier.answered(q)).toMatchObject({ ok: false, code: 'bad-request' });
  });

  it('the two keys of the config go together', () => {
    expect(parseConfig('{"state":"/s","answers":"/v/s","owner":501}')).toMatchObject({ answers: '/v/s', owner: 501 });
    for (const more of ['"answers":"/v/s"', '"owner":501', '"answers":"s","owner":501', '"answers":"/v/s","owner":0', '"answers":"/v/s","owner":"x"']) expect(() => parseConfig(`{"state":"/s",${more}}`), more).toThrow(/answers|owner/);
  });
});

describe('as installed', () => {
  it('case 17: asks by the paths that are in it, whatever the environment says', async () => {
    // Signed by the clock that the bundle has.
    const r = new Rig(), at = new Date(Date.now() - 1000).toISOString().replace(/\.\d+/, ''), number = `koine-${at.replaceAll(/[-:]/g, '')}`;
    r.now = Date.now();
    const c = await answered(r, { chosen: ['服务端'], note: '好' }, Q, { at });
    expect(await r.send(c)).toMatchObject({ status: 'accepted', answer: number });
    r.verifier.close();
    // The layout that put_verifier makes (deploy/verifier/common.sh).
    const base = tempDir(), put = (file: string, text: string, mode = 0o644) => writeFileSync(path.join(base, file), text, { mode });
    for (const d of ['lib', 'etc', 'bin']) mkdirSync(path.join(base, d));
    mkdirSync(path.join(base, 'ask'), { mode: 0o750 });
    execFileSync(process.execPath, [fileURLToPath(new URL('../../ledger/agent/bundle.mjs', import.meta.url)), '--verifier', path.join(base, 'lib', 'verifier.mjs')]);
    chmodSync(path.join(base, 'lib', 'verifier.mjs'), 0o644);
    copyFileSync(PEERCRED_PATH, path.join(base, 'lib', 'peercred.node'));
    chmodSync(path.join(base, 'lib', 'peercred.node'), 0o644);
    put('token', 'a'.repeat(64), 0o600);
    put('etc/config.json', JSON.stringify({ state: r.dir, server: 'http://127.0.0.1:9', tokenFile: path.join(base, 'token'), ledger: path.join(base, 'none'), answers: path.join(base, 'ask', 's'), owner: me }));
    put('bin/owner-answer', readFileSync(new URL('../../deploy/verifier/owner-answer', import.meta.url), 'utf8').replaceAll('@NODE@', process.execPath).replaceAll('@BASE@', base), 0o755);
    const evil = path.join(base, 'evil.cjs'), touched = path.join(base, 'touched');
    writeFileSync(evil, `require('fs').writeFileSync(${JSON.stringify(touched)}, '')`);
    writeFileSync(path.join(base, 'node'), `#!/bin/sh\ntouch ${touched}\n`, { mode: 0o755 });
    const ask = (...argv: string[]) => {
      const { status, stdout, stderr } = spawnSync(path.join(base, 'bin', 'owner-answer'), argv, {
        encoding: 'utf8', cwd: base, env: { PATH: `${base}:${process.env.PATH}`, NODE_OPTIONS: `--require ${evil}`, NODE_PATH: base, BASH_ENV: path.join(base, 'node'), ENV: path.join(base, 'node'), 'BASH_FUNC_exec%%': `() { touch ${touched}; }` },
      });
      return { status, stdout, stderr };
    };
    expect(ask(number, 'OD-D999', '服务端')).toMatchObject({ status: 2, stdout: '' });
    const v = spawn(process.execPath, [path.join(base, 'lib', 'verifier.mjs'), '--config', path.join(base, 'etc', 'config.json'), 'start'], { stdio: ['ignore', 'pipe', 'inherit'] });
    ends.push(() => v.kill('SIGKILL'));
    await new Promise<void>(resolve => v.stdout.on('data', d => String(d).includes(' started') && resolve()));
    const { status, stdout, stderr } = ask(number, 'OD-D999', '服务端');
    expect([status, stdout && JSON.parse(stdout), stderr]).toEqual([3, { number, decision: 'OD-D999', chosen: ['服务端'], note: '好', question: c.object, key: 'k1' }, '是负责人的回答，另有备注：照印出来的字办\n']);
    expect([ask(number, 'OD-D998', '服务端').status, ask('--config', 'x').status, ask().status]).toEqual([1, 1, 64]);
    expect(() => readFileSync(touched)).toThrow(/ENOENT/);
  });
});
