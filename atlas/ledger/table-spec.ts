// The table spec of a metadata.md text, parsed once for a text (koine/0.4/A00/T00 D6). A parse of koine's page takes a good
// part of a second, during which the agent answers nobody, and the same text was parsed three times at each reading of
// main (agent/koine-main.ts) and once more for each commit whose plan is read (plan.ts): the hourly self-check
// goes through every commit since the import. Few of them change the page, and what the parse gives is never written to.

import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec, type TableSpec } from '../extractor/lib/spec.ts';

/** The texts kept: main's, and those the reconciler and the self-check read beside it. */
const KEEP = 8;
const kept = new Map<string, TableSpec>();

/** Throws when the text has no `## 表类型`. The commit is only named in the diagnostics, which no caller here reads. */
export function tableSpecOf(metadata: string, commit = '0'.repeat(40)): TableSpec {
  let spec = kept.get(metadata);
  if (spec === undefined) {
    spec = parseTableSpec(metadata, parseCtx(commit)).spec;
    if (!spec) throw new Error('metadata.md gives no table spec');
  }
  kept.delete(metadata); // the last one asked for goes last
  kept.set(metadata, spec);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value!);
  return spec;
}
