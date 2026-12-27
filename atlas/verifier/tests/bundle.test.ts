// The verifier as installed (koine/0.4/A02/T00; design row 9): its bundle runs with Node and the one file, in a
// directory that holds nothing else, checks a passkey there with the package bundled into it, and is refused the
// state another process holds. And in a terminal (terminal.ts): what a paste can do there, and what is left behind.

import { type ChildProcessWithoutNullStreams, execFileSync, spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { fingerprint } from '../../shared/command/digest.ts';
import { Passkey } from './passkey.ts';
import { removeDirs, Rig, tempDir } from './rig.ts';

const BUNDLER = fileURLToPath(new URL('../../ledger/agent/bundle.mjs', import.meta.url));
let source: string;
beforeAll(() => {
  const out = path.join(tempDir(), 'verifier.mjs');
  execFileSync(process.execPath, [BUNDLER, '--verifier', out]);
  source = readFileSync(out, 'utf8');
});

const children: ChildProcessWithoutNullStreams[] = [];
afterEach(() => {
  children.splice(0).forEach(c => c.kill('SIGKILL'));
  removeDirs();
});

/** The bundle alone in a directory, and a config beside it for `state`. */
function installed(state: string) {
  const dir = tempDir();
  writeFileSync(path.join(dir, 'verifier.mjs'), source);
  writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ state }));
  return dir;
}

/** Start the bundle; `until` gives what it wrote once that matches, `ended` its exit status and all it wrote. */
const start = (dir: string, ...argv: string[]) => watch(spawn(process.execPath, ['verifier.mjs', '--config', path.join(dir, 'config.json'), ...argv], { cwd: dir, env: { PATH: '/usr/bin:/bin' } }));

// A shell that runs the bundle, says how it ended and how it left the terminal, and shows the next line it would run.
const SHELL = '"$@"; echo "exit $?"; stty -a; echo ready; IFS= read -r left; echo "left:[$left]"';
/** The same from that shell in a terminal of its own, made by Python: what the test writes is what the keys and the clipboard send. */
const inTerminal = (dir: string, ...argv: string[]) => watch(spawn('python3', ['-I', '-c', 'import pty, sys; pty.spawn(sys.argv[1:])', 'sh', '-c', SHELL, 'sh', process.execPath, 'verifier.mjs', '--config', path.join(dir, 'config.json'), ...argv], { cwd: dir }));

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
  const until = async (re: RegExp) => {
    for (;;) {
      const m = re.exec(text);
      if (m) return m;
      if (child.exitCode !== null) throw new Error(`it ended first: ${text}`);
      await new Promise<void>(r => waiting.push(r));
    }
  };
  return { child, ended, until };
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
  /** An enrolment that has given its random text. */
  async function enrolling() {
    const state = path.join(tempDir(), 'state');
    mkdirSync(state, { mode: 0o700 });
    const e = inTerminal(installed(state), 'enrol', 'phone');
    const [, random] = await e.until(/^([\w-]{43})\r?$/m);
    await e.until(/it is not shown\): /);
    return { ...e, random, type: (text: string) => void e.child.stdin.write(text), registered: () => existsSync(path.join(state, 'keys.json')) };
  }
  const pasted = (text: string) => `\x1b[200~${text}\x1b[201~`;
  // More than one read of a terminal gives, and a command at its end.
  const more = `\r${'\r'.repeat(20_000)}echo pasted this\r`;

  /** The command has ended with `code`: the terminal is as it was, the marks are off, and the shell has nothing to run. */
  async function leaves(e: Awaited<ReturnType<typeof enrolling>>, code: number) {
    const [all] = await e.until(/exit \d+\r\n[\s\S]*ready\r\n/);
    expect(all).toMatch(new RegExp(`^exit ${code}\r`));
    expect(all).toMatch(/ icanon/);
    expect(all).toMatch(/ echo[ ;]/);
    e.type('\n');
    const { text } = await e.ended;
    expect(text).toMatch(/left:\[\]\r\n$/);
    expect(text.match(/\x1b\[\?2004[hl]/g)).toEqual(['\x1b[?2004h', '\x1b[?2004l']);
    return text;
  }

  it('case 24: registers with a pasted text, which is not shown, and a fingerprint typed by hand', async () => {
    const e = await enrolling();
    const p = new Passkey();
    const text = await p.enrols(e.random);
    e.type(`${pasted(text)}\r`);
    const [, number] = await e.until(/Type by hand (\d{4}),[^:]*: /);
    e.type(`${number}x\x7f ${(await fingerprint(p.spki)).match(/.{4}/g)!.join(' ')}\r`);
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
      e.type(how(await new Passkey().enrols(e.random)));
      expect(await leaves(e, 1)).toContain('more than one line was pasted: nothing was changed');
      expect(e.registered()).toBe(false);
    }
  });

  it('case 24: the fingerprint is not taken from the clipboard, and can still be typed after that', async () => {
    const e = await enrolling();
    const p = new Passkey();
    e.type(`${pasted(await p.enrols(e.random))}\r`);
    const [, number] = await e.until(/Type by hand (\d{4}),[^:]*: /);
    e.type(`${number} ${pasted(await fingerprint(p.spki) + more)}`);
    await e.until(/that was pasted, and is not taken: type it by hand\r\nType by hand/);
    expect(e.registered()).toBe(false);
    e.type(`${number} ${await fingerprint(p.spki)}\r`);
    expect(await leaves(e, 0)).toContain('registered as k1');
  });

  it('case 24: a paste with an end mark of its own has no more tries than the owner', async () => {
    const e = await enrolling();
    const p = new Passkey(), print = await fingerprint(p.spki);
    e.type(`${pasted(await p.enrols(e.random))}\r`);
    const [, number] = await e.until(/Type by hand (\d{4}),[^:]*: /);
    const guesses = [1, 2, 3, 0].map(n => `${((Number(number) - 1000 + n) % 9000) + 1000} ${print}`);
    e.type(pasted(`\x1b[201~${guesses.join('\r')}\r`));
    expect(await leaves(e, 1)).toContain('Nothing was registered.');
    expect(e.registered()).toBe(false);
  });

  it('gives the terminal back when it is broken off, in the middle of a paste too', async () => {
    for (const keys of ['\x03', `\x1b[200~{"id"\x03${more}`]) {
      const e = await enrolling();
      e.type(keys);
      expect(await leaves(e, 1)).toContain('broken off: nothing was changed');
    }
  });
});
