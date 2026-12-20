// The single record of an S task (koine's docs/governance/metadata.md, 单份记录; ADR-0083; templates/single-record.md) as
// the extractor, the gate, the slice, the writing tool and the ledger's guards read it, from its YAML head, its file
// name and the headings of its two parts, never from what its prose says (共用判据 AT; ADR-0074 decisions 4 and 8):
//
// - The two parts: the section 冻结 (`## 冻结`, from its heading to the next heading of the same or a higher level) is
//   the start part; the rest (the YAML head, the criteria line, the title and the second section on) the close part.
//   metadata.md's 体量 counts the two apart (ADR-0083 decision 17).
// - The two stages (ADR-0083 decision 8, which leaves to the implementing task how the gate tells them apart; settled
//   here, koine/0.3/A03/T00 batch 2): a single record is in its draft stage while its head holds none of the keys of
//   the close side that the kind table requires (`frozen`, `batch`, `criteria_checked`, `closes`): the template writes
//   them when the record is completed after the implementation merged (“补完判据行、关闭一侧的键……头里写 frozen”),
//   and `record new --freeze` writes the start side only. In the draft stage the gate judges the start side only; once
//   one of them is there, the record is judged whole, `frozen` and the close side's required keys too, and compared
//   with the commit `frozen` names. The draft flag of the pull request is not read: it is no fact of git, CI runs no
//   check when it changes, and the gate gives the same reading in CI, in a working tree and in the writing tool's
//   readback. CI's merge queue and main judge every single record the commit adds or changes as complete
//   (ci/main.ts, `singleDraftGate`).
// - The file name ends `-single.md` (metadata.md 单份记录, 日期与文件名; it is not renamed from the freeze to the merge),
//   and a start record converted from one keeps the name and changes the ending to `-start.md` (ADR-0083 decision 9).
//   The ledger holds no record's kind: a start claim proposed on a path ending `-single.md` is a single record's
//   (koine/0.3/A03/T00 batch 2, inventory no 31 and 36).
// - The effective day (SINGLE_FROM, batch 3, inventory no 37): the writing tool and the gate read it (the gate by the
//   kind `single` or the ending `-single.md`); the ledger agent's guards and the reconciler tell a single record by its
//   path alone and do not read it, so before the day a start proposed past the tool may open batch 1, and a start record
//   converted from its record may merge, the reconciler judging its dependencies only: the review sees to both (README,
//   The writing tool, Known limits).

import type { Day } from './model.ts';

const encoder = new TextEncoder();
const bytes = (s: string) => encoder.encode(s).length;

/**
 * The effective day of S05, the single record (ADR-0083 decisions 13 and 20; metadata.md 单份记录): the day after the day
 * (America/Los_Angeles) koine/0.3/A03/T00's last `atlas/` pull request merges, batch 3's (inventory no 37). Written
 * before the merge as the day after the expected merge day, and changed in the same pull request before it merges when
 * the merge falls on another day; a plan change that adds an `atlas/` pull request moves it to that one (the precedent
 * of SPEC_GATE_FROM, progress/history/koine/2026-12-05-a00-t02-start.md, 生效日由最后一个 PR 定). Read by the writing
 * tool (`record new single`, and `start` and `submit` on a single record's path) and by the gate
 * (`spec-record-single-early`, extractor/record-gate.ts); not by the ledger agent's guards and the reconciler.
 */
export const SINGLE_FROM: Day = '2026-12-21';

/** The heading of the single record's start part (templates/single-record.md). */
export const FREEZE_HEADING = '## 冻结';

/** The first heading of the single record's second section (templates/single-record.md), written when it is completed. */
export const SECOND_HEADING = '## 本批的改动';

/** The keys of the start side that are not changed from `frozen` on (ADR-0083 decision 3; metadata.md 单份记录). */
export const START_SIDE_KEYS = ['baseline', 'denominators', 'context', 'absorbs', 'rejects', 'defers'] as const;

/** The keys of the close side the kind table (T22) requires of a single record, which completing it writes. */
export const CLOSE_SIDE_REQUIRED = ['frozen', 'batch', 'criteria_checked', 'closes'] as const;

/** The file name's ending of a single record. */
const SINGLE_END = /-single\.md$/;

/** Whether a head is a single record's in its draft stage: none of CLOSE_SIDE_REQUIRED written. */
export function draftStage(head: Readonly<Record<string, unknown>> | undefined): boolean {
  return head?.kind === 'single' && CLOSE_SIDE_REQUIRED.every(k => head[k] === undefined);
}

/** Whether a path's file name ends `-single.md`, a single record's ending (the writing tool's `start`, ledger/write/record.ts). */
export function singleEnding(path: string): boolean {
  return SINGLE_END.test(path);
}

/** Whether a record path is a single record's by its file name (`progress/history/<dir>/<date>-<slug>-single.md`). */
export function singlePath(path: string): boolean {
  return /^progress\/history\/[^/]+\/[0-9]{4}-[0-9]{2}-[0-9]{2}-[^/]+-single\.md$/.test(path);
}

/** Whether `path` names a single record in the same history directory as `startPath` (a start record of the same task). */
export function sameDirectory(path: string, startPath: string): boolean {
  const dir = (p: string) => p.split('/').slice(0, 3).join('/');
  return SINGLE_END.test(path) && dir(path) === dir(startPath);
}

/** The lines of `text` from the line `heading` to the next heading of the same or a higher level: [first, end) as indices, or undefined. */
export function sectionLines(text: string, heading: string): { first: number; end: number; lines: string[] } | undefined {
  const lines = text.split('\n');
  const first = lines.indexOf(heading);
  if (first === -1) return undefined;
  const depth = /^#+/.exec(heading)![0].length;
  let end = first + 1;
  while (end < lines.length && !new RegExp(`^#{1,${depth}} `).test(lines[end])) end++;
  return { first, end, lines };
}

/** The text of the section `heading` of `text` (its heading line to the next heading of the same or a higher level), or undefined. */
export function sectionOf(text: string, heading: string): string | undefined {
  const s = sectionLines(text, heading);
  return s ? s.lines.slice(s.first, s.end).join('\n') : undefined;
}

/**
 * The bytes (UTF-8) of a single record's two parts (ADR-0083 decision 17): the section 冻结 and the rest, the YAML head,
 * the criteria line and the other headings included; undefined when it has no section 冻结. Each line counts with its
 * newline, so the two add up to the file's size.
 */
export function partSizes(text: string): { frozen: number; rest: number } | undefined {
  const s = sectionLines(text, FREEZE_HEADING);
  if (!s) return undefined;
  const all = bytes(text);
  const part = s.lines.slice(s.first, s.end).join('\n');
  // The section's lines with their newlines (the last line of the file has none when the file does not end in one).
  const frozen = bytes(part) + (s.end < s.lines.length ? 1 : 0);
  return { frozen, rest: all - frozen };
}
