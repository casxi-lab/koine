// Where a ledger fact is on the `ledger` branch (koine/0.3/A05/T02 D3; koine's docs/governance/metadata.md, 引用的写法
// “台账事实”): the line of an exported seq in its events file, and the parts of a pinned line reference. The extractor
// writes the events files and their seqs into the bundle (Core.ledger); the site links `台账#<seq>` and the source mark
// of a switched project's fact there.

import type { LedgerInfo } from './model.ts';

/** The events file and line of an exported seq (events files hold consecutive seqs, oldest first), or undefined. */
export function seqLine(files: LedgerInfo['files'], seq: number): { file: string; line: number } | undefined {
  const f = files.find(x => seq >= x.first && seq <= x.last);
  return f ? { file: f.file, line: seq - f.first + 1 } : undefined;
}

/** The seq of a `台账#<seq>` reference id. */
export function refSeq(id: string): number | undefined {
  const m = /^台账#(\d+)$/.exec(id);
  return m ? Number(m[1]) : undefined;
}

/** The parts of a pinned line reference id `<repository key>@<commit>:<path>:<line>` (shared/ids.ts scanRefs, kind ledger). */
export function refLine(id: string): { repo: string; commit: string; path: string; line: number } | undefined {
  const m = /^([a-z][a-z0-9-]*)@([0-9a-f]{7,40}):([^:]+):(\d+)$/.exec(id);
  return m ? { repo: m[1], commit: m[2], path: m[3], line: Number(m[4]) } : undefined;
}
