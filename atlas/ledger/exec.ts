// A command run with a time limit, for the ledger's readings of git (DD-500): the reconciler's clone
// (reconcile/git.ts), the importer's and the plan's trees (import/tree.ts, its `cat-file --batch` too: DD-511),
// the agent's main (agent/koine-main.ts), the export's clone (export/repo.ts) and the periodic review
// (review/review.ts).
//
// execFile's own `timeout` is not for them: at the limit it closes the command's output first and kills
// after. When other work held the main thread past the limit, a command that had long ended still has
// its output unread then; it is lost, and the callback is given an empty or a cut text with exit 0, as
// if that were the answer (nodejs/node#56430, closed as not planned).
//
// Nor is execFile itself: a git killed alone leaves what it started (the ssh of a `fetch`) running (DD-531), and only
// spawn takes `detached`, with which the command leads a process group of its own and the whole group is killed. Only
// the agent asks for that (`leadGroups`): no Ctrl-C and no signal to the group of this process reaches such a command,
// so this process has to end it when it ends itself. The commands of any other process (the writing tool, the periodic
// review, whose group the pusher kills) stay in the group of their caller, and the one killed at the limit is killed alone.

import { spawn, type ChildProcess, type ExecFileException, type ExecFileOptions } from 'node:child_process';

/** How long the output may stay open after the limit: what a git that ended by itself left running can hold it. */
const GRACE_MS = 5_000;

/** How long the groups get to end by themselves when this process ends. */
const LEAVE_MS = 1_000;

/** `input`: written to the command's stdin, which is then closed (absent: left open, as execFile leaves it). */
interface ExecOptions extends Pick<ExecFileOptions, 'env' | 'maxBuffer'> { input?: string }
type Failure = Error & Pick<ExecFileException, 'code' | 'signal'>;
type Done<Out> = (e: Failure | null, out: Out, err: string) => void;

/** Whether each command from now on leads a group of its own (`leadGroups`). */
let leading = false;

/** The commands that run now and lead a group. */
const running = new Set<ChildProcess>();

/**
 * Signal a command, and when it leads a group all it started that is still in it (0: only whether anything is there);
 * false when nothing got it. Never once the command is known to have ended: its id may be another process's by then.
 */
function signalTo(child: ChildProcess, signal: NodeJS.Signals | 0): boolean {
  if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) return false;
  try {
    return process.kill(running.has(child) ? -child.pid : child.pid, signal);
  } catch {
    return false; // ended, and not known here yet
  }
}

/**
 * End the groups still running, without a turn of the event loop: SIGTERM first, on which git takes its lock files away
 * (one left in the agent's clone fails every fetch after it), then SIGKILL to what is still there.
 */
function endGroups(): void {
  for (const c of running) signalTo(c, 'SIGTERM');
  const from = performance.now();
  while ([...running].some(c => signalTo(c, 0)) && performance.now() - from < LEAVE_MS) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
  for (const c of running) signalTo(c, 'SIGKILL');
  running.clear();
}

/**
 * From here on, each command of this process leads a process group of its own, and none of the groups outlives the
 * process, unless that is killed by SIGKILL. At one of these signals, the groups end and then the process does, by the
 * same signal, as it would without this. A process with a handler of its own is left to it: it says whether and when the
 * process ends, and the groups end with it (`exit`).
 */
export function leadGroups(): void {
  if (leading) return;
  leading = true;
  process.on('exit', endGroups);
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT'] as const) {
    const end = () => {
      if (process.listeners(signal).some(l => l !== end)) return;
      endGroups();
      process.off(signal, end);
      process.kill(process.pid, signal);
    };
    process.prependListener(signal, end); // before a handler of theirs that runs once: it is still in the list then
  }
}

/**
 * execFile with a time limit that never gives an output cut short as an answer: the stdout as UTF-8 text, or as it is
 * with `encoding: 'buffer'`. At the limit the command is only killed, with its group when it leads one: one that had
 * ended is read whole, and what it left running is not touched; one still running ends by SIGKILL, an error.
 * What is still open GRACE_MS later is closed: the read then fails, unless the command ended by itself and its stdout was
 * read to the end. The error says when the limit is why: in its message and, for the kill, ahead of the stderr.
 */
export function execWithin(limitMs: number, file: string, args: readonly string[], options: ExecOptions & { encoding?: 'utf8' }, done: Done<string>): ChildProcess;
export function execWithin(limitMs: number, file: string, args: readonly string[], options: ExecOptions & { encoding: 'buffer' }, done: Done<Buffer>): ChildProcess;
export function execWithin(
  limitMs: number, file: string, args: readonly string[], { input, encoding = 'utf8', env, maxBuffer = 1 << 20 }: ExecOptions & { encoding?: 'utf8' | 'buffer' },
  done: Done<string> | Done<Buffer>,
): ChildProcess {
  const passed = `its time limit of ${limitMs} ms passed`;
  let killed = false;
  let cut = false;
  /** Why there is no answer, whatever the exit: the command did not start, or wrote more than `maxBuffer`. */
  let failed: Failure | undefined;
  let ended = false;
  const answer = done as Done<string | Buffer>;
  const child = spawn(file, args, { env, detached: leading });
  if (leading) {
    running.add(child);
    child.on('exit', () => running.delete(child));
  }

  const close = () => {
    child.stdout?.destroy();
    child.stderr?.destroy();
  };
  const read = (name: 'stdout' | 'stderr'): Buffer[] => {
    const chunks: Buffer[] = [];
    let size = 0;
    child[name]?.on('data', (chunk: Buffer) => {
      if (size > maxBuffer) return;
      chunks.push(chunk.subarray(0, maxBuffer - size));
      size += chunk.length;
      if (size <= maxBuffer) return;
      failed ??= Object.assign(new RangeError(`${name} maxBuffer length exceeded`), { code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' });
      close();
      signalTo(child, 'SIGKILL');
    });
    return chunks;
  };
  const [stdout, stderr] = [read('stdout'), read('stderr')];

  const end = (code: number | null, signal: NodeJS.Signals | null) => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    running.delete(child);
    const err = Buffer.concat(stderr).toString('utf8');
    const out = encoding === 'buffer' ? Buffer.concat(stdout) : Buffer.concat(stdout).toString('utf8');
    if (failed) return answer(failed, out, err);
    // An exit code, 0 or another, is no answer without the whole output, nor when the kill came just after it: what the
    // command had started may have been writing still.
    if (killed) [code, signal] = [null, 'SIGKILL'];
    if (cut && code !== null) return answer(new Error(`its output was still open ${GRACE_MS} ms after ${passed}`), out, err);
    if (code === 0) return answer(null, out, err);
    const why = `Command failed: ${[file, ...args].join(' ')}\n${err}`;
    const e: Failure = Object.assign(new Error(killed ? `${why.trimEnd()}\n${passed}` : why), { code: code ?? undefined, signal: signal ?? undefined });
    answer(e, out, !killed ? err : err.trim() === '' ? passed : `${passed}\n${err}`);
  };
  child.on('close', end);
  child.on('error', e => {
    failed = e;
    close();
    end(null, null);
  });

  let timer = setTimeout(() => {
    // Both decided after one more look (setImmediate): with the main thread held meanwhile, that a command has ended, and
    // the end of its output, are there and not read yet.
    timer = setTimeout(() => setImmediate(() => {
      cut = child.stdout?.readableEnded !== true;
      close();
    }), GRACE_MS);
    setImmediate(() => (killed = signalTo(child, 'SIGKILL')));
  }, limitMs);
  if (input !== undefined) {
    child.stdin?.on('error', () => undefined); // a command that ended closes it: how it ended says why
    child.stdin?.end(input);
  }
  return child;
}
