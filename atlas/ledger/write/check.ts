// The check `record new` makes of the one record it writes (koine/0.4/A05/T03 D1, DD-479; ADR-0074 decision 8, OD-D648):
// the extractor's checks of front matter (extractor/sources/front-matter.ts checkFrontMatter, a pure function of the texts
// it is given) on this record alone: the head's keys and values, the paths it names, the date and the file name's, the
// criteria line and the layout after the head, and the size. Nothing is extracted. Links, quotations, the gate (which alone
// judges the values of such keys as `reviews`, `result` and `budget_used`: extractor/record-gate.ts NEW_KEYS), the checks
// across records and the join are for CI's job `extractor` on the pull request.
//
// - Read beside the record: the stage plans (the tasks they define), the ADRs' paths, not their texts, and the paths git lists
//   in the worktree, tracked or not and not ignored, for those the head names: a data file just written need not be added to
//   the index first. The function's other inputs are left out, as they change nothing for a record not merged: the category
//   table places the four kinds of pages, and the tree a merged record's paths are judged in (OD-D254) is for a new one the
//   pull request's own.
// - Taken as true, since the record alone cannot tell it: that a placeholder of the head will hold a number (a stand-in of its
//   prefix is read in its place), and that the batch a plan change's `criteria_reopened` names checked those criteria.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseCtx } from '../../extractor/lib/context.ts';
import type { GitRepo } from '../../extractor/lib/git.ts';
import type { MetadataRules } from '../../extractor/lib/metadata.ts';
import { withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { checkFrontMatter } from '../../extractor/sources/front-matter.ts';
import { numberSubject } from '../../shared/ledger/guards.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { readHead } from '../reconcile/records.ts';
import { filled, type Placeholder } from './numbers.ts';

/** The worktree's metadata.md read: its rules and its table spec (record.ts rulesOf). */
export interface PageRules { rules: Readonly<MetadataRules>; table: TableSpec | undefined }

/** The errors of a record by itself, which refuse it, and what else is said of it (a size above 8 KiB). */
export interface RecordCheck { errors: Diagnostic[]; warnings: Diagnostic[] }

const PLAN = /^(?:plans\/[^/]+|archive\/plans\/archive\/system)\.md$/;
const ADR = /^docs\/decisions\/[^/]+\.md$/;

/** Check the record `text` as the file `file` of the worktree `git`; `unfilled`: its placeholders. */
export async function checkRecord(git: GitRepo, file: string, text: string, page: PageRules, unfilled: readonly Placeholder[]): Promise<RecordCheck> {
  const files = new Map<string, string>();
  const allPaths = new Set((await git.run(['-c', 'core.fsmonitor=false', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'])).split('\0').filter(Boolean));
  for (const p of allPaths) {
    const full = path.join(git.dir, p);
    if (ADR.test(p)) files.set(p, '');
    else if (PLAN.test(p) && existsSync(full)) files.set(p, readFileSync(full, 'utf8'));
  }
  // Stand-ins: numbers no prefix has reached, each its own (a list names nothing twice), an ADR's with a file.
  const numbers = new Map(unfilled.map((p, i) => [`${p.prefix}:${p.label}`, numberSubject(p.prefix, 9999 - i)]));
  for (const n of numbers.values()) if (n.startsWith('ADR-')) files.set(`docs/decisions/${n.slice('ADR-'.length)}-stand-in.md`, '');
  // A plan change's criteria_reopened is as record.ts keyValue shaped it.
  const head = readHead(text) ?? {};
  const reopened = (head.kind === 'plan-change' && head.criteria_reopened ? head.criteria_reopened : []) as { task: string; after_batch: number; criteria: string[] }[];
  for (const [i, e] of reopened.entries()) {
    files.set(`${path.posix.dirname(file)}/2000-01-01-stand-in-${i}.md`, `---\nkind: batch\ntask: ${e.task}\nbatch: ${e.after_batch}\ncriteria_checked: [${e.criteria.join(', ')}]\n---\n`);
  }
  files.set(file, filled(new Map([[file, text]]), numbers).get(file)!);
  allPaths.add(file);
  const found = withTableSpec(page.table, () => checkFrontMatter({ files, rules: page.rules, allPaths }, parseCtx('0'.repeat(40)))).filter(d => d.src?.path === file);
  return { errors: found.filter(d => d.level === 'error'), warnings: found.filter(d => d.level !== 'error') };
}
