// A command run with a time limit, for the ledger's readings of git (DD-500): the reconciler's clone
// (reconcile/git.ts), the importer's and the plan's trees (import/tree.ts, its `cat-file --batch` too: DD-511),
// the agent's main (agent/koine-main.ts), the export's clone (export/repo.ts) and the periodic review
// (review/review.ts).
//
// execFile's own `timeout` is not for them: at the limit it closes the command's output first and kills
// after. When other work held the main thread past the limit, a command that had long ended still has
// its output unread then; it is lost, and the callback is given an empty or a cut text with exit 0, as
// if that were the answer (nodejs/node#56430, closed as not planned).

import { execFile, type ChildProcess, type ExecFileException, type ExecFileOptions } from 'node:child_process';

/** How long the output may stay open after the limit's kill: what git itself started (ssh, under `fetch`) can hold it. */
const GRACE_MS = 5_000;

/** `input`: written to the command's stdin, which is then closed (absent: left open, as execFile leaves it). */
interface ExecOptions extends Pick<ExecFileOptions, 'env' | 'maxBuffer'> { input?: string }
type Done<Out> = (e: (Error & Pick<ExecFileException, 'code' | 'signal'>) | null, out: Out, err: string) => void;

/**
 * execFile with a time limit that never gives an output cut short as an answer: the stdout as UTF-8 text, or as it is
 * with `encoding: 'buffer'`. At the limit the command is only killed: one that had ended is read whole, one still
 * running ends by SIGKILL, an error. What is still open GRACE_MS later is closed: the read then fails, unless the
 * command ended by itself and its stdout was read to the end. The error says when the limit is why: in its message
 * and, for the kill, ahead of the stderr.
 */
export function execWithin(limitMs: number, file: string, args: readonly string[], options: ExecOptions & { encoding?: 'utf8' }, done: Done<string>): ChildProcess;
export function execWithin(limitMs: number, file: string, args: readonly string[], options: ExecOptions & { encoding: 'buffer' }, done: Done<Buffer>): ChildProcess;
export function execWithin(
  limitMs: number, file: string, args: readonly string[], { input, encoding = 'utf8', ...options }: ExecOptions & { encoding?: 'utf8' | 'buffer' },
  done: Done<string> | Done<Buffer>,
): ChildProcess {
  const passed = `its time limit of ${limitMs} ms passed`;
  let late = false;
  let cut = false;
  const answer = done as Done<string | Buffer>;
  const child = execFile(file, args, { ...options, encoding, killSignal: 'SIGKILL' }, (e, out, stderr) => {
    clearTimeout(timer);
    const err = String(stderr);
    // An exit code, 0 or another, is no answer without the whole output.
    if (cut && (e === null || typeof e.code === 'number')) return answer(new Error(`its output was still open ${GRACE_MS} ms after ${passed}`), out, err);
    if (late && e?.signal === 'SIGKILL') {
      e.message = `${e.message.trimEnd()}\n${passed}`;
      return answer(e, out, err.trim() === '' ? passed : `${passed}\n${err}`);
    }
    answer(e, out, err);
  });
  let timer = setTimeout(() => {
    late = true;
    // Decided after one more look at the output (setImmediate): with the main thread held again meanwhile, the end of
    // one that had ended is there and not read yet.
    timer = setTimeout(() => ((look: () => void) => look())(() => {
      cut = child.stdout?.readableEnded !== true;
      child.stdout?.destroy();
      child.stderr?.destroy();
    }), GRACE_MS);
    child.kill('SIGKILL');
  }, limitMs);
  if (input !== undefined) {
    child.stdin?.on('error', () => undefined); // a command that ended closes it: how it ended says why
    child.stdin?.end(input);
  }
  return child;
}
