// The ledger agent as installed (koine/0.3/A05/T00 batch 2, review 1: H1, M4, L5–L7): the bundle
// `npm run -s ledger:agent` makes starts with only Node, itself and the native module, checks its
// TMPDIR, and refuses a peer that is not the owner; the agent's own koine clone is fetched and read
// again; the server's URL and the client's back-off. The bundle cases need the native module (see
// agent-socket.test.ts) and skip without it, except where LEDGER_NATIVE_REQUIRED=1.

import { execFileSync, spawn } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { followMain, KoineMain, type MainPages } from '../../ledger/agent/koine-main.ts';
import { checkTmpDir } from '../../ledger/agent/secrets.ts';
import { checkServerUrl, httpServer, Unreachable } from '../../ledger/agent/server.ts';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = path.resolve(ATLAS, '..');
const built = existsSync(PEERCRED_PATH);
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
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

describe('the agent\'s own koine clone (M4)', () => {
  it('reads main\'s ledger spec and effectivity table; a change on origin shows after a fetch only', () => {
    const { origin, clone } = koineClone();
    const k = new KoineMain(clone);
    const first = k.read();
    expect(first.spec.projects).toContain('koine');
    expect(first.effectivity.size).toBe(0);
    writeFileSync(path.join(origin, 'docs', 'governance', 'tracking.md'), TRACKING('| koine | 0.3 | 影子 |\n'));
    git(origin, 'commit', '-q', '-am', 'docs: koine in shadow');
    expect(k.read().effectivity.size).toBe(0);
    k.fetch();
    const second = k.read();
    expect([...second.effectivity]).toEqual([['koine', '影子']]);
    expect(second.commit).not.toBe(first.commit);
  });
  it('follows main on a timer and hands each reading on', async () => {
    const { origin, clone } = koineClone();
    const seen: MainPages[] = [];
    const stop = followMain(new KoineMain(clone), m => seen.push(m), 50);
    writeFileSync(path.join(origin, 'docs', 'governance', 'tracking.md'), TRACKING('| kalyx | 0.2 | 台账 |\n'));
    git(origin, 'commit', '-q', '-am', 'docs: kalyx cut over');
    for (let i = 0; i < 100 && !seen.some(m => m.effectivity.get('kalyx') === '台账'); i++) await new Promise(r => setTimeout(r, 50));
    stop();
    expect(seen.some(m => m.effectivity.get('kalyx') === '台账')).toBe(true);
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

describe('the agent\'s TMPDIR (H1)', () => {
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
  /** Bundle the agent, write its secrets and config, start it; resolve once it listens or exits. */
  async function start(o: { tmpMode: number; owner: number }) {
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
    const config = path.join(d, 'config.json');
    writeFileSync(config, JSON.stringify({
      socket: path.join(sockDir, 's'), owner: o.owner, worktrees: '/w/worktrees', server: 'http://127.0.0.1:9',
      tokenFile: secret('token', 't'.repeat(40)), keyFile: secret('key.pem', privateKey.export({ type: 'pkcs8', format: 'pem' }) as string),
      state: path.join(d, 'state'), koine: clone, peercred: PEERCRED_PATH,
    }));
    // Only Node and the bundle: no node_modules beside it, run from the bundle's directory.
    const child = spawn(process.execPath, [bundle, '--config', config], { cwd: d, env: { PATH: '/usr/bin:/bin', TMPDIR: agentTmp } });
    let err = '';
    child.stderr.setEncoding('utf8');
    const ready = new Promise<'listening' | number>(resolve => {
      child.stderr.on('data', x => {
        err += x;
        if (err.includes('listening on')) resolve('listening');
      });
      child.on('exit', code => resolve(code ?? -1));
    });
    const state = await ready;
    return { child, state, err: () => err, sock: path.join(sockDir, 's') };
  }

  it.skipIf(!built)('starts with only Node, itself and the native module, and refuses a peer that is not the owner', async () => {
    const a = await start({ tmpMode: 0o700, owner: process.getuid!() + 1 });
    try {
      expect(a.state, a.err()).toBe('listening');
      const answer = await new Promise<string>((resolve, reject) => {
        const c = net.createConnection(a.sock);
        let data = '';
        c.setEncoding('utf8');
        c.on('connect', () => c.write(`${JSON.stringify({ op: 'status' })}\n`));
        c.on('data', x => (data += x));
        c.on('end', () => resolve(data));
        c.on('error', reject);
      });
      expect(JSON.parse(answer)).toMatchObject({ ok: false, code: 'peer-uid', uid: process.getuid!() });
    } finally {
      a.child.kill();
    }
  }, 60000);
  it.skipIf(!built)('refuses to start with a TMPDIR others may read', async () => {
    const a = await start({ tmpMode: 0o755, owner: process.getuid!() });
    expect(a.state).toBe(1);
    expect(a.err()).toMatch(/TMPDIR .* not 700/);
  }, 60000);
  it('the plist runs the bundle with the agent\'s own TMPDIR, without tsx', () => {
    const plist = readFileSync(path.join(ATLAS, 'deploy', 'launchd', 'ledger-agent.plist'), 'utf8');
    expect(plist).toMatch(/<string>@NODE@<\/string>\s*<string>@AGENT@<\/string>/);
    expect(plist).toMatch(/<key>TMPDIR<\/key><string>@TMPDIR@<\/string>/);
    expect(plist).not.toMatch(/tsx/);
  });
});
