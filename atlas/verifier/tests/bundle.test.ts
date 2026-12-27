// The verifier as installed (koine/0.4/A02/T00; design row 9): its bundle runs with Node and the one file, in a
// directory that holds nothing else, checks a passkey there with the package bundled into it, and is refused the
// state another process holds.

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
function start(dir: string, ...argv: string[]) {
  const child = spawn(process.execPath, ['verifier.mjs', '--config', path.join(dir, 'config.json'), ...argv], { cwd: dir, env: { PATH: '/usr/bin:/bin' } });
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
    const [, shown, yes] = await e.until(/fingerprint: ([0-9a-f]{16})\n[^"]*"(yes \d{4})"/);
    expect(shown).toBe(await fingerprint(p.spki));
    e.child.stdin.end(`${yes}\n`);
    expect(await e.ended).toMatchObject({ code: 0, text: expect.stringMatching(/registered as k1\n$/) });
    expect((await start(dir, 'keys').ended).text).toContain(`k1  ${shown}`);
    expect(await start(dir, 'revoke', 'k1').ended).toMatchObject({ code: 0 });
    expect((await start(dir, 'keys').ended).text).toContain('revoked');
  });

  it('case 24: a "yes" pasted with the text does not register it', async () => {
    const state = path.join(tempDir(), 'state');
    mkdirSync(state, { mode: 0o700 });
    const e = start(installed(state), 'enrol', 'phone');
    const [, random] = await e.until(/^([\w-]{43})$/m);
    e.child.stdin.end(`${await new Passkey().enrols(random)}\nyes\nyes 1234\n`);
    expect(await e.ended).toMatchObject({ code: 1, text: expect.stringMatching(/fingerprint: [0-9a-f]{16}\n[\s\S]*Nothing was registered\.\n$/) });
    expect(existsSync(path.join(state, 'keys.json'))).toBe(false);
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
