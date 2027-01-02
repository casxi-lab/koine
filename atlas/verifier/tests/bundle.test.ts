// The verifier as installed (koine/0.4/A02/T00; design row 9): its bundle runs with Node and the one file, in a
// directory that holds nothing else, checks a passkey there with the package bundled into it, and is refused the
// state another process holds. And in a terminal (terminal.ts): what a paste can do there, and what is left behind.

import { type ChildProcessWithoutNullStreams, execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { type AddressInfo, createServer } from 'node:net';
import { userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { fingerprint } from '../../shared/command/digest.ts';
import { FakeServer } from '../../tests/ledger/agent-fixture.ts';
import type { Config } from '../config.ts';
import { readKeys } from '../keys.ts';
import { AgentRig } from './agent.ts';
import { Passkey } from './passkey.ts';
import { removeDirs, Rig, tempDir } from './rig.ts';

const BUNDLER = fileURLToPath(new URL('../../ledger/agent/bundle.mjs', import.meta.url));
let source: string, isolation: string;
beforeAll(() => {
  const bundled = (which: string) => {
    const out = path.join(tempDir(), 'out.mjs');
    execFileSync(process.execPath, [BUNDLER, which, out]);
    return readFileSync(out, 'utf8');
  };
  source = bundled('--verifier');
  isolation = bundled('--verifier-isolation');
});

const children: ChildProcessWithoutNullStreams[] = [];
afterEach(() => {
  children.splice(0).forEach(c => c.kill('SIGKILL'));
  removeDirs();
});

/** The bundle alone in a directory, and a config beside it for `state`. */
function installed(state: string, more: Partial<Config> = {}) {
  const dir = tempDir();
  writeFileSync(path.join(dir, 'verifier.mjs'), source);
  writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ state, ...more }));
  return dir;
}

/** Start the bundle; `until` gives what it wrote once that matches, `writes` waits for the next it writes, `ended` gives its exit status and all it wrote. */
const start = (dir: string, ...argv: string[]) => watch(spawn(process.execPath, ['verifier.mjs', '--config', path.join(dir, 'config.json'), ...argv], { cwd: dir, env: { PATH: '/usr/bin:/bin' } }));

// A shell that runs the bundle, says how it ended and how it left the terminal, and shows the next line it would run.
const SHELL = 'echo "shell $$"; "$@"; echo "exit $?"; stty -a; echo ready; IFS= read -r left; echo "left:[$left]"';
/** The same from that shell in a terminal of its own, made by Python: what the test writes is what the keys and the clipboard send. */
const inShell = (shell: string, dir: string, ...argv: string[]) => watch(spawn('python3', ['-I', '-c', 'import pty, sys; pty.spawn(sys.argv[1:])', 'sh', '-c', shell, 'sh', process.execPath, '--max-old-space-size=64', 'verifier.mjs', '--config', path.join(dir, 'config.json'), ...argv], { cwd: dir }));
const inTerminal = (dir: string, ...argv: string[]) => inShell(SHELL, dir, ...argv);

function watch(child: ChildProcessWithoutNullStreams) {
  children.push(child);
  let text = '';
  const waiting: (() => void)[] = [];
  const more = (b: Buffer) => {
    text += b.toString('utf8');
    waiting.splice(0).forEach(f => f());
  };
  child.stdout.on('data', more);
  child.stderr.on('data', more);
  const ended = new Promise<{ code: number | null; text: string }>(resolve => child.on('close', code => {
    resolve({ code, text });
    waiting.splice(0).forEach(f => f());
  }));
  const writes = () => new Promise<void>(r => waiting.push(r));
  const until = async (re: RegExp) => {
    for (;;) {
      const m = re.exec(text);
      if (m) return m;
      if (child.exitCode !== null) throw new Error(`it ended first: ${text}`);
      await writes();
    }
  };
  return { child, ended, until, writes };
}

describe('the verifier\'s bundle', () => {
  it('registers a passkey, lists it and revokes it, with nothing but Node and the file', async () => {
    const state = path.join(tempDir(), 'state');
    mkdirSync(state, { mode: 0o700 });
    const dir = installed(state);
    expect(await start(dir, 'keys').ended).toMatchObject({ code: 0, text: expect.stringMatching(/no passkey is registered\n$/) });
    const p = new Passkey();
    const e = start(dir, 'enrol', 'phone');
    const [, random] = await e.until(/^([\w-]{43})$/m);
    e.child.stdin.write(`${await p.enrols(random)}\n`);
    const [, number] = await e.until(/Type by hand (\d{4}),/);
    const shown = await fingerprint(p.spki);
    e.child.stdin.end(`${number} ${shown}\n`);
    expect(await e.ended).toMatchObject({ code: 0, text: expect.stringMatching(new RegExp(`registered as k1, fingerprint ${shown}\n$`)) });
    expect((await start(dir, 'keys').ended).text).toContain(`k1  ${shown}`);
    expect(await start(dir, 'revoke', 'k1').ended).toMatchObject({ code: 0 });
    expect((await start(dir, 'keys').ended).text).toContain('revoked');
  });

  it('is not given the state another process holds, and the state is free once that one ends', async () => {
    const r = new Rig();
    const dir = installed(r.dir);
    expect(await start(dir, 'resume-clock').ended).toMatchObject({ code: 1, text: expect.stringMatching(/the verifier holds its state/) });
    r.verifier.close();
    // The other way round: a process that holds it, asking, is killed; nothing is left locked.
    writeFileSync(path.join(r.dir, 'audit.jsonl'), '{"at":"2099-01-01T00:00:00.000Z","what":"arrival","status":"refused"}\n');
    const holder = start(dir, 'resume-clock');
    await holder.until(/Type yes/);
    expect(() => r.start()).toThrow(/another process holds/);
    holder.child.kill('SIGKILL');
    await holder.ended;
    r.start();
    expect(r.verifier.halt).toMatchObject({ code: 'clock' });
    r.verifier.close();
  });

  it('started, fetches with the token of its config, judges what it is given, and ends when it is told to', async () => {
    const state = tempDir(), tokenFile = path.join(tempDir(), 'token');
    writeFileSync(tokenFile, 'a'.repeat(64), { mode: 0o600 });
    const probe = createServer().listen(0, '127.0.0.1');
    await once(probe, 'listening');
    const { port } = probe.address() as AddressInfo;
    probe.close();
    const dir = installed(state, { server: `http://127.0.0.1:${port}`, tokenFile });
    const v = start(dir, 'start');
    await v.until(/ started, and writes nothing to the ledger: what is signed is only tried\n/);
    // The other side of the isolation test, as deploy/verifier/isolation-setup.sh runs it.
    writeFileSync(path.join(dir, 'verifier-isolation.mjs'), isolation);
    expect(await watch(spawn(process.execPath, ['verifier-isolation.mjs', 'verifier.mjs', 'config.json'], { cwd: dir })).ended)
      .toMatchObject({ code: 0, text: expect.stringMatching(/^registered k1, and signed cmd-\S+: tried\n$/) });
    const files = () => ['keys.json', 'nonces.jsonl', 'audit.jsonl'].map(f => readFileSync(path.join(state, f), 'utf8'));
    const held = files();
    expect(held[1]).toMatch(/"command":.*"status":"waiting".*\n.*"status":"tried"\}\n.*"delivered":true\}\n$/);
    // While it runs, what a session reads before writing is allowed.
    const { code, text } = await start(dir, 'status', '--json').ended;
    expect([code, JSON.parse(text)]).toMatchObject([0, { stands: 'ready', signed: 1, withdrawn: 0, commands: [{ status: 'tried' }] }]);
    v.child.kill('SIGTERM');
    expect(await v.ended).toMatchObject({ code: 0 });
    expect(files()).toEqual(held);
    // What install.sh reads of how it runs: writing was allowed once and is not now; and no command is taken.
    for (const [line, says] of [
      ['{"at":"2027-01-01T00:00:00.000Z","writes":true}', / started, and writes nothing to the ledger: what is signed waits\n/], ['x', / started, and takes no command \(files-damaged\): nonces\.jsonl, line \d+: /],
    ] as const) {
      appendFileSync(path.join(state, 'nonces.jsonl'), `${line}\n`);
      const again = start(dir, 'start');
      await again.until(says);
      again.child.kill('SIGTERM');
      await again.ended;
    }
  });

  it('koine/0.4/A02/T03, case 59: with a push.json beside its config it asks for the phones too, with the key made by `push-key`, and without one for commands alone', async () => {
    const state = tempDir(), tokenFile = path.join(tempDir(), 'token'), asked: { url?: string; authorization?: string; key?: string }[] = [];
    writeFileSync(tokenFile, 'a'.repeat(64), { mode: 0o600 });
    const site = createHttpServer((req, res) => {
      let text = '';
      req.on('data', x => (text += x)).on('end', () => {
        asked.push({ url: req.url, authorization: req.headers.authorization, key: JSON.parse(text).key });
        res.end(JSON.stringify(req.url === '/api/commands/next' ? { commands: [] } : { mark: 'x', questions: [], phones: [] }));
      });
    }).listen(0, '127.0.0.1');
    await once(site, 'listening');
    const dir = installed(state, { server: `http://127.0.0.1:${(site.address() as AddressInfo).port}`, tokenFile }), made = await start(dir, 'push-key').ended;
    expect(made).toMatchObject({ code: 0, text: expect.stringMatching(/^made: [\w-]{87}\n$/) });
    for (const isThere of [false, true]) {
      if (isThere) writeFileSync(path.join(dir, 'push.json'), '{}');
      asked.length = 0;
      const v = start(dir, 'start');
      await vi.waitFor(() => expect(new Set(asked.map(a => a.url)).size + asked.length).toBeGreaterThan(3), { timeout: 20_000 });
      v.child.kill('SIGTERM');
      expect(await v.ended).toMatchObject({ code: 0 });
      const pushes = asked.filter(a => a.url !== '/api/commands/next');
      expect(pushes.slice(0, 1)).toEqual(isThere ? [{ url: '/api/push/next', authorization: `Bearer ${'a'.repeat(64)}`, key: made.text.slice(6, -1) }] : []);
    }
    site.close();
  });

  it('koine/0.4/A02/T01 case 39: with a launcher it wants the ledger and the module that says who is at a socket, and starts without the launcher being there', async () => {
    const state = tempDir(), tokenFile = path.join(tempDir(), 'token'), none = path.join(tempDir(), 'none', 's');
    writeFileSync(tokenFile, 'a'.repeat(64), { mode: 0o600 });
    const site = { server: 'http://127.0.0.1:9', tokenFile, launcher: none };
    const dir = installed(state, { ...site, ledger: none });
    expect(await start(dir, 'start').ended).toMatchObject({ code: 1, text: expect.stringMatching(/^verifier: .*peercred\.node/) });
    copyFileSync(PEERCRED_PATH, path.join(dir, 'peercred.node'));
    chmodSync(path.join(dir, 'peercred.node'), 0o644);
    const v = start(dir, 'start');
    await v.until(/ started, and has what is accepted carried out\n/);
    v.child.kill('SIGTERM');
    expect(await v.ended).toMatchObject({ code: 0 });
    writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ state, ...site }));
    expect(await start(dir, 'start').ended).toMatchObject({ code: 1, text: 'verifier: there is a launcher and no ledger: what is carried out has to be in the ledger first\n' });
  });

  it('does not run on a config others may write, nor in a state directory others may read', async () => {
    const state = tempDir();
    const dir = installed(state);
    chmodSync(path.join(dir, 'config.json'), 0o666);
    expect(await start(dir, 'keys').ended).toMatchObject({ code: 1, text: expect.stringMatching(/group or others may write it/) });
    chmodSync(path.join(dir, 'config.json'), 0o644);
    chmodSync(state, 0o755);
    expect(await start(dir, 'keys').ended).toMatchObject({ code: 1, text: expect.stringMatching(/has mode 755, not 700/) });
  });
});

describe('in a terminal', () => {
  /** A command there, with what the clipboard and the fingers send it. */
  function keyed(e: ReturnType<typeof watch>) {
    const send = (text: string) => void e.child.stdin.write(text);
    /** As fingers do: a key once the one before it is seen, where it shows, so that no two are read together. */
    const type = async (text: string) => {
      for (const key of text.match(/\x1b\[.|[^]/g) ?? []) {
        const seen = e.writes();
        send(key);
        if (/^[ -~\r\x7f]$/.test(key)) await seen;
      }
    };
    return { ...e, send, type };
  }
  /** An enrolment that has given its random text. */
  async function enrolling() {
    const state = path.join(tempDir(), 'state');
    mkdirSync(state, { mode: 0o700 });
    const e = keyed(inTerminal(installed(state), 'enrol', 'phone'));
    const [, random] = await e.until(/^([\w-]{43})\r?$/m);
    await e.until(/it is not shown\): /);
    return { ...e, random, registered: () => existsSync(path.join(state, 'keys.json')) };
  }
  const pasted = (text: string) => `\x1b[200~${text}\x1b[201~`;
  // More than one read of a terminal gives, and a command at its end.
  const more = `\r${'\r'.repeat(10_000)}echo pasted this\r`;

  /** The command has ended with `code`: the terminal is as it was, the marks are off, and the shell has nothing to run. */
  async function leaves(e: ReturnType<typeof keyed>, code: number) {
    const [all] = await e.until(/exit \d+\r\n[\s\S]*ready\r\n/);
    expect(all).toMatch(new RegExp(`^exit ${code}\r`));
    expect(all).toMatch(/ icanon/);
    expect(all).toMatch(/ echo[ ;]/);
    e.send('\n');
    const { text } = await e.ended;
    expect(text).toMatch(/left:\[\]\r\n$/);
    expect(text.match(/\x1b\[\?2004[hl]/g)).toEqual(['\x1b[?2004h', '\x1b[?2004l']);
    return text;
  }

  it('case 24: registers with a pasted text, which is not shown, and a fingerprint typed by hand', async () => {
    const e = await enrolling();
    const p = new Passkey();
    const text = await p.enrols(e.random);
    e.send(`${pasted(text)}\r`);
    const [, number] = await e.until(/Type by hand (\d{4}),[^:]*: /);
    // With a slip put right, and keys that are no text.
    await e.type(`${number}x\x7f\x07 \x1b[A${(await fingerprint(p.spki)).match(/.{4}/g)!.join(' ')}\r`);
    const all = await leaves(e, 0);
    expect(all).toContain(`${text.length} characters received`);
    expect(all).not.toContain('clientDataJSON');
    expect(all).toContain(`registered as k1, fingerprint ${await fingerprint(p.spki)}`);
    expect(e.registered()).toBe(true);
  });

  it('case 24: more than one line pasted is refused, with the terminal\'s marks and without, and the rest does not reach the shell', async () => {
    // Marked; not marked; with an end mark of its own, which a terminal should have taken out.
    for (const how of [(text: string) => `${pasted(text + more)}\r`, (text: string) => text + more, (text: string) => pasted(`${text}\x1b[201~${more}`)]) {
      const e = await enrolling();
      e.send(how(await new Passkey().enrols(e.random)));
      expect(await leaves(e, 1)).toContain('more than one line was pasted: nothing was changed');
      expect(e.registered()).toBe(false);
    }
  });

  it('case 24: the fingerprint is not taken from the clipboard, and can still be typed after that', async () => {
    const e = await enrolling();
    const p = new Passkey();
    e.send(`${pasted(await p.enrols(e.random))}\r`);
    const [, number] = await e.until(/Type by hand (\d{4}),[^:]*: /);
    const print = await fingerprint(p.spki);
    // Marked; then not, as after a program has turned the marks off: the fingerprint alone, and the whole answer, also
    // with much between their characters that is not shown. At last a key that is a few bytes itself.
    const thin = (text: string, filler: string) => `${[...text].join(filler.repeat(400))}\r`;
    let asked = 1;
    for (const [typed, clipboard] of [
      [`${number} `, pasted(print + more)], [`${number} `, `${print}\r`], ['', `${number} ${print}\r`],
      ...['\u200b', '中', '\u{1f3fd}'].map(filler => [`${number} `, thin(print, filler)]), ['', thin(`${number} ${print}`, '\u200b')],
      [`${number} `, '\x1b[1;5C'],
    ]) {
      await e.type(typed!);
      e.send(clipboard!);
      asked += 1;
      await e.until(new RegExp(`(Type by hand[^]*){${asked}}: $`));
      expect(e.registered()).toBe(false);
    }
    await e.type(`${number} ${print}\r`);
    const all = await leaves(e, 0);
    // More often than there are tries: none was used up.
    expect(all.match(/that came all at once, as a paste does, and is not taken/g)).toHaveLength(8);
    expect(all).toContain('registered as k1');
  });

  it('case 24: a text longer than any the page gives is refused, and one longer than memory leaves nothing to the shell either', async () => {
    const e = await enrolling();
    e.send(`\x1b[200~${'\r'.repeat(2_000_000)}echo pasted this\r`);
    expect(await leaves(e, 1)).toContain('too long a text was pasted: nothing was changed');
    expect(e.registered()).toBe(false);
  });

  it('case 24: a paste with an end mark of its own has no tries', async () => {
    const e = await enrolling();
    const p = new Passkey(), print = await fingerprint(p.spki);
    e.send(`${pasted(await p.enrols(e.random))}\r`);
    const [, number] = await e.until(/Type by hand (\d{4}),[^:]*: /);
    const guesses = [1, 2, 3, 0].map(n => `${((Number(number) - 1000 + n) % 9000) + 1000} ${print}`);
    e.send(pasted(`\x1b[201~${guesses.join('\r')}\r`));
    await e.until(/is not taken: type it by hand/);
    // None of them was tried: the owner has his three.
    for (const _ of [1, 2, 3]) await e.type('no\r');
    const all = await leaves(e, 1);
    expect(all.match(/the answer does not begin with/g)).toHaveLength(3);
    expect(all).toContain('Nothing was registered.');
    expect(e.registered()).toBe(false);
  });

  it('koine/0.4/A02/T01 case 74: `recover`, with the ledger agent at its socket: broken off at the second passkey, gone on with from that one, and nothing at all where one end is no terminal', async () => {
    const a = await new AgentRig(new FakeServer()).start(), second = new Passkey(), r = new Rig(p => [p.key(), second.key('k2')]);
    try {
      r.real = a.ledger();
      r.start();
      // By the clock that the bundle has.
      r.now = Date.now();
      expect(await r.send(await r.command({ at: new Date(r.now).toISOString().replace(/\.\d+Z$/, 'Z') }))).toMatchObject({ status: 'accepted' });
      r.verifier.close();
      rmSync(path.join(r.dir, 'nonces.jsonl'));
      const at = installed(r.dir, { ledger: path.resolve(a.socket) }), files = () => readdirSync(r.dir).filter(f => !f.endsWith('lock')).sort();
      for (const shell of ['echo 1234 | "$@"; echo "exit $?"', '{ "$@"; echo "exit $?"; } | cat']) expect((await inShell(shell, at, 'recover').ended).text, shell).toMatch(/只能由你本人在终端窗口里做[^]*exit 1/);
      expect((await start(at, 'recover').ended).code).toBe(1);
      expect(files()).toEqual(['audit.jsonl', 'keys.json']);

      const recovers = async () => {
        const e = keyed(inTerminal(at, 'recover'));
        const [, number] = await e.until(/就手打 (\d{4})，再按回车：/);
        e.send(pasted(number!));
        await e.until(/is not taken: type it by hand/);
        await e.type(`${number}\r`);
        return e;
      };
      const first = await recovers();
      const [, yes] = await first.until(/k1（test）[^]*就手打 (keep \d{4})；不留，就手打 no：/);
      await first.type(`${yes}\r`);
      await first.until(/k2（test）[^]*不留，就手打 no：/);
      first.send('\x03');
      const again = `cd / && sudo -k -u ${userInfo().username} ${process.execPath} ${realpathSync(at)}/verifier.mjs --config ${path.resolve(at, 'config.json')} recover`;
      expect((await leaves(first, 1)).replaceAll('\r', '')).toContain(`恢复停在这里，还没有做完。再做一次，就从这一把接着问；做完之前，验签器不收命令。\n${again}\n`);
      expect(files()).toContain('recovering.json');

      const next = await recovers();
      await next.until(/第 2 把，共 2 把：k2（test）[^]*不留，就手打 no：/);
      await next.type('no\r');
      const all = await leaves(next, 0);
      expect([all.includes('k1（test）'), all.includes('留下 k1')]).toEqual([false, true]);
      expect(files()).toEqual(['audit.jsonl', 'audit.jsonl.before-1', 'keys.json', 'keys.json.before-1', 'nonces.jsonl']);
      expect(readKeys(r.dir)!.map(k => k.revoked === undefined)).toEqual([true, false]);
    } finally {
      r.verifier.close();
      a.close();
    }
  });

  it('gives the terminal back when it is broken off, in the middle of a paste too', async () => {
    for (const keys of ['\x03', `\x1b[200~{"id"\x03${more}`]) {
      const e = await enrolling();
      e.send(keys);
      expect(await leaves(e, 1)).toContain('broken off: nothing was changed');
    }
  });

  it('gives the terminal back when it is told to stop', async () => {
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
      const e = await enrolling();
      const [, shell] = await e.until(/^shell (\d+)/);
      process.kill(Number(execFileSync('pgrep', ['-P', shell!], { encoding: 'utf8' })), signal);
      expect(await leaves(e, 1)).toContain('stopped: nothing was changed');
    }
  });
});
