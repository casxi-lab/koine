// The ledger agent as installed (koine/0.3/A05/T00 batch 2, review 1: H1, M4, L5–L7): the bundle
// `npm run -s ledger:agent` makes starts with only Node, itself and the native module, checks its
// TMPDIR, and refuses a peer that is not the owner; the agent's own koine clone is fetched and read
// again; the server's URL and the client's back-off. The bundle cases need the native module (see
// agent-socket.test.ts) and skip without it, except where LEDGER_NATIVE_REQUIRED=1. Every case that
// starts a process or opens a socket has its own time limit, and what it started is killed after it.

import { type ChildProcess, execFileSync, spawn, spawnSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { followMain, KoineMain, type MainPages } from '../../ledger/agent/koine-main.ts';
import { checkInstalledFile, checkPrivateDir, checkTmpDir } from '../../ledger/agent/secrets.ts';
import { checkServerUrl, httpServer, Unreachable } from '../../ledger/agent/server.ts';
import { loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { CliGit } from '../../ledger/reconcile/git.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = path.resolve(ATLAS, '..');
const built = existsSync(PEERCRED_PATH);
const dirs: string[] = [];
const children: ChildProcess[] = [];
afterEach(async () => {
  // The started agents are killed and waited for (at most 5 s each) before their directories go.
  await Promise.all(children.splice(0).map(c => new Promise<void>(resolve => {
    if (c.exitCode !== null || c.signalCode !== null) return resolve();
    const timer = setTimeout(resolve, 5000);
    c.once('exit', () => (clearTimeout(timer), resolve()));
    c.kill('SIGKILL');
  })));
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}, 20_000);
/**
 * A case that runs git or opens a socket fails at this limit instead of waiting on: the limit of the
 * file's other cases that start processes (vitest.config.ts), as a loaded machine stretches git and
 * process starts ten times and more (DD-351: 2.2–2.9 s alone, 21.3 s under a load of about 57).
 */
const LIMIT = { timeout: 60_000 };
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'lp-'));
  dirs.push(d);
  return d;
};

const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: GIT_ENV });
const TRACKING = (rows: string) => `# t\n\n## 台账生效表\n\n| 项目 | 阶段 | 状态 |\n| --- | --- | --- |\n${rows}`;

/** A koine "origin" with main's metadata.md and a tracking.md, and the agent's own clone of it. */
function koineClone(rows = '') {
  const d = tmp();
  const origin = path.join(d, 'origin');
  mkdirSync(path.join(origin, 'docs', 'governance'), { recursive: true });
  cpSync(path.join(ROOT, 'docs', 'governance', 'metadata.md'), path.join(origin, 'docs', 'governance', 'metadata.md'));
  writeFileSync(path.join(origin, 'docs', 'governance', 'tracking.md'), TRACKING(rows));
  git(d, 'init', '-q', '-b', 'main', origin);
  git(origin, 'add', '-A');
  git(origin, 'commit', '-q', '-m', 'docs: sample pages');
  const clone = path.join(d, 'clone');
  execFileSync('git', ['clone', '-q', origin, clone], { env: GIT_ENV });
  return { origin, clone };
}

describe('the agent\'s own koine clone (M4, verification N3)', () => {
  it('reads main\'s ledger spec and effectivity table; a change on origin shows after a fetch only', LIMIT, async () => {
    const { origin, clone } = koineClone();
    const k = new KoineMain(clone);
    const first = await k.read();
    expect(first.spec.projects).toContain('koine');
    expect(first.effectivity.size).toBe(0);
    writeFileSync(path.join(origin, 'docs', 'governance', 'tracking.md'), TRACKING('| koine | 0.3 | 影子 |\n'));
    git(origin, 'commit', '-q', '-am', 'docs: koine in shadow');
    expect((await k.read()).effectivity.size).toBe(0);
    await k.fetch();
    const second = await k.read();
    expect([...second.effectivity]).toEqual([['koine', '影子']]);
    expect(second.commit).not.toBe(first.commit);
    // Which commits a reading has: its own and those behind it, and none that the clone does not know.
    expect(await Promise.all([[first, first], [first, second], [second, first]].map(([c, at]) => k.has(c.commit, at.commit)))).toEqual([true, true, false]);
    expect(await k.has('0'.repeat(40), second.commit)).toBe(false);
  });
  it('follows main on a timer, reading again only when origin/main moved', LIMIT, async () => {
    const { origin, clone } = koineClone();
    const k = new KoineMain(clone);
    let reads = 0;
    const counted = { fetch: () => k.fetch(), head: () => k.head(), read: (c?: string) => (reads++, k.read(c)) };
    const seen: MainPages[] = [];
    const { stop } = followMain(counted, await k.head(), m => seen.push(m), 30);
    try {
      await new Promise(r => setTimeout(r, 400));
      expect(reads).toBe(0); // main did not move: nothing read again
      writeFileSync(path.join(origin, 'docs', 'governance', 'tracking.md'), TRACKING('| kalyx | 0.2 | 台账 |\n'));
      git(origin, 'commit', '-q', '-am', 'docs: kalyx cut over');
      for (let i = 0; i < 100 && !seen.some(m => m.effectivity.get('kalyx') === '台账'); i++) await new Promise(r => setTimeout(r, 50));
    } finally {
      await stop(); // a fetch under way writes into the clone, which afterEach removes
    }
    expect(seen.some(m => m.effectivity.get('kalyx') === '台账')).toBe(true);
    expect(reads).toBe(1);
  });
  /** A stand-in for the clone on which each fetch waits for the case: `began` resolves at the next one, `end` lets the oldest go on. */
  function heldClone() {
    const held: (() => void)[] = [];
    let begun: () => void = () => undefined;
    const c = {
      head: 'c0', fetches: 0, reads: [] as string[],
      began: () => (held.length > 0 ? Promise.resolve() : new Promise<void>(r => (begun = r))),
      end: () => held.shift()!(),
    };
    const koine = {
      fetch: () => new Promise<void>(r => (c.fetches++, held.push(r), begun())),
      head: async () => c.head,
      read: async (commit?: string) => (c.reads.push(commit!), { commit } as MainPages),
    };
    return { c, koine };
  }
  it('a wake reads main at once, long before the timer; those that come during a round are followed by one more, together (DD-546)', LIMIT, async () => {
    const { c, koine } = heldClone();
    let read: () => void = () => undefined;
    const applied: string[] = [];
    const follow = followMain(koine, 'c0', m => (applied.push(m.commit), read()), 3_600_000);
    const next = () => new Promise<void>(r => (read = r));
    try {
      c.head = 'c1';
      let done = next();
      follow.wake();
      await c.began();
      c.end();
      await done;
      expect([applied, c.fetches]).toEqual([['c1'], 1]);
      // main moves on during a round, after its fetch began: that round may not see it
      follow.wake();
      await c.began();
      for (let i = 0; i < 3; i++) follow.wake();
      done = next();
      c.end(); // finds c1 again
      await c.began();
      c.head = 'c2';
      c.end();
      await done;
      await new Promise(r => setImmediate(r)); // where a round after that one would have begun
      expect([applied, c.fetches]).toEqual([['c1', 'c2'], 3]); // one more for the three wakes
    } finally {
      void follow.stop();
    }
    follow.wake();
    await follow.stop();
    expect(c.fetches).toBe(3); // stopped, it fetches no more
  });
  it('asked to read main again, it answers once a round begun after that has ended, with why it failed when it did (DD-546)', LIMIT, async () => {
    const { c, koine } = heldClone();
    const applied: string[] = [];
    const follow = followMain({ ...koine, head: async () => (c.head === '' ? Promise.reject(new Error('no head')) : c.head) }, 'c0', m => applied.push(m.commit), 3_600_000);
    c.head = 'c1';
    follow.wake();
    await c.began();
    // asked during a round: that one may have fetched before what the caller knows of
    let told = 0;
    const asked = [follow.reread(), follow.reread()].map(p => p.then(why => (told++, why)));
    c.end();
    await c.began();
    expect([applied, told]).toEqual([['c1'], 0]);
    c.head = 'c2';
    c.end();
    expect([await Promise.all(asked), applied, c.fetches]).toEqual([[undefined, undefined], ['c1', 'c2'], 2]);
    c.head = '';
    const failed = follow.reread();
    await c.began();
    c.end();
    expect(await failed).toBe('no head');
    await follow.stop();
    expect(await follow.reread()).toBe('the agent stops');
  });
  it('never two fetches at once in one clone, whoever asks: the reading of main and the reconciler, woken together, take turns, also after one that failed (DD-546)', LIMIT, async () => {
    const { clone } = koineClone();
    const d = tmp();
    const fake = path.join(d, 'git');
    const [log, busy] = [path.join(d, 'log'), path.join(d, 'busy')];
    // A fetch that finds another under way says so (mkdir is one step); the first of all fails.
    writeFileSync(fake, `#!/bin/sh
case "$*" in *fetch*) ;; *) exec git "$@";; esac
mkdir '${busy}' || { echo overlap >> '${log}'; exit 1; }
[ -e '${log}' ]; first=$?
echo fetch >> '${log}'
sleep 0.2
rmdir '${busy}'
[ $first = 0 ]
`);
    chmodSync(fake, 0o755);
    const [reading, reconciler] = [new KoineMain(clone, fake), new CliGit(clone, fake)];
    const ended = await Promise.allSettled([reading.fetch(), reconciler.fetch(), reading.fetch(), reconciler.fetch()]);
    expect(readFileSync(log, 'utf8')).toBe('fetch\n'.repeat(4));
    expect(ended.map(e => e.status)).toEqual(['rejected', 'fulfilled', 'fulfilled', 'fulfilled']);
  });
  it('a hanging git holds neither the event loop nor the next requests, and is killed at its time limit', LIMIT, async () => {
    const { clone } = koineClone();
    const d = tmp();
    const fake = path.join(d, 'git');
    const pidFile = path.join(d, 'fetch.pid');
    // Every `fetch` hangs far longer than the case may run, its pid written first; anything else is the real git.
    writeFileSync(fake, `#!/bin/sh\ncase "$*" in *" fetch "*) echo $$ > '${pidFile}'; exec sleep 600;; esac\nexec git "$@"\n`);
    chmodSync(fake, 0o755);
    const k = new KoineMain(clone, fake, 700);
    const started = Date.now();
    const fetching = k.fetch().then(() => 'done', (e: Error) => e.message);
    const tick = await new Promise<number>(r => setTimeout(() => r(Date.now() - started), 100));
    expect(tick).toBeLessThan(500);
    expect((await k.read()).spec.projects).toContain('koine'); // other git calls go on meanwhile
    // Killed at its time limit, judged without the wall clock a loaded machine stretches (DD-351): the fetch
    // fails, as the hanging one ends only when killed, and its process is gone (unless killed before it wrote its pid).
    expect(await fetching).toMatch(/git fetch/);
    const pid = Number(existsSync(pidFile) ? readFileSync(pidFile, 'utf8') : '');
    if (pid > 0) {
      const alive = (() => {
        try {
          return process.kill(pid, 0);
        } catch (e) {
          return (e as NodeJS.ErrnoException).code !== 'ESRCH';
        }
      })();
      if (alive) process.kill(pid, 'SIGKILL');
      expect(alive).toBe(false);
    }
  });
});

describe('the server client (L6, L7)', () => {
  it('takes https, or http on the loopback only', () => {
    expect(() => checkServerUrl('http://homelab.lan:8081')).toThrow(/in clear/);
    expect(checkServerUrl('https://homelab.lan:8081').protocol).toBe('https:');
    expect(checkServerUrl('http://127.0.0.1:8081').hostname).toBe('127.0.0.1');
    expect(checkServerUrl('http://[::1]:8081').hostname).toBe('[::1]');
  });
  it('backs off after homelab does not answer, then tries again', async () => {
    let calls = 0;
    let t = 0;
    const down = (async () => {
      calls++;
      throw new Error('ECONNREFUSED');
    }) as unknown as typeof fetch;
    const s = httpServer('https://homelab.lan', 'token', { fetch: down, now: () => t, backoffMs: 1000 });
    await expect(s.after(0)).rejects.toBeInstanceOf(Unreachable);
    await expect(s.after(0)).rejects.toBeInstanceOf(Unreachable);
    expect(calls).toBe(1);
    t = 1001;
    await expect(s.after(0)).rejects.toBeInstanceOf(Unreachable);
    expect(calls).toBe(2);
  });
});

describe('the installed files (verification N1)', () => {
  it('the config and peercred.node: regular files of root or the agent that no one else may write', () => {
    const d = tmp();
    const f = path.join(d, 'config.json');
    writeFileSync(f, '{}');
    chmodSync(f, 0o644);
    expect(() => checkInstalledFile(f)).not.toThrow();
    chmodSync(f, 0o664);
    expect(() => checkInstalledFile(f)).toThrow(/group or others may write/);
    chmodSync(f, 0o644);
    const link = path.join(d, 'link');
    symlinkSync(f, link);
    expect(() => checkInstalledFile(link)).toThrow(/not a regular file/);
    const fake = (uid: number) => () => ({ isFile: () => true, isDirectory: () => false, uid, mode: 0o100644 });
    expect(() => checkInstalledFile(f, process.getuid!(), fake(0))).not.toThrow();
    expect(() => checkInstalledFile(f, process.getuid!(), fake(process.getuid!() + 1))).toThrow(/neither root nor/);
  });
  it('peercred is loaded from an absolute path only', () => {
    expect(() => loadPeercred('peercred.node')).toThrow(/not an absolute path/);
    expect(() => loadPeercred('native/peercred/build/Release/peercred.node')).toThrow(/not an absolute path/);
  });
});

describe('the agent\'s TMPDIR (H1) and state directory (verification r2, L3)', () => {
  it('the state directory is its own, mode 0700', () => {
    const d = tmp();
    chmodSync(d, 0o700);
    expect(() => checkPrivateDir(d, 'state')).not.toThrow();
    chmodSync(d, 0o750);
    expect(() => checkPrivateDir(d, 'state')).toThrow(/state .* not 700/);
  });
  it('is its own directory with mode 0700', () => {
    const d = tmp();
    chmodSync(d, 0o700);
    expect(() => checkTmpDir(d)).not.toThrow();
    chmodSync(d, 0o755);
    expect(() => checkTmpDir(d)).toThrow(/not 700/);
    expect(() => checkTmpDir(undefined)).toThrow(/not set/);
    expect(() => checkTmpDir(d, process.getuid!() + 1, () => ({ isFile: () => false, isDirectory: () => true, uid: process.getuid!(), mode: 0o40700 }))).toThrow(/belongs to uid/);
  });
});

describe('the bundled agent (H1)', () => {
  /** One request on a socket, and its answer. */
  const asked = (sock: string, request: unknown) => new Promise<unknown>((resolve, reject) => {
    const c = net.createConnection(sock);
    let data = '';
    c.setEncoding('utf8');
    c.setTimeout(5000, () => c.destroy(new Error('no answer from the agent within 5 s')));
    c.on('connect', () => c.write(`${JSON.stringify(request)}\n`));
    c.on('data', x => (data += x));
    c.on('end', () => resolve(JSON.parse(data)));
    c.on('error', reject);
  });

  /** Bundle the agent, write its secrets and config, start it; resolve once it listens or exits, or after 15 s ('no answer', killed). */
  async function start(o: { tmpMode: number; owner: number; configMode?: number; peercred?: string | null; stateMode?: number; cwdHelper?: string | null; stoppedInGit?: boolean; verifierMode?: number }) {
    const d = tmp();
    const bundle = path.join(d, 'ledger-agent.mjs');
    const out = execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), bundle], { encoding: 'utf8', cwd: ATLAS });
    expect(out).toMatch(/[0-9a-f]{64}/);
    const { clone } = koineClone();
    const secret = (name: string, text: string) => {
      const f = path.join(d, name);
      writeFileSync(f, text, { mode: 0o600 });
      chmodSync(f, 0o600);
      return f;
    };
    const { privateKey } = generateKeyPairSync('ed25519');
    const sockDir = path.join(d, 'sock');
    mkdirSync(sockDir);
    chmodSync(sockDir, 0o750);
    const agentTmp = path.join(d, 't');
    mkdirSync(agentTmp);
    chmodSync(agentTmp, o.tmpMode);
    if (o.stateMode !== undefined) {
      mkdirSync(path.join(d, 'state'));
      chmodSync(path.join(d, 'state'), o.stateMode);
    }
    const verifierSocket = path.join(d, 'verifier', 's');
    if (o.verifierMode !== undefined) {
      mkdirSync(path.dirname(verifierSocket));
      chmodSync(path.dirname(verifierSocket), o.verifierMode);
    }
    const config = path.join(d, 'config.json');
    writeFileSync(config, JSON.stringify({
      ...(o.verifierMode === undefined ? {} : { verifierSocket }),
      socket: path.join(sockDir, 's'), owner: o.owner, worktrees: '/w/worktrees', server: 'http://127.0.0.1:9',
      tokenFile: secret('token', 't'.repeat(40)), keyFile: secret('key.pem', privateKey.export({ type: 'pkcs8', format: 'pem' }) as string),
      state: path.join(d, 'state'), koine: clone, ...(o.peercred === null ? {} : { peercred: o.peercred ?? PEERCRED_PATH }),
      // the working-directory helper's socket (koine/0.3/A05/T03 D3); asked per request, not at the start
      ...(o.cwdHelper === null ? {} : { cwdHelper: o.cwdHelper ?? path.join(d, 'cwd', 's') }),
    }));
    chmodSync(config, o.configMode ?? 0o644);
    // Only Node and the bundle: no node_modules beside it, run from the bundle's directory.
    let PATH = '/usr/bin:/bin';
    // With `stoppedInGit`, its git hangs, waiting for what it started (as a fetch for its ssh), and it gets SIGTERM then.
    const pids = ['git', 'ssh'].map(x => path.join(d, `${x}.pid`));
    if (o.stoppedInGit) {
      mkdirSync(path.join(d, 'bin'));
      writeFileSync(path.join(d, 'bin', 'git'), `#!/bin/sh\necho $$ > '${pids[0]}'\nsleep 120 &\necho $! > '${pids[1]}'\nwait\n`, { mode: 0o755 });
      PATH = `${path.join(d, 'bin')}:${PATH}`;
    }
    const child = spawn(process.execPath, [bundle, '--config', config], { cwd: d, env: { PATH, TMPDIR: agentTmp }, stdio: ['ignore', 'ignore', 'pipe'] });
    children.push(child);
    const pidOf = (f: string) => (existsSync(f) ? /^(\d+)\n$/.exec(readFileSync(f, 'utf8'))?.[1] : undefined);
    const stop = o.stoppedInGit ? setInterval(() => { if (pidOf(pids[1])) child.kill('SIGTERM'); }, 50) : undefined;
    let err = '';
    child.stderr.setEncoding('utf8');
    let timer: NodeJS.Timeout | undefined;
    const ready = new Promise<'listening' | 'no answer' | number>(resolve => {
      child.stderr.on('data', x => {
        err += x;
        if (err.includes('listening on')) resolve('listening');
      });
      child.on('exit', code => resolve(code ?? -1));
      timer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve('no answer');
      }, 15_000);
    });
    const state = await ready;
    clearTimeout(timer);
    clearInterval(stop);
    return { child, state, err: () => err, sock: path.join(sockDir, 's'), verifierSocket, git: pids.map(pidOf) };
  }

  it.skipIf(!built)('starts with only Node, itself and the native module, and refuses a peer that is not the owner', async () => {
    const a = await start({ tmpMode: 0o700, owner: process.getuid!() + 1 });
    try {
      expect(a.state, a.err()).toBe('listening');
      expect(await asked(a.sock, { op: 'status' })).toMatchObject({ ok: false, code: 'peer-uid', uid: process.getuid!() });
      expect(existsSync(a.verifierSocket)).toBe(false);
    } finally {
      a.child.kill();
    }
  }, 60000);
  it.skipIf(!built)('with verifierSocket in its config, it answers its own user there and nobody else\'s requests; the directory is to be its own alone (koine/0.4/A02/T00)', async () => {
    const a = await start({ tmpMode: 0o700, owner: process.getuid!() + 1, verifierMode: 0o700 });
    try {
      expect(a.state, a.err()).toBe('listening');
      expect(await asked(a.verifierSocket, { op: 'held' })).toMatchObject({ ok: false, code: 'busy' }); // there is no homelab
      expect(await asked(a.sock, { op: 'held' })).toMatchObject({ ok: false, code: 'peer-uid' });
    } finally {
      a.child.kill();
    }
    const open = await start({ tmpMode: 0o700, owner: process.getuid!(), verifierMode: 0o750 });
    expect([open.state, open.err()]).toEqual([1, expect.stringMatching(/verifierSocket .* has mode 750, not 700/)]);
  }, 60000);
  it.skipIf(!built)('stopped while its git runs, it ends by the signal and leaves neither the git nor what that started (koine/0.4/A05/T01 D4; DD-531)', async () => {
    const a = await start({ tmpMode: 0o700, owner: process.getuid!(), stoppedInGit: true });
    const running = () => a.git.filter(pid => pid && /^[^Z]/.test(spawnSync('ps', ['-o', 'stat=', '-p', pid], { encoding: 'utf8' }).stdout.trim()));
    try {
      expect([a.child.signalCode, a.git], a.err()).toEqual(['SIGTERM', [expect.any(String), expect.any(String)]]);
      for (let i = 0; i < 100 && running().length > 0; i++) await new Promise(resolve => { setTimeout(resolve, 100); });
      expect(running()).toEqual([]);
    } finally {
      for (const pid of running()) process.kill(Number(pid), 'SIGKILL');
    }
  }, 60000);
  it.skipIf(!built)('refuses to start with a TMPDIR others may read', async () => {
    const a = await start({ tmpMode: 0o755, owner: process.getuid!() });
    expect(a.state).toBe(1);
    expect(a.err()).toMatch(/TMPDIR .* not 700/);
  }, 60000);
  it.skipIf(!built)('refuses to start with a config others may write, or without an absolute peercred (verification N1)', async () => {
    const loose = await start({ tmpMode: 0o700, owner: process.getuid!(), configMode: 0o666 });
    expect(loose.state).toBe(1);
    expect(loose.err()).toMatch(/config\.json has mode 666: group or others may write it/);
    const none = await start({ tmpMode: 0o700, owner: process.getuid!(), peercred: null });
    expect(none.state).toBe(1);
    expect(none.err()).toMatch(/no absolute path for peercred/);
    const relative = await start({ tmpMode: 0o700, owner: process.getuid!(), peercred: 'native/peercred/build/Release/peercred.node' });
    expect(relative.state).toBe(1);
    const state = await start({ tmpMode: 0o700, owner: process.getuid!(), stateMode: 0o755 });
    expect(state.state).toBe(1);
    expect(state.err()).toMatch(/state .* has mode 755, not 700/);
    for (const cwdHelper of [null, 'cwd/s']) {
      const helper = await start({ tmpMode: 0o700, owner: process.getuid!(), cwdHelper });
      expect(helper.state).toBe(1);
      expect(helper.err()).toMatch(/no absolute path for cwdHelper/);
    }
  }, 180000);
  it('the same commit gives the same bundle from atlas/ and from the repository root (verification L-c)', () => {
    const d = tmp();
    const a = execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), path.join(d, 'a.mjs')], { encoding: 'utf8', cwd: ATLAS });
    const b = execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), path.join(d, 'b.mjs')], { encoding: 'utf8', cwd: ROOT });
    expect(a.trim().split(' ')[1]).toBe(b.trim().split(' ')[1]);
    const pkg = JSON.parse(readFileSync(path.join(ATLAS, 'package.json'), 'utf8')) as { devDependencies: Record<string, string> };
    expect(pkg.devDependencies.esbuild).toMatch(/^[0-9]+\.[0-9]+\.[0-9]+$/);
  }, 60000);
  it('the plist runs the bundle with the agent\'s own TMPDIR, without tsx', () => {
    const plist = readFileSync(path.join(ATLAS, 'deploy', 'launchd', 'ledger-agent.plist'), 'utf8');
    expect(plist).toMatch(/<string>@NODE@<\/string>\s*<string>@AGENT@<\/string>/);
    expect(plist).toMatch(/<key>TMPDIR<\/key><string>@TMPDIR@<\/string>/);
    expect(plist).not.toMatch(/tsx/);
  });
});
