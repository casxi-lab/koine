// The `ledger` branch read again and again (ledger/export/branch.ts loadBranch as extractor/lib/ledger-view.ts calls it in a
// session; koine/0.4/A00/T02): the hashes are taken of the events files that have changed, and the chain is followed over
// all the events every time, so that what does not chain is refused whichever file it is in.

import { describe, expect, it } from 'vitest';
import { LeafMemory, remember, withMemory } from '../../extractor/lib/memory.ts';
import { eventHash } from '../../ledger/hash.ts';
import { BranchError, eventHashes, loadBranch, type Branch } from '../../ledger/export/branch.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { branchFiles, chain } from '../lib/ledger-branch.ts';

const TIP = 'a'.repeat(40);
const EVENTS = chain(Array.from({ length: 9 }, (_, i) => ({ type: 'note', project: 'koine', subject: `koine#${i}`, payload: { n: i } })));
/** The branch with `events`, three a day. */
const files = (events: readonly LedgerEvent[]): Map<string, string> => new Map(Object.entries({
  ...Object.fromEntries([0, 3, 6].flatMap(i => (i < events.length ? [[`events/2026-12-0${i + 1}.jsonl`, events.slice(i, i + 3).map(e => `${jcs(e)}\n`).join('')]] : []))),
  'HEAD.json': branchFiles(events, {})['HEAD.json'],
}));

/** One run of a session that reads the branch `at`, with the events files whose hashes were taken. */
async function read(memory: LeafMemory, at: ReadonlyMap<string, string>): Promise<{ branch: Branch; hashed: string[] }> {
  const hashed: string[] = [];
  const repo = {
    entries: () => Promise.resolve(new Map([...at.keys()].map(f => [f, { mode: '100644', type: 'blob', id: '' }]))),
    read: (_tip: string, file: string) => Promise.resolve(at.get(file)),
  };
  memory.start(0);
  try {
    const branch = await withMemory(memory, () => loadBranch(repo, TIP, (file, text) => remember('ledger-events', [file, text], () => {
      hashed.push(file);
      return eventHashes(file, text);
    }, true)));
    return { branch, hashed };
  } finally {
    memory.end();
  }
}

describe('the ledger branch in a session', () => {
  it('goes on: the hashes of the new events file only', async () => {
    const memory = new LeafMemory();
    const first = await read(memory, files(EVENTS.slice(0, 6)));
    expect(first.hashed).toEqual(['events/2026-12-01.jsonl', 'events/2026-12-04.jsonl']);
    // A day that is new, and the same day with another event: a file that has grown is another text.
    for (const n of [8, 9]) expect((await read(memory, files(EVENTS.slice(0, n)))).hashed).toEqual(['events/2026-12-07.jsonl']);
    const again = await read(memory, files(EVENTS));
    expect(again.hashed).toEqual([]);
    expect(again.branch).toEqual((await read(new LeafMemory(), files(EVENTS))).branch);
    expect(again.branch).toMatchObject({ events: EVENTS, head: { seq: 9, hash: EVENTS[8].hash }, lastDate: '2026-12-07' });
  });

  it('refuses what does not chain, in a file read before or a new one', async () => {
    const memory = new LeafMemory();
    await read(memory, files(EVENTS));
    const refused = async (events: readonly LedgerEvent[], why: RegExp) => {
      await expect(read(memory.fork(), files(events))).rejects.toThrow(BranchError);
      await expect(read(memory.fork(), files(events))).rejects.toThrow(why);
    };
    const changed = { ...EVENTS[1], payload: { n: 7 } };
    await refused(EVENTS.with(1, changed), /breaks at seq 2$/);
    // With a hash of its own the event after it does not follow, though that one's file and hash are as they were.
    const own = { ...EVENTS[2], payload: { n: 7 } };
    await refused(EVENTS.with(2, { ...own, hash: eventHash(own) } as LedgerEvent), /breaks at seq 4$/);
    await refused([...EVENTS.slice(0, 3), ...EVENTS.slice(4)], /breaks at seq 4$/);
    const spaced = files(EVENTS);
    spaced.set('events/2026-12-07.jsonl', spaced.get('events/2026-12-07.jsonl')!.replace(',', ', '));
    await expect(read(memory.fork(), spaced)).rejects.toThrow('events/2026-12-07.jsonl: line 1 is not its JCS text');
  });
});
