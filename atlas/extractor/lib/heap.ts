// The memory of a process that stays (extractor/session.ts).
//
// V8 lets the heap grow until it nears its limit (some 4 GB on a machine with 16 GB), and what a collection frees stays
// with the process for the next allocations. So the limit of such a process is set where it is started
// (`--max-old-space-size`; it cannot be changed later), and `giveBack` is called when nobody waits.

import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

type Collect = (opts: { type: 'major'; execution: 'sync'; flavor: 'last-resort' }) => void;
let collect: Collect | undefined;

/** Collect all garbage and give the emptied pages back to the system: what V8 does before it runs out of memory. */
export function giveBack(): void {
  if (!collect) {
    // The function `--expose-gc` gives; it is in the contexts made after the flag is set.
    setFlagsFromString('--expose-gc');
    collect = runInNewContext('gc') as Collect;
  }
  collect({ type: 'major', execution: 'sync', flavor: 'last-resort' });
}
