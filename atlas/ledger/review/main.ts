// The periodic review as one command (koine/0.3/A05/T01 D4; ledger/review/review.ts says what it
// checks). The workflow .github/workflows/ledger-review.yml runs it every 6 hours on its checkout; the
// pusher runs it on its mirror of koine when `ledger` holds a new export, at most every 3 hours and beside
// its updates of the site, and hands the file it writes to the extractor (`npm run sync --
// --ledger-review <file>`), so its diagnostics reach /quality (OD-D279 question 4). Usage
// (atlas/README.md, Ledger, Periodic review):
//
//   npm run -s ledger:review -- --repo <koine clone> [--main <rev>] [--ledger <rev>] [--refs <file>]
//     [--since <commit>] [--out <file>]
//
// - --main: main (default refs/remotes/origin/main); --ledger: the export branch (default
//   refs/remotes/origin/ledger, which is no export when it does not resolve; a --ledger given that does
//   not resolve is a usage error).
// - --refs: the output of `git ls-remote` of the remote; default: `git ls-remote origin` in the clone.
// - --since: the import's commit, when the ledger names none (a ledger the import did not write).
// - --out: the result as JSON (the diagnostics and the summary), for the pusher.
// It prints one line per diagnostic (`<level>: <code>: <message> (<path>:<line>)`) and the summary as
// one JSON line. Exit codes: 0 no error diagnostic (warnings and infos do not fail it), 1 an error
// diagnostic, 2 usage, 3 the review could not run (git failed, say); 1 and 3 make the workflow fail.

import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { SPEC_GATE_FROM } from '../../extractor/spec-gate.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { gitIn, parseRemoteRefs, review, type RemoteRef } from './review.ts';

const USAGE = 'usage: npm run -s ledger:review -- --repo <koine clone> [--main <rev>] [--ledger <rev>] [--refs <file>] [--since <commit>] [--out <file>]';

/** One diagnostic as a log line, as ci-extract writes them. */
export function reviewLine(x: Diagnostic): string {
  const at = x.src ? ` (${x.src.path}${x.src.line ? `:${x.src.line}` : ''})` : '';
  return `${x.level}: ${x.code}: ${x.message}${at}`;
}

/** The command with `argv`; returns the exit code. */
export async function reviewMain(argv: readonly string[]): Promise<number> {
  let values: { repo?: string; main?: string; ledger?: string; refs?: string; since?: string; out?: string };
  try {
    ({ values } = parseArgs({
      args: [...argv], strict: true, allowPositionals: false,
      options: { repo: { type: 'string' }, main: { type: 'string' }, ledger: { type: 'string' }, refs: { type: 'string' }, since: { type: 'string' }, out: { type: 'string' } },
    }));
  } catch (e) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  if (!values.repo) {
    console.error(`--repo is missing\n${USAGE}`);
    return 2;
  }
  if (values.since !== undefined && !/^[0-9a-f]{40}$/.test(values.since)) {
    console.error(`--since ${values.since}: give the import's commit as 40 hex digits\n${USAGE}`);
    return 2;
  }
  const repo = path.resolve(values.repo);
  try {
    const resolve = async (rev: string) => {
      const r = await gitIn(repo, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`], [0, 1]);
      return r.code === 0 ? r.out.trim() : undefined;
    };
    const main = await resolve(values.main ?? 'refs/remotes/origin/main');
    if (main === undefined) {
      console.error(`ledger:review: main (${values.main ?? 'refs/remotes/origin/main'}) is not a commit of ${repo}`);
      return 3;
    }
    // The default is no export when it is not there; a --ledger given that does not resolve is a mistake (review 1, low 4).
    const ledger = await resolve(values.ledger ?? 'refs/remotes/origin/ledger');
    if (ledger === undefined && values.ledger !== undefined) {
      console.error(`--ledger ${values.ledger}: not a commit of ${repo}\n${USAGE}`);
      return 2;
    }
    let refs: RemoteRef[] | undefined;
    let refsError: string | undefined;
    try {
      refs = parseRemoteRefs(values.refs !== undefined ? readFileSync(values.refs, 'utf8') : (await gitIn(repo, ['ls-remote', 'origin'])).out);
    } catch (e) {
      refsError = (e as Error).message;
    }
    const started = Date.now();
    const r = await review({ repo, main, ...(ledger ? { ledger } : {}), ...(refs ? { refs } : { refsError }), ...(values.since ? { since: values.since } : {}), effectiveDay: SPEC_GATE_FROM });
    for (const x of r.diagnostics) console.log(reviewLine(x));
    const levels = { error: 0, warning: 0, info: 0 };
    for (const x of r.diagnostics) levels[x.level]++;
    const { diagnostics, ...summary } = r;
    const result = { ...summary, levels, ms: Date.now() - started };
    if (values.out) writeFileSync(values.out, `${JSON.stringify({ ...result, diagnostics }, null, 1)}\n`);
    console.log(JSON.stringify(result));
    return levels.error > 0 ? 1 : 0;
  } catch (e) {
    console.error(`ledger:review: ${(e as Error).message}`);
    return 3;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  reviewMain(process.argv.slice(2)).then(code => process.exit(code), e => {
    console.error(`ledger:review: ${(e as Error).message}`);
    process.exit(3);
  });
}
