// The launcher as installed (koine/0.4/A02/T01, design rows 1, 8 and 30): its bundle runs with Node, the native module and the files that
// it writes itself, answers the verifier's user alone, and lets no second one at its state. The number is of a02-t01-cases.tsv.

import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { fixedFiles, notAsPackaged } from '../files.ts';
import { removeDirs, tempDir } from './world.ts';

const there = existsSync(PEERCRED_PATH), required = process.env.LAUNCHER_TERMINAL_REQUIRED === '1';
const BUNDLER = fileURLToPath(new URL('../../ledger/agent/bundle.mjs', import.meta.url));
let launcher: string, channel: string, writer: string;
beforeAll(() => {
  const dir = tempDir(), bundled = (which: string) => {
    execFileSync(process.execPath, [BUNDLER, which, path.join(dir, 'out.mjs')]);
    return readFileSync(path.join(dir, 'out.mjs'), 'utf8');
  };
  [launcher, channel, writer] = [bundled('--launcher'), bundled('--launcher-channel'), bundled('--launcher-writer')];
});

const children: ChildProcess[] = [];
afterEach(() => {
  children.splice(0).forEach(c => c.kill('SIGKILL'));
  removeDirs();
});

function installed({ verifier = process.getuid!(), label = 'sample.launcher' } = {}) {
  const lib = tempDir(), state = tempDir(), sockets = path.join(tempDir(), 's'), config = path.join(tempDir(), 'config.json');
  mkdirSync(sockets, { mode: 0o750 });
  writeFileSync(path.join(lib, 'launcher.mjs'), launcher);
  copyFileSync(PEERCRED_PATH, path.join(lib, 'peercred.node'));
  const socket = path.join(sockets, 'l');
  writeFileSync(config, JSON.stringify({
    label, state, socket, verifier, claude: '/sample/claude', tmux: '/sample/tmux', accounts: { 1: '/sample/one' }, seats: { total: 6, account: 3, closed: [] }, workspaces: { shared: '/sample' },
    models: ['sample-5-5'], efforts: ['low'], defaults: { model: 'sample-5-5', effort: 'low', ultracode: false },
  }));
  const args = (what: string) => [path.join(lib, 'launcher.mjs'), '--config', config, what];
  return { lib, state, socket, sockets, config, files: () => execFileSync(process.execPath, args('files')), check: () => execFileSync(process.execPath, args('check'), { encoding: 'utf8', stdio: 'pipe' }), start: () => start(args('start')) };
}

/** Start it; what it says until it has started or has ended. */
function start(args: string[]): Promise<{ child: ChildProcess; said: string }> {
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: '/usr/bin:/bin', HOME: process.env.HOME } });
  children.push(child);
  let said = '';
  return new Promise(resolve => {
    const more = (d: Buffer) => {
      said += d;
      if (said.includes('started')) resolve({ child, said });
    };
    child.stdout!.on('data', more);
    child.stderr!.on('data', more);
    child.on('close', () => resolve({ child, said }));
  });
}
function ask(socket: string, request: unknown): Promise<any> {
  return new Promise((resolve, reject) => {
    let data = '';
    const c = net.createConnection(socket).setEncoding('utf8');
    c.on('data', d => (data += d)).on('end', () => resolve(JSON.parse(data))).on('error', reject);
    c.write(`${JSON.stringify(request)}\n`);
  });
}

describe.skipIf(!there && !required)('the bundle', () => {
  it('writes the files of the sessions beside it, as it wants them', () => {
    const i = installed(), o = { lib: i.lib, node: process.execPath, label: 'sample.launcher', channel, writer };
    i.files();
    expect(readdirSync(i.lib).sort()).toEqual(['channel.mjs', 'launcher.mjs', 'ledger-writer.mjs', 'mcp.json', 'peercred.node', 'prompt-ultracode.md', 'prompt.md']);
    expect(notAsPackaged(o)).toBeUndefined();
    expect(JSON.parse(fixedFiles(o)['mcp.json'])).toEqual({ mcpServers: { atlas: { type: 'stdio', command: process.execPath, args: [path.join(i.lib, 'channel.mjs'), 'sample.launcher'] } } });
  });

  it('answers, is alone with its state, and goes on from it after it was killed', async () => {
    const i = installed(), one = await i.start();
    expect(one.said).toMatch(/started, with 0 sessions/);
    const first = await ask(i.socket, { op: 'sync', tasks: {}, done: [], commands: [] });
    expect(first).toMatchObject({ ok: true, sessions: [], journal: { lines: 1 }, seats: { unread: [1] } });
    // The memory of the Mac itself: by the native module beside it.
    expect([first.memory.swap === 'unread', first.memory.programs === 'unread']).toEqual(Array(2).fill(process.platform !== 'darwin'));
    expect(await ask(i.socket, { op: 'sync' })).toMatchObject({ ok: false, code: 'bad-request' });
    expect((await i.start()).said).toMatch(/launcher: database is locked/);
    one.child.kill('SIGKILL');
    await new Promise(resolve => one.child.on('close', resolve));
    await i.start();
    const second = await ask(i.socket, { op: 'sync', tasks: {}, done: [], commands: [], line: 1 });
    expect(second.journal).toEqual({ ...first.journal, line: first.journal.last });
    expect(second.process).not.toBe(first.process);
  });

  // Another user than the one it runs as is the verifier's, as it is where it is installed. With LAUNCHER_PEER_SUDO=1 (CI) `sudo -n` acts as that user.
  it.skipIf(process.env.LAUNCHER_PEER_SUDO !== '1')('case 52: answers the verifier\'s user, and nobody else, not its own user either (CI, sudo)', async () => {
    const id = (flag: string) => Number(execFileSync('id', [flag, 'nobody'], { encoding: 'utf8' })), i = installed({ verifier: id('-u') });
    expect(id('-u')).not.toBe(process.getuid!());
    // The verifier's group has to reach the socket; on macOS the socket gets the group of its directory by itself.
    const open = (file: string) => execFileSync('sudo', ['-n', 'chgrp', String(id('-g')), file]);
    chmodSync(path.dirname(i.sockets), 0o755);
    open(i.sockets);
    expect((await i.start()).said).toMatch(/started/);
    open(i.socket);
    const request = { op: 'sync', tasks: {}, done: [], commands: [] };
    const client = `const c = require('net').createConnection(process.argv[1], () => c.write(process.argv[2])); c.pipe(process.stdout);`;
    const answer = execFileSync('sudo', ['-n', '-u', 'nobody', process.execPath, '-e', client, i.socket, `${JSON.stringify(request)}\n`], { encoding: 'utf8', timeout: 20_000 });
    expect(JSON.parse(answer)).toMatchObject({ ok: true, sessions: [] });
    expect(await ask(i.socket, request)).toMatchObject({ ok: false, code: 'peer-uid' });
  });

  it('case 52: does not start when the verifier would be the owner himself, but for a test, or when its group cannot reach the socket', async () => {
    expect((await installed({ label: 'casxi.launcher' }).start()).said).toMatch(/verifier is the owner's own uid/);
    expect((await installed({ verifier: 1 }).start()).said).toMatch(/has group \d+, not the agent's primary group/);
  });

  it('only reads the config to check it', () => {
    const i = installed();
    expect(i.check()).toBe('');
    expect(readdirSync(i.state)).toEqual([]);
    writeFileSync(i.config, readFileSync(i.config, 'utf8').replace('"label"', '"lable"'));
    expect(() => i.check()).toThrow(/lable/);
  });

  it('does not start where others could write', async () => {
    const i = installed();
    chmodSync(i.state, 0o755);
    expect((await i.start()).said).toMatch(/state directory .* has mode 755, not 700/);
    chmodSync(i.state, 0o700);
    chmodSync(i.sockets, 0o770);
    expect((await i.start()).said).toMatch(/has mode 770: group or others may write it/);
    chmodSync(i.sockets, 0o750);
    chmodSync(i.config, 0o666);
    expect((await i.start()).said).toMatch(/has mode 666: group or others may write it/);
  });
});
