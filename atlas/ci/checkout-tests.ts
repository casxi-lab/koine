// The test files that read the checkout's progress/ and plans/ (koine/0.3/A04/T04 D2; ADR-0101 decision 13): a run
// whose change is all under those two directories skips the unit-test shards and the job vitest-checkout runs these
// files instead, unsharded. The list is checked in, `ci/checkout-tests.tsv`; `tests/ci/checkout-readers.test.ts`
// checks that every test file that reads there is in it. Run as a script it prints the files, one per line, for the
// job (`npx tsx ci/checkout-tests.ts`), or fails when the list does not read or names a file that is not there.

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { byCodePoint } from './test-shards.ts';

/** The list's file, relative to `atlas/`. */
export const CHECKOUT_TESTS = 'ci/checkout-tests.tsv';

const HEADER = 'file\treads';

/** One row: a test file (relative to `atlas/`, `/`-separated) and what it reads there (a summary, for people). */
export interface CheckoutTest {
  file: string;
  reads: string;
}

/**
 * Reads the list: the header `file<TAB>reads`, then one row per test file, its path relative to `atlas/` and what it
 * reads, in the paths' code point order; the last line ends with a newline. Another header, a row without exactly two
 * cells, a path that is not relative, an empty `reads`, a file listed twice or out of order, and a list without a row
 * throw, so the job fails rather than run some other set of files.
 */
export function parseCheckoutTests(text: string, name = CHECKOUT_TESTS): CheckoutTest[] {
  if (!text.endsWith('\n')) throw new Error(`${name}: the last line does not end with a newline`);
  const lines = text.slice(0, -1).split('\n');
  if (lines[0] !== HEADER) throw new Error(`${name}:1: the header is not ${JSON.stringify(HEADER)}`);
  if (lines.length === 1) throw new Error(`${name}: the list has no row`);
  const rows: CheckoutTest[] = [];
  for (const [i, line] of lines.slice(1).entries()) {
    const where = `${name}:${i + 2}`;
    const cells = line.split('\t');
    if (cells.length !== 2) throw new Error(`${where}: ${cells.length} cells, not 2`);
    const [file, reads] = cells as [string, string];
    const parts = file.split('/');
    if (file === '' || file.includes('\\') || parts.some(p => p === '' || p === '.' || p === '..')) {
      throw new Error(`${where}: not a relative /-separated path: ${JSON.stringify(file)}`);
    }
    if (reads.trim() === '') throw new Error(`${where}: reads is empty`);
    const before = rows.at(-1);
    if (before && before.file === file) throw new Error(`${where}: ${file} is listed twice`);
    if (before && byCodePoint(before.file, file) > 0) throw new Error(`${where}: ${file} is not in code point order after ${before.file}`);
    rows.push({ file, reads });
  }
  return rows;
}

/** The files of the list in `atlas`; throws when it does not read or a file is not there. */
export function checkoutTests(atlas: string): string[] {
  const rows = parseCheckoutTests(readFileSync(path.join(atlas, CHECKOUT_TESTS), 'utf8'));
  for (const { file } of rows) if (!existsSync(path.join(atlas, file))) throw new Error(`${CHECKOUT_TESTS}: ${file} does not exist`);
  return rows.map(r => r.file);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    for (const f of checkoutTests(fileURLToPath(new URL('..', import.meta.url)))) console.log(f);
  } catch (e) {
    console.error(`checkout-tests: ${(e as Error).message}`);
    process.exit(1);
  }
}
