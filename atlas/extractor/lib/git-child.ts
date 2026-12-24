// The process that starts the git commands of a session (extractor/session.ts, lib/git.ts `GitRepo.keep`).
//
// To start a process the system copies the page tables of the one that starts it, which stands still meanwhile: some
// 25 ms from a process of 3 GB, and a run asks some 35 commands (the refs, the tags and the configured URL of every
// repository, which can change at any time, and what the new commits hold). So a session has one small Node process,
// started once, that starts them: it reads a request a line and answers with what the command wrote and its exit code.
// The commands are the same, each run anew; a request this process does not answer is the caller's to run itself.

import { spawn, type ChildProcess } from 'node:child_process';
import type { Readable, Writable } from 'node:stream';

/** A command to run: its working directory (absolute), its arguments and what it reads. */
interface Request { id: number; dir: string; args: string[]; input?: string }

/** What a command gave; `code` is null when it could not be started, and `err` then says why. */
export interface Ran { code: number | null; out: Buffer; err: Buffer }

/** The process: requests as JSON lines on its input; for each, when it ends, a JSON line and the bytes it announces. */
const PROGRAM = `
const { spawn } = require('node:child_process');
let rest = '';
process.stdin.setEncoding('utf8').on('data', chunk => {
  const lines = (rest + chunk).split('\\n');
  rest = lines.pop();
  for (const line of lines) {
    const { id, dir, args, input } = JSON.parse(line);
    const out = [], err = [];
    let done = false;
    const answer = (code, o, e) => {
      if (done) return;
      done = true;
      process.stdout.write(JSON.stringify({ id, code, out: o.length, err: e.length }) + '\\n');
      process.stdout.write(o);
      process.stdout.write(e);
    };
    const child = spawn('git', args, { cwd: dir, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    child.on('error', e => answer(null, Buffer.alloc(0), Buffer.from(e.message)));
    child.on('close', code => answer(code, Buffer.concat(out), Buffer.concat(err)));
    child.stdout.on('data', b => out.push(b));
    child.stderr.on('data', b => err.push(b));
    if (child.stdin) child.stdin.on('error', () => {}).end(input);
  }
});
`;

/** Let `child` keep the event loop alive, or not: only while an answer is awaited, so that no process waits for it to end. */
export function holdLoop(child: ChildProcess, hold: boolean): void {
  for (const x of [child, child.stdin, child.stdout, child.stderr] as unknown as ({ ref?: () => void; unref?: () => void } | null)[]) {
    if (hold) x?.ref?.();
    else x?.unref?.();
  }
}

export class GitChild {
  private child?: ChildProcess;
  private readonly waiting = new Map<number, (ran: Ran | undefined) => void>();
  private id = 0;
  private chunks: Buffer[] = [];
  private size = 0;
  private header?: { id: number; code: number | null; out: number; err: number };

  /** `env`: the environment of the commands. */
  constructor(private readonly env: NodeJS.ProcessEnv) {}

  /** Run `git` with `args`; undefined when the process ended before it answered. */
  run(dir: string, args: string[], input?: string): Promise<Ran | undefined> {
    const child = this.child ?? this.start();
    return new Promise(resolve => {
      const request: Request = { id: ++this.id, dir, args, ...(input !== undefined ? { input } : {}) };
      if (this.waiting.size === 0) holdLoop(child, true);
      this.waiting.set(request.id, resolve);
      (child.stdin as Writable).write(`${JSON.stringify(request)}\n`);
    });
  }

  private start(): ChildProcess {
    const child = spawn(process.execPath, ['--input-type=commonjs', '-e', PROGRAM], { env: { ...this.env, NODE_OPTIONS: '' }, stdio: ['pipe', 'pipe', 'ignore'] });
    this.child = child;
    this.chunks = [];
    this.size = 0;
    this.header = undefined;
    const end = () => {
      if (this.child !== child) return;
      this.child = undefined;
      const left = [...this.waiting.values()];
      this.waiting.clear();
      for (const resolve of left) resolve(undefined);
    };
    child.on('error', end);
    child.on('exit', end);
    (child.stdin as Writable).on('error', () => { /* reported through 'exit' */ });
    (child.stdout as Readable).on('data', (chunk: Buffer) => {
      if (this.child === child) this.onData(child, chunk);
    });
    holdLoop(child, false);
    return child;
  }

  private onData(child: ChildProcess, chunk: Buffer): void {
    this.chunks.push(chunk);
    this.size += chunk.length;
    for (;;) {
      if (!this.header) {
        // The chunks before the last were found to hold no line break.
        if (!this.chunks.at(-1)?.includes(10)) return;
        const all = this.take();
        const nl = all.indexOf(10);
        this.header = JSON.parse(all.toString('utf8', 0, nl)) as NonNullable<GitChild['header']>;
        this.put(all.subarray(nl + 1));
      }
      const { id, code, out, err } = this.header;
      if (this.size < out + err) return;
      const all = this.take();
      this.header = undefined;
      this.put(all.subarray(out + err));
      const resolve = this.waiting.get(id);
      this.waiting.delete(id);
      if (this.waiting.size === 0) holdLoop(child, false);
      resolve?.({ code, out: all.subarray(0, out), err: all.subarray(out, out + err) });
    }
  }

  /** The bytes not read yet, as one buffer. */
  private take(): Buffer {
    const all = this.chunks.length === 1 ? this.chunks[0] : Buffer.concat(this.chunks);
    this.chunks = [];
    this.size = 0;
    return all;
  }

  private put(rest: Buffer): void {
    if (rest.length === 0) return;
    this.chunks = [rest];
    this.size = rest.length;
  }
}
