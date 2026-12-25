// The pusher that stays with the generator that stays (deploy/atlas_pusher/resident.py, extractor/serve.ts; koine/0.4/A00/T02
// D4), end to end on an invented koine: a commit, a wake through the socket, the bundle in work/data. After each of three
// faults everything is read again, the log says why, and the bundle is the one a run from nothing gives:
// - the generator was killed;
// - a result it kept is not what its file gives;
// - the spec page has another name for a column.
// The three are here and not in deploy/tests, whose job has no node_modules.

import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { bundleHashes } from '../../ci/incremental.ts';
import { commitFiles, git, GIT_ENV, tempDir } from '../lib/temp-repo.ts';
import { oneRun, RENAMED, RUN_ENV, smallKoine, SPEC } from './small-koine.ts';

const LIMIT = { timeout: 300_000 };
const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const tmp = tempDir('resident');
const koine = join(tmp.dir, 'sources', 'koine.git'), state = join(tmp.dir, 'state'), data = join(state, 'work', 'data'), spoil = join(tmp.dir, 'spoil');
/** git clones koine's URL on GitHub from the invented one, and nothing else (as tests/ci/main.test.ts). */
const env: NodeJS.ProcessEnv = {
  ...GIT_ENV, ...RUN_ENV, SPOIL: spoil,
  GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.file://${join(tmp.dir, 'sources')}/.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/casxi-lab/', GIT_ALLOW_PROTOCOL: 'file',
};

let pusher: ChildProcess | undefined, ended: Promise<unknown[]>, runs = 0;
const log: string[] = [];
let more: () => void = () => undefined;

/** The first line of the log from `from` on that holds `what`; fails when the pusher ends without one. */
async function said(what: RegExp, from: number): Promise<string> {
  for (;;) {
    const line = log.slice(from).find(l => what.test(l));
    if (line !== undefined) return line;
    if (pusher!.exitCode !== null) throw new Error(`the pusher ended:\n${log.join('\n')}`);
    await new Promise<void>(resolve => { more = resolve; });
  }
}

beforeAll(async () => {
  smallKoine(koine);
  pusher = spawn('python3', ['-I', '-B', fileURLToPath(new URL('resident-pusher.py', import.meta.url)), join(ATLAS, 'deploy'), tmp.dir, ATLAS, 'tests/session/serve-spoiled.ts'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  ended = once(pusher, 'close');
  for (const stream of [pusher.stdout!, pusher.stderr!]) createInterface({ input: stream }).on('line', l => { log.push(l); more(); });
  pusher.on('exit', () => more());
  await said(/generated in /, 0);
}, LIMIT.timeout);

afterAll(async () => {
  if (pusher?.exitCode === null) {
    pusher.kill('SIGTERM');
    await ended;
  }
  tmp.remove();
});

/** Wake the pusher; the line of its log on the bundle it makes. */
async function wake(): Promise<string> {
  const from = log.length;
  const socket = connect(join(state, 'wake.sock'));
  socket.end('koine\n');
  await once(socket, 'close');
  return said(/generated in /, from);
}

const sentence = (n: number) => commitFiles(koine, { 'docs/a.md': `# A\n\n第 ${n} 句话。\n` }, `sentence ${n}`);
const head = () => git(koine, 'rev-parse', 'HEAD').trim();
/** The processes that run now; one that ended and that nobody has waited for yet does not. */
const running = () => execFileSync('ps', ['-A', '-o', 'pid=,ppid=,pgid=,stat='], { encoding: 'utf8' }).trim().split('\n')
  .map(line => line.trim().split(/\s+/)).filter(([, , , stat]) => !stat.startsWith('Z'))
  .map(([pid, ppid, pgid]) => ({ pid: Number(pid), ppid: Number(ppid), pgid: Number(pgid) }));
/** How many documents the line says were read, when it says that none was given again. */
const allRead = (line: string) => Number(/, doc (\d+) read and 0 reused[,;]/.exec(line)?.[1]);

describe('the pusher that stays', () => {
  /** The bundle in place is of koine's head, and is the one a run from nothing gives of the same mirror. */
  const right = async () => {
    expect(git(join(state, 'repos', 'casxi-build'), 'rev-parse', 'origin/main').trim()).toBe(head());
    const { code, files } = await oneRun(join(tmp.dir, `run-${++runs}`, 'data'), { ...process.env, ...RUN_ENV, CASXI_REPOS: join(state, 'repos') });
    expect(code).toBe(0);
    expect(await bundleHashes(data)).toEqual(files);
  };
  let documents = 0;

  it('reads everything at the start, and what changed when it is woken', LIMIT, async () => {
    documents = allRead(log.find(l => l.includes('generated in '))!);
    expect(documents).toBeGreaterThan(10);
    expect(log.find(l => l.includes('generated in '))).toMatch(/ from the look \(.*\): full \(start\); /);
    await right();
    sentence(1);
    const line = await wake();
    expect(line).toMatch(/ from the wake \(fetch \d+\.\d s, reading \d+\.\d s, writing \d+\.\d s\): incremental; .*; memory pressure \d$/);
    expect(line).toContain(`, doc 1 read and ${documents - 1} reused`);
    await right();
  });

  it('reads everything again when its generator was killed', LIMIT, async () => {
    const from = log.length;
    pusher!.kill('SIGUSR1');
    await said(/killed the generator$/, from);
    sentence(2);
    // The update that finds it gone fails, and the next one starts another.
    const line = await wake();
    expect(await said(/FAILED/, from)).toMatch(/FAILED the resident generator ended \(exit -9\) without an answer/);
    expect(line).toMatch(/: full \(start\); /);
    expect(allRead(line)).toBe(documents);
    await right();
  });

  it('reads everything again when a result it kept is not what its file gives', LIMIT, async () => {
    writeFileSync(spoil, '');
    sentence(3);
    const line = await wake();
    expect(existsSync(spoil)).toBe(false);
    expect(line).toMatch(/: full \(cache: not what the file gives now: .+\); /);
    expect(allRead(line)).toBe(documents);
    await right();
  });

  it('reads everything again when the spec page names a column otherwise', LIMIT, async () => {
    commitFiles(koine, { [SPEC]: RENAMED }, 'a column renamed');
    const line = await wake();
    expect(line).toMatch(/: full \(spec: a table every reader goes by has changed\); /);
    expect(allRead(line)).toBe(documents);
    await right();
  });

  it('ends at a stop signal, and leaves nothing behind', LIMIT, async () => {
    // The generator is a group of processes: tsx, which the pusher started, and what that started.
    const first = running().find(p => p.ppid === pusher!.pid && p.pid === p.pgid)?.pid;
    const group = () => running().filter(p => p.pgid === first).map(p => p.pid);
    expect(group().length).toBeGreaterThan(1);
    pusher!.kill('SIGTERM');
    expect((await ended)[0]).toBe(128 + 15);
    await vi.waitFor(() => expect(group()).toEqual([]), { timeout: 20_000, interval: 100 });
    expect(log.at(-1)).toMatch(/stopped by SIGTERM; killed the commands it was waiting on$/);
    expect(existsSync(join(state, 'wake.sock'))).toBe(false);
  });
});
