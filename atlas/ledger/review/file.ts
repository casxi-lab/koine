// The review's result file (`npm run -s ledger:review -- --out <file>`) as the extractor reads it
// (`npm run sync -- --ledger-review <file>`; koine/0.3/A05/T01 D4, inventory row 63, OD-D279 question 4):
// the pusher hands it over, and its diagnostics go into the bundle as they are, so /quality shows
// them. Of the `diagnostics` list each has a level, a code of the ledger (`ledger-…`), a message, and
// optionally where (a repository key, a path, a commit and a line). Of the review's summary only what it
// read is taken (reviewSource: main, the export and its seq, for the bundle's Core.ledgerReview), so that
// /quality names the export the review stands on, an older one than the bundle's as a rule (0.3's DD-506).

import type { Diagnostic, LedgerReview } from '../../shared/model.ts';

const LEVELS = new Set(['error', 'warning', 'info']);
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The diagnostics of a review's result file; throws, saying why, when the file does not have that form. */
export function reviewDiagnostics(text: string, repoKeys: readonly string[]): Diagnostic[] {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new Error('it is not JSON');
  }
  if (!isObj(v) || !Array.isArray(v.diagnostics)) throw new Error('it has no diagnostics list');
  return v.diagnostics.map((x, i) => {
    const at = `diagnostic ${i + 1}`;
    if (!isObj(x)) throw new Error(`${at} is not an object`);
    if (typeof x.level !== 'string' || !LEVELS.has(x.level)) throw new Error(`${at}: level is not error, warning or info`);
    if (typeof x.code !== 'string' || !/^ledger-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.code)) throw new Error(`${at}: code is not a code of the ledger (ledger-…)`);
    if (typeof x.message !== 'string' || x.message === '') throw new Error(`${at}: message is not a text`);
    const d: Diagnostic = { level: x.level as Diagnostic['level'], code: x.code, message: x.message };
    if (x.src !== undefined) {
      const s = x.src;
      if (!isObj(s) || typeof s.repo !== 'string' || !repoKeys.includes(s.repo) || typeof s.path !== 'string' || s.path === ''
        || typeof s.sha !== 'string' || !/^[0-9a-f]{40}$/.test(s.sha) || (s.line !== undefined && !(Number.isInteger(s.line) && (s.line as number) >= 1))) {
        throw new Error(`${at}: src is not a repository key, a path, a commit and optionally a line`);
      }
      d.src = { repo: s.repo, path: s.path, sha: s.sha, ...(s.line !== undefined ? { line: s.line as number } : {}) };
    }
    return d;
  });
}

/**
 * What the review of a result file read, by its summary (ledger/review/main.ts), or by the file the pusher writes for a review
 * that did not run to its end: such a file has the key `failed`, whatever its value (the exit code, null without one), and
 * its `ledger` may be null (no export). A field missing or of another form is left out: the diagnostics are what the file must have.
 */
export function reviewSource(text: string): LedgerReview {
  const v: unknown = JSON.parse(text);
  if (!isObj(v)) return {};
  const commit = (x: unknown) => (typeof x === 'string' && /^[0-9a-f]{40}$/.test(x) ? x : undefined);
  const main = commit(v.main), ledger = commit(v.ledger);
  return {
    ...(main ? { main } : {}),
    ...(ledger ? { ledger } : {}),
    // 0: the branch did not load, or main's ledger spec did not build (review.ts), so the review read no event of it.
    ...(ledger && Number.isInteger(v.seq) && (v.seq as number) > 0 ? { seq: v.seq as number } : {}),
    ...(Object.hasOwn(v, 'failed') ? { failed: true as const } : {}),
  };
}
