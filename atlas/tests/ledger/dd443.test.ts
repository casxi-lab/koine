// DD-443: the old assertion of tests/ledger/import.test.ts (a limit of 0 ms, "no answer in 0 ms; killed"), as it was, with the
// main thread busy after the call, as on a loaded machine: from a callback of the timers phase the next thing the event loop does is
// to read what git gave, so git answers first and the read does not fail.
import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { catFile } from '../../ledger/import/tree.ts';
const nap = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const blob = execFileSync('git', ['rev-parse', 'HEAD:README.md'], { encoding: 'utf8' }).trim();
it.each(['now', 'from a timer'])('the old case, busy after the call (%s)', async when => {
  if (when !== 'now') await new Promise(r => setTimeout(r, 1));
  const read = catFile('.', [blob], 0);
  read.catch(() => undefined);
  await Promise.resolve();
  nap(1_000);
  await expect(read).rejects.toThrow(/no answer in 0 ms; killed/);
});
