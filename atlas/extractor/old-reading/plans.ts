// The old reading of a stage plan (old-reading/index.ts says when it may run): the criterion prerequisite table T06 without
// its 关系 column, as kyto 0.1 wrote it before its migration and kyma 0.1 in the archive still does, whose cells say in words
// which criterion a row waits on. Moved from sources/plans-stage.ts by koine/0.3/A02/T01 batch 4 with the function bodies
// unchanged; no rule is added here.

import type { Diagnostic, Edge, ProjectId } from '../../shared/model.ts';
import { parseWorkId, scanRefs, type Ref } from '../../shared/ids.ts';
import type { MdTable } from '../../parse/md.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { tableSpec } from '../lib/spec.ts';
import { cell, NONE, plain, splitTop, uniq } from '../sources/plans-util.ts';

const workRefs = (raw: string): Ref[] => scanRefs(raw).filter(r => r.kind === 'work');

/**
 * The kyto-style criterion prerequisite table `| 等待的判据 | 前提 | 未满足时 |`: cell 0 names the
 * waiting criterion ("（`kyto/0.1/E00/T00` D5）"), 前提 lists clauses separated by "；", each naming
 * one or more IDs and the criterion they refer to ("`X` 的 ADR（其 D4）", "`X`、`Y` 的 D4"). "同上"
 * repeats the row above.
 */
export function criterionPrereqTable(t: MdTable, project: ProjectId, path: string, ctx: ParseCtx, diags: Diagnostic[]): Edge[] {
  const out: Edge[] = [];
  let prev: { to: string; label: string }[] = [];
  let prevUnmet = '';
  const [waitCol, preCol, unmetCol] = [0, 1, 3].map(i => tableSpec()?.index('T06', i, t.headers) ?? -1);
  for (const row of t.rows) {
    const waitRaw = cell(row, waitCol);
    const preRaw = cell(row, preCol);
    // 未满足时 as written (T06; ADR-0079 decision 8), "同上" the row above's, as for 前提: a note, no fact read from it.
    const written = unmetCol === -1 ? '' : cell(row, unmetCol).trim();
    const unmet = plain(written) === '同上' ? prevUnmet : NONE.test(written) ? '' : written;
    prevUnmet = unmet;
    const waiting = criterionRefs(waitRaw)[0];
    if (!waiting) {
      diags.push(diag('warning', 'plan-prereq-row', `${path}: 等待的判据 names no criterion`, ctx.src(path, row.line)));
      continue;
    }
    let targets: { to: string; label: string }[];
    if (plain(preRaw) === '同上') targets = prev;
    else {
      targets = [];
      for (const clause of splitTop(preRaw, '；')) {
        const label = plain(clause);
        for (const to of criterionRefs(clause, true)) targets.push({ to, label });
      }
      prev = targets;
    }
    if (targets.length === 0) diags.push(diag('warning', 'plan-prereq-row', `${path}: 前提 of ${waiting} names no ID`, ctx.src(path, row.line)));
    for (const tg of targets) {
      const cross = parseWorkId(tg.to.split('#')[0])?.project !== project;
      out.push({
        from: waiting, to: tg.to, kind: 'criterion-prereq', structured: true,
        label: tg.label + (cross && !tg.label.includes('跨项目') ? '（跨项目）' : ''),
        src: ctx.src(path, row.line), ...(unmet ? { unmet } : {}),
      });
    }
  }
  return out;
}

/**
 * Criterion ids named in `raw`: each work ID followed by "Dn" (directly or via "（其 Dn）"), or, with
 * `shared`, all IDs of a clause taking the first "Dn" after the first ID ("`X`、`Y` 的 D4").
 */
function criterionRefs(raw: string, shared = false): string[] {
  const refs = workRefs(raw).filter(r => parseWorkId(r.id)?.isTask);
  if (refs.length === 0) return [];
  if (shared) {
    const d = /D(\d+)/.exec(raw.slice(refs[0].end));
    return uniq(refs.map(r => (d ? `${r.id}#D${d[1]}` : r.id)));
  }
  return uniq(refs.map(r => {
    const d = /^`?\s*(?:的 ADR（其 )?D(\d+)/.exec(raw.slice(r.end));
    return d ? `${r.id}#D${d[1]}` : r.id;
  }));
}
