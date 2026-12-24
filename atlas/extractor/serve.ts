// The resident generator (koine/0.4/A00/T02): one session (session.ts) that writes a bundle for each request, for a process
// that keeps it (deploy/atlas_pusher/resident.py). It reads what `npm run sync` without `--ref` reads, the ADR numbers of
// the ledger included, and writes the same bundle.
//
// A request is a line of JSON on standard input (Request), its answer a line of JSON on standard output (Answer), in the
// order asked. Each bundle goes to the directory the request names, which is emptied first and must be named `data`; it is
// whole when the answer comes. Between two requests the session gives back the memory it does not need (`rest`), and the log
// of each run goes to standard error, as does anything else that is printed.
//
// An answer without `ok` says that there is no bundle: `refused` when the review's result file does not read (`npm run sync`
// exits 2 for it) and nothing was lost, else the session starts over with the next request. The errors of the repositories
// (`npm run sync` exits 1 for them) come with the bundle, which is written all the same: the caller decides.
//
// The process ends when its input does, a run being made included, so none is left when its parent is gone.

import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';
import { isEntryPoint } from './lib/entry.ts';
import { errorLine, readReview } from './main.ts';
import { reportLines, restLines, Session, type MemoryUse, type RunReport } from './session.ts';
import { laTime } from './timeline.ts';

/** `out`: the directory of the bundle; `review`: the review's result file (`--ledger-review`); `last`: where the last bundle is now, when it was moved. */
export interface Request { out: string; review?: string; last?: string }

/** A bundle: how it was read (session.ts), the milliseconds of writing it, the errors, and the memory held before this run. */
export type Done = { ok: true; write: number; errors: string[]; rest?: MemoryUse } & RunReport;
export type Answer = Done | { ok: false; refused?: true; error: string; detail?: string };

/** Answer the requests on `input` until it ends. */
export async function serve(input: Readable, output: Writable, session = new Session(), env: NodeJS.ProcessEnv = process.env): Promise<void> {
  let rest: MemoryUse | undefined;
  const answer = async (line: string): Promise<Answer> => {
    try {
      const { out, review, last } = JSON.parse(line) as Request;
      if (typeof out !== 'string') throw new Error('a request names the directory `out`');
      if (last !== undefined) session.moved(last);
      if (review !== undefined) {
        try {
          readReview(review);
        } catch (e) {
          return { ok: false, refused: true, error: `the review's result ${review}: ${(e as Error).message}` };
        }
      }
      const generatedAt = laTime(Math.floor(Date.now() / 1000));
      const done = await session.run({ env, generatedAt, ...(review !== undefined ? { ledgerReview: review } : {}) });
      const t = performance.now();
      await session.write(out, done, generatedAt);
      const write = performance.now() - t;
      console.error([`${generatedAt} ${out}`, ...reportLines(done.report), `  write ${write.toFixed(0)} ms`].join('\n'));
      return { ok: true, ...done.report, write, errors: done.errors.map(errorLine), ...(rest ? { rest } : {}) };
    } catch (e) {
      const { message, stack } = e instanceof Error ? e : new Error(String(e));
      return { ok: false, error: message, ...(stack !== undefined ? { detail: stack } : {}) };
    }
  };
  try {
    for await (const line of createInterface({ input })) {
      const text = `${JSON.stringify(await answer(line))}\n`;
      await new Promise<void>((resolve, reject) => { output.write(text, e => (e ? reject(e) : resolve())); });
      // Only now: the caller does not wait for it.
      const held = await session.rest();
      rest = held.memory;
      console.error(restLines(held).join('\n'));
    }
  } finally {
    session.close();
  }
}

if (isEntryPoint(import.meta.url)) {
  console.log = console.error;   // standard output is for the answers
  process.stdin.on('end', () => process.exit());
  await serve(process.stdin, process.stdout);
}
