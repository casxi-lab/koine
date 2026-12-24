// ledger/exec.ts, through every reading of git that runs under it (DD-500, DD-511): a git that ended while the main
// thread was held past the time limit is read whole, never empty or cut with exit 0 (nodejs/node#56430, seen in
// the agent's hourly check on 2026-12-23), and one that does not end, or whose child keeps its output open, is an
// error soon after the limit. In a process that leads a group for each git (`leadGroups`, the agent), one that is
// killed leaves nothing it started, nor does the process when it ends while its git runs (DD-531; the agent itself in
// agent-process.test.ts); each case is run without it and with it. The git is a stand-in, a shell script; what comes first is told by files and by the
// process's state, not by a time.

import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { KoineMain } from '../../ledger/agent/koine-main.ts';
import * as exec from '../../ledger/exec.ts';
import { LedgerRepo } from '../../ledger/export/repo.ts';
import { catFile, readGit } from '../../ledger/import/tree.ts';
import { CliGit } from '../../ledger/reconcile/git.ts';
import { gitIn } from '../../ledger/review/review.ts';

const LIMIT_MS = 500;
const C = 'c'.repeat(40);
const dirs: string[] = [];

/** Whether the process whose id the file holds has ended (its parent may not know yet); undefined while the file does not hold one. */
function ended(file: string): boolean | undefined {
  const pid = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (!/^\d+\n$/.test(pid)) return undefined;
  const stat = spawnSync('ps', ['-o', 'stat=', '-p', pid.trim()], { encoding: 'utf8' }).stdout.trim();
  return stat === '' || stat.startsWith('Z');
}

/** Whether it holds, waited for 30 seconds at most. */
async function until(holds: () => boolean): Promise<boolean> {
  for (const from = performance.now(); performance.now() - from < 30_000;) {
    if (holds()) return true;
    await new Promise(resolve => { setTimeout(resolve, 20); });
  }
  return false;
}

/** Which of the stand-in and its child have not ended, waited for. */
const left = async (at: (name: string) => string): Promise<string[]> => {
  const gone = await Promise.all(['pid', 'child'].map(f => until(() => ended(at(f)) === true)));
  return ['pid', 'child'].filter((_, i) => !gone[i]);
};

afterEach(() => {
  for (const d of dirs.splice(0)) {
    for (const f of ['pid', 'child'].map(n => path.join(d, n))) if (ended(f) === false) process.kill(Number(readFileSync(f, 'utf8')), 'SIGKILL');
    rmSync(d, { recursive: true, force: true });
  }
});

/** A stand-in for git, in a directory of its own (`$d`), where it writes its process id first. */
function standIn(body: string): { git: string; at: (name: string) => string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'exec-'));
  dirs.push(dir);
  const at = (name: string) => path.join(dir, name);
  writeFileSync(at('git'), `#!/bin/sh\nd='${dir}'\necho $$ > "$d/pid"\n${body}\n`);
  chmodSync(at('git'), 0o755);
  return { git: at('git'), at };
}

/** Hold the main thread for `ms`, as other synchronous work does. */
const nap = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Hold it until `there`: the time limit of a reading started before cannot come first. */
function holdUntil(there: () => boolean): void {
  const from = performance.now();
  while (!there()) {
    if (performance.now() - from > 30_000) throw new Error('the stand-in did not get there');
    nap(10);
  }
}

/** Hold it until the stand-in has ended and `ms` have passed. */
function hold(pid: string, ms: number): void {
  const from = performance.now();
  holdUntil(() => ended(pid) === true);
  while (performance.now() - from <= ms) nap(10);
}

/** Start `f` with the stand-in as the `git` of the PATH, for the readings that take no other. */
function onPath<T>(git: string, f: () => T): T {
  const before = process.env.PATH;
  process.env.PATH = `${path.dirname(git)}${path.delimiter}${before}`;
  try {
    return f();
  } finally {
    process.env.PATH = before;
  }
}

/** A stand-in that waits for what it started, which holds its output. */
const FETCH = 'sleep 120 &\necho $! > "$d/child"\nwait';

/** A stand-in that gives the line C and ends; to `cat-file --batch`, as the text of the one name asked for. */
const ANSWER = `case "$*" in *--batch) printf '${C} blob ${C.length}\\n';; esac\nprintf '${C}\\n'`;

/** Each reading, with one command: the first line git gives. */
const HEAD = ['rev-parse', 'origin/main'];
const READINGS: [string, (git: string, ms: number) => Promise<string>][] = [
  ['the reconciler', (git, ms) => new CliGit('.', git, ms).head()],
  ['the importer', (git, ms) => onPath(git, () => readGit('.', HEAD, [0], ms)).then(r => r.out.trim())],
  ['the agent\'s main', (git, ms) => new KoineMain('.', git, ms).head()],
  ['the export', (git, ms) => new LedgerRepo('.', { git, timeoutMs: ms, identity: { name: 'x', email: 'x@example.invalid' } }).run(HEAD).then(r => r.out.trim())],
  ['the review', (git, ms) => onPath(git, () => gitIn('.', HEAD, [0], ms)).then(r => r.out.trim())],
  ['the importer\'s cat-file', (git, ms) => onPath(git, () => catFile('.', [C], ms)).then(t => t.get(C)!.trim())],
];

describe.each([['in the group of its caller', false], ['leading a group (the agent)', true]])('a git %s', (_where, led) => {
  // for good, in this file's process: the cases without come first
  beforeAll(() => { if (led) exec.leadGroups?.(); });

  describe('that ended while the main thread was held past the time limit', () => {
    it.each(READINGS)('%s reads it whole', async (_name, read) => {
      const s = standIn(ANSWER);
      const line = read(s.git, LIMIT_MS);
      hold(s.at('pid'), LIMIT_MS);
      expect(await line).toBe(C);
    });

    it('is read whole when the thread is held again at the limit, past the time its output may stay open, before any of it was read', async () => {
      const s = standIn(ANSWER);
      const line = new CliGit('.', s.git, LIMIT_MS).head();
      // comes due with the limit, right after it: the time the output may stay open passes with no turn that reads
      setTimeout(() => nap(5_200), LIMIT_MS);
      hold(s.at('pid'), LIMIT_MS);
      expect(await line).toBe(C);
    });

    it('is read whole when a part was read before', async () => {
      const s = standIn(`printf '${C.slice(0, 7)}'\n: > "$d/part"\nwhile [ ! -e "$d/go" ]; do sleep 0.01; done\nprintf '${C.slice(7)}\\n'`);
      // the limit comes when the case says so, not while the part is written and read; the hold is for execFile's own, which is not faked
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const line = new CliGit('.', s.git, 3_000).head();
        const turn = () => new Promise<void>(resolve => { setImmediate(resolve); });
        while (!existsSync(s.at('part'))) await turn();
        await turn(); // the event loop reads the part between two turns
        await turn();
        writeFileSync(s.at('go'), '');
        hold(s.at('pid'), 3_000);
        vi.advanceTimersByTime(3_000);
        expect(await line).toBe(C);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('that has not ended at the time limit, or whose output has not', () => {
    it('is killed, and the error says that the limit passed', async () => {
      const s = standIn(`printf '${C}\\n'\nexec sleep 60`);
      const r = await Promise.allSettled(READINGS.map(([, read]) => read(s.git, LIMIT_MS)));
      const passed = `its time limit of ${LIMIT_MS} ms passed`;
      const killed = `GitReadError: git rev-parse origin/main: killed (SIGKILL): ${passed}`;
      expect(r.map(x => (x.status === 'rejected' ? String(x.reason) : x.value))).toEqual([
        killed,
        killed,
        `Error: git rev-parse: Command failed: ${s.git} -C . -c http.lowSpeedLimit=1000 -c http.lowSpeedTime=30 rev-parse origin/main\n${passed}`,
        `RepoGitError: git rev-parse: killed (SIGKILL): ${passed}`,
        `Error: git rev-parse: Command failed: git -C . rev-parse origin/main\n${passed}`,
        `GitReadError: git cat-file --batch: killed (SIGKILL): ${passed}`,
      ]);
      expect(r.slice(0, 2)).toMatchObject([{ reason: { code: 'killed (SIGKILL)' } }, { reason: { code: 'killed (SIGKILL)' } }]);
    });

    it(`is killed${led ? ' with' : ', and does not wait for,'} its own child that holds the output (ssh, under fetch)${led ? ' (DD-531)' : ''}`, async () => {
      const r = await Promise.all(READINGS.map(async ([name, read]) => {
        const s = standIn(FETCH);
        const answer = read(s.git, LIMIT_MS).then(() => 'read', String);
        holdUntil(() => ended(s.at('child')) !== undefined);
        const why = await answer;
        return { name, failed: /killed \(SIGKILL\)|Command failed/.test(why), left: led ? await left(s.at) : ended(s.at('child')) === false ? ['child'] : [] };
      }));
      expect(r).toEqual(READINGS.map(([name]) => ({ name, failed: true, left: led ? [] : ['child'] })));
    });

    it('is not killed when it ended before the limit, nor is what it left running (git\'s own maintenance), the main thread held then or not', async () => {
      const s = standIn(`printf '${C}\\n'\nsleep 120 >/dev/null 2>&1 &\necho $! > "$d/child"`);
      const line = new CliGit('.', s.git, LIMIT_MS).head();
      hold(s.at('pid'), LIMIT_MS);
      expect([await line, ended(s.at('child'))]).toEqual([C, false]);
    });

    it('is no answer with any exit code while its child holds its stdout; with its stdout read to the end, it is', async () => {
      /** What `f` reads of a stand-in that ends with `code` before the limit; its child's stdout goes to `output`. */
      const read = (output: string, code: number, f: (git: string) => Promise<string>) => {
        const s = standIn(`printf '${C}\\n'\nsleep 120 ${output} &\necho $! > "$d/child"\nexit ${code}`);
        const answer = f(s.git).catch(String);
        hold(s.at('pid'), 0);
        return answer;
      };
      const whole = (git: string) => onPath(git, () => readGit('.', HEAD, [0, 1], LIMIT_MS)).then(x => `exit ${x.code}: ${x.out.trim()}`);
      const open = `GitReadError: git rev-parse origin/main: its output was still open 5000 ms after its time limit of ${LIMIT_MS} ms passed`;
      expect(await Promise.all([
        read('', 0, whole), read('', 1, whole), read('', 0, git => READINGS[3][1](git, LIMIT_MS)), read('>/dev/null', 0, whole),
      ])).toEqual([open, open, open.replace('GitReadError: git rev-parse origin/main', 'RepoGitError: git rev-parse'), `exit 0: ${C}`]);
    });

    it('fails at once by SIGKILL when it writes more than maxBuffer', async () => {
      const s = standIn('trap \'\' TERM\nprintf \'more than ten\'\nexec sleep 60');
      const r = await new Promise(resolve => {
        const child = exec.execWithin(30_000, s.git, [], { maxBuffer: 10 }, (e, out) => resolve({ code: e?.code, out, signal: child.signalCode }));
      });
      expect(r).toEqual({ code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER', out: 'more than ', signal: 'SIGKILL' });
    });
  });
});

describe('a process that ends while its git runs', () => {
  const EXEC = fileURLToPath(new URL('../../ledger/exec.ts', import.meta.url));

  /**
   * A process that runs the stand-in FETCH under execWithin, leading its group, `more` its other lines: how it ended
   * after `end` (none: by itself), and what is left.
   */
  async function run(end?: (p: ChildProcess) => void, more = '', lead = 'leadGroups?.();'): Promise<{ how: number | NodeJS.Signals | null; left: string[] }> {
    const s = standIn(FETCH);
    const script = `const { execWithin, leadGroups } = await import(process.argv[1]);\n${lead}\nexecWithin(600_000, process.argv[2], [], {}, () => undefined);\n${more}`;
    const p = spawn(process.execPath, ['--input-type=module', '-e', script, EXEC, s.git, s.at('child')], { stdio: 'ignore', detached: true });
    const how = new Promise<number | NodeJS.Signals | null>(resolve => { p.on('exit', (code, by) => resolve(code ?? by)); });
    try {
      expect(await until(() => ended(s.at('child')) !== undefined)).toBe(true);
      end?.(p);
      return { how: await how, left: await left(s.at) };
    } finally {
      p.kill('SIGKILL');
    }
  }

  it.each(['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT'] as const)('leaves neither it nor what it started, when it leads a group, at %s, which ends the process as it would without a git (DD-531)', async signal => {
    expect(await run(p => p.kill(signal))).toEqual({ how: signal, left: [] });
  });

  it('nor when it exits by itself (an error not caught, say)', async () => {
    const there = "import { existsSync } from 'node:fs';\nsetInterval(() => { if (existsSync(process.argv[3])) process.exit(3); }, 10);";
    expect(await run(undefined, there)).toEqual({ how: 3, left: [] });
  });

  it('nor with a handler of its own for the signal, which says when the process ends', async () => {
    expect(await run(p => p.kill('SIGTERM'), "process.once('SIGTERM', () => setTimeout(() => process.exit(7), 200));")).toEqual({ how: 7, left: [] });
  });

  it('kept: without a group of its own the git is in that of the process, where a signal to the whole group reaches it (the pusher\'s kill of the review, a Ctrl-C)', async () => {
    expect(await run(p => process.kill(-p.pid!, 'SIGKILL'), '', '')).toEqual({ how: 'SIGKILL', left: [] });
  });
});
