// A command run with a time limit, for the ledger's readings of git (DD-500): the reconciler's clone
// (reconcile/git.ts), the importer's and the plan's trees (import/tree.ts), the agent's main
// (agent/koine-main.ts), the export's clone (export/repo.ts) and the periodic review (review/review.ts).
//
// execFile's own `timeout` is not for them: at the limit it closes the command's output first and kills
// after. When other work held the main thread past the limit, a command that had long ended still has
// its output unread then; it is lost, and the callback is given an empty or a cut text with exit 0, as
// if that were the answer (nodejs/node#56430, closed as not planned).

import { execFile, type ChildProcess, type ExecFileException, type ExecFileOptions } from 'node:child_process';

/** How long the output may stay open after the limit's kill: what git itself started (ssh, under `fetch`) can hold it. */
const GRACE_MS = 5_000;

/**
 * execFile (texts as UTF-8) with a time limit that never gives a text cut short as an answer. At the limit the
 * command is only killed: one that had ended is read whole, one still running ends by SIGKILL, an error. What is
 * still open GRACE_MS later is closed: the read then fails, unless the command ended by itself and its stdout was
 * read to the end. The error says when the limit is why: in its message and, for the kill, ahead of the stderr.
 */
export function execWithin(
  limitMs: number, file: string, args: readonly string[], options: Pick<ExecFileOptions, 'env' | 'maxBuffer'>,
  done: (e: (Error & Pick<ExecFileException, 'code' | 'signal'>) | null, out: string, err: string) => void,
): ChildProcess {
  const passed = `its time limit of ${limitMs} ms passed`;
  let late = false;
  let cut = false;
  const child = execFile(file, args, { ...options, encoding: 'utf8', killSignal: 'SIGKILL' }, (e, out, err) => {
    clearTimeout(timer);
    // An exit code, 0 or another, is no answer without the whole output.
    if (cut && (e === null || typeof e.code === 'number')) return done(new Error(`its output was still open ${GRACE_MS} ms after ${passed}`), out, err);
    if (late && e?.signal === 'SIGKILL') {
      e.message = `${e.message.trimEnd()}\n${passed}`;
      return done(e, out, err.trim() === '' ? passed : `${passed}\n${err}`);
    }
    done(e, out, err);
  });
  let timer = setTimeout(() => {
    late = true;
    timer = setTimeout(() => {
      cut = child.stdout?.readableEnded !== true;
      child.stdout?.destroy();
      child.stderr?.destroy();
    }, GRACE_MS);
    child.kill('SIGKILL');
  }, limitMs);
  return child;
}
