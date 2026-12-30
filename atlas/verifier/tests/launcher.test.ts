// The launcher's socket as the verifier uses it (../launcher.ts; koine/0.4/A02/T01, design rows 8 to 10): who is at the other end is looked at
// before a byte is sent, and what does not answer, or answers something else, has said nothing.

import { chmodSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { DoAnswer, SyncAnswer } from '../../launcher/protocol.ts';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { parseConfig } from '../config.ts';
import { LauncherSocket } from '../launcher.ts';
import { Unavailable } from '../verifier.ts';
import { removeDirs, tempDir } from './rig.ts';

const readPeer = loadPeercred(PEERCRED_PATH), me = process.getuid!();
const ends: (() => unknown)[] = [];
afterEach(() => {
  ends.splice(0).forEach(f => f());
  removeDirs();
});

const SYNC: SyncAnswer = { ok: true, process: 'p', journal: { id: 'j', lines: 1, last: 'x' }, sessions: [], paused: [], commands: {} };
const ASK = { tasks: {}, done: [], commands: [] }, DO = { command: 'the text of a command', until: 5, process: 'p' };

/** A socket in a directory of the launcher's; `mode` is the directory's. */
async function at(answer: (r: any) => unknown, mode = 0o750) {
  const dir = tempDir(), socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0], asked: any[] = [], log: string[] = [];
  chmodSync(dir, mode);
  const server = await listen({ path: socket, owner: me, readPeer, handle: async r => (asked.push(r), answer(r)) });
  ends.push(() => server.close());
  return { socket, dir, asked, log, launcher: (peer = readPeer) => new LauncherSocket(socket, { readPeer: peer, log: l => void log.push(l) }) };
}
const none = async (p: Promise<unknown>) => expect(await p.catch(e => e)).toBeInstanceOf(Unavailable);

describe('the launcher\'s socket', () => {
  it('asks and is answered', async () => {
    const s = await at(r => (r.op === 'sync' ? SYNC : { ok: true, state: 'received' }));
    expect([await s.launcher().sync(ASK), await s.launcher().do(DO)]).toEqual([SYNC, { ok: true, state: 'received' }]);
    expect([s.asked, s.log]).toEqual([[{ op: 'sync', ...ASK }, { op: 'do', ...DO }], []]);
  });

  it('sends nothing to another user than the directory\'s, nor where others may read or its group may write', async () => {
    const other = await at(() => SYNC);
    await none(other.launcher(() => ({ uid: me + 1, gid: 0, pid: 0 })).sync(ASK));
    expect(other.log).toEqual([expect.stringMatching(/^no answer from the launcher: uid \d+ is at the socket, and its directory is uid \d+'s$/)]);
    const wide = [];
    for (const mode of [0o770, 0o755, 0o751]) wide.push(await at(() => SYNC, mode));
    for (const s of wide) {
      await none(s.launcher().do(DO));
      expect(s.log).toHaveLength(1);
    }
    expect([other, ...wide].flatMap(s => s.asked)).toEqual([]);
  });

  it('takes nothing that is no answer, says why once, and never what was signed', async () => {
    const answers: unknown[] = [
      { ...SYNC, sessions: [{}] }, { ...SYNC, commands: { x: { state: 'finished' } } }, { ...SYNC, commands: { x: { state: 'not-done', reason: '/a/path' } } }, { ...SYNC, journal: {} }, { ok: false, code: 'bad-request', reason: 'no' }, 5,
    ];
    let next: unknown;
    const s = await at(() => next), launcher = s.launcher();
    for (next of answers) await none(launcher.sync(ASK));
    for (next of [{ ok: true, state: 'finished' }, { ok: true, state: 'not-done', detail: '/a/path' }, { ok: false, code: 'wait', why: 'A sentence.' }, { ok: false, code: 'other' }]) await none(launcher.do(DO));
    expect(s.log).toEqual([
      'no answer from the launcher: its answer is not one to sync', 'no answer from the launcher: no', expect.stringMatching(/^no answer from the launcher: /), 'no answer from the launcher: its answer is not one to do',
    ]);
    expect(s.log.join()).not.toContain(DO.command);
  });

  it('gives a refusal of either program\'s as one that says that nothing was done', async () => {
    let next: DoAnswer | { ok: false; code: string; reason: string } = { ok: false, code: 'peer-uid', reason: 'uid 1' };
    const s = await at(() => next);
    expect(await s.launcher().do(DO)).toEqual({ ok: false, code: 'bad-request', reason: 'uid 1' });
    next = { ok: false, code: 'wait', why: 'busy' };
    expect(await s.launcher().do(DO)).toEqual(next);
  });

  it('that is not there, or closes without a word, is no answer', async () => {
    const s = await at(() => SYNC);
    await none(new LauncherSocket(path.join(s.dir, 'none'), { readPeer }).sync(ASK));
    await none(new LauncherSocket(path.join(s.dir, 'none', 's'), { readPeer }).sync(ASK));
    const dir = tempDir(), socket = path.relative('', path.join(dir, 's'));
    chmodSync(dir, 0o700);
    const mute = net.createServer(c => c.destroy());
    await new Promise<void>(r => mute.listen(socket, () => r()));
    ends.push(() => mute.close());
    await none(new LauncherSocket(socket, { readPeer }).sync(ASK));
  });

  it('is a key of the config like the ledger\'s: an absolute path, or left out', () => {
    expect(parseConfig('{"state":"/s","launcher":"/l/s"}')).toMatchObject({ launcher: '/l/s' });
    expect(() => parseConfig('{"state":"/s","launcher":"l/s"}')).toThrow('launcher is not an absolute path');
    expect(parseConfig('{"state":"/s"}')).not.toHaveProperty('launcher');
  });
});
