// The front matter of a proposal (docs/governance/metadata.md, 提案: `task`, `batch`, `criteria`, `decided_by`)
// read into the proposal entity's `head` (koine/0.3/A02/T00 batch 3, inventory no 85–88 of
// progress/data/koine-0.3/a02-t00-inventory.tsv, 0.2's DD-168; extractor/sources/records.ts proposalHead). Each
// key is read only with its shape, else left out; the fields inferred from the 性质 bullet, and the ADRs that
// cite the proposal (decidedBy, the join's), stay as they were (D5). The CAS records (cas-*.md) have no such keys.

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseProposal, type ProposalDoc } from '../../extractor/sources/records.ts';

const ctx = parseCtx('f'.repeat(40));
/** A proposal with front matter `head` (after kind and status) whose 性质 names koine/0.3/G00/T00 批 1 for D2. */
function proposal(head: string[], file = 'koine-example.md'): ProposalDoc['proposal'] {
  const text = ['---', 'kind: proposal', 'status: decided', ...head, '---', '', '# 示例：比较提案', '',
    '- **性质**：`koine/0.3/G00/T00` 批 1 的比较提案，覆盖判据 D2。', ''].join('\n');
  return (parseProposal(`docs/proposals/${file}`, text, ctx).doc as ProposalDoc).proposal;
}
/** The fields inferred before batch 3 (the 性质 bullet). */
const INFERRED = { family: 'comparison', task: 'koine/0.3/G00/T00', tasks: ['koine/0.3/G00/T00'], batch: 1, criteria: ['D2'] };

describe('提案的头 (no 85–88)', () => {
  it('no 85: `task` read as a task id; a milestone id or other text is no task', () => {
    expect(proposal(['task: koine/0.3/G00/T01'])).toEqual({ ...INFERRED, head: { task: 'koine/0.3/G00/T01' } });
    for (const bad of ['task: koine/0.3/G00', 'task: G00/T01', 'task: [koine/0.3/G00/T01]', 'task: koine/0.3/G00/T1']) expect(proposal([bad])).toEqual(INFERRED);
    // The frozen System's task ids have no stage version (archive/docs/proposals/object-wait.md; batch 4).
    expect(proposal(['task: system/V06/T00'])).toEqual({ ...INFERRED, head: { task: 'system/V06/T00' } });
  });

  it('no 86: `batch` read as a whole number from 1; 0, text or a fraction is none', () => {
    expect(proposal(['task: koine/0.3/G00/T00', 'batch: 2'])).toEqual({ ...INFERRED, head: { task: 'koine/0.3/G00/T00', batch: 2 } });
    for (const bad of ['batch: 0', 'batch: "2"', 'batch: 1.5', 'batch: 批 2']) expect(proposal([bad])).toEqual(INFERRED);
  });

  it('no 87: `criteria` read as a list of criterion keys; a list with anything else, or a single key, is none', () => {
    expect(proposal(['task: koine/0.3/G00/T00', 'criteria: [D1, D3]'])).toEqual({ ...INFERRED, head: { task: 'koine/0.3/G00/T00', criteria: ['D1', 'D3'] } });
    for (const bad of ['criteria: [D1, 甲]', 'criteria: D1', 'criteria: []']) expect(proposal([bad])).toEqual(INFERRED);
  });

  it('no 88: `decided_by` read as a list of ADRs, beside the ADRs that cite it (the join\'s decidedBy, not set here)', () => {
    expect(proposal(['decided_by: [ADR-0078, ADR-0079]'])).toEqual({ ...INFERRED, head: { decidedBy: ['ADR-0078', 'ADR-0079'] } });
    for (const bad of ['decided_by: ADR-0078', 'decided_by: [0078]', 'decided_by: [ADR-78]']) expect(proposal([bad])).toEqual(INFERRED);
    // The CAS records are no proposals of the spec's front matter: their keys are not read.
    expect(proposal(['decided_by: [ADR-0078]'], 'cas-example.md')?.head).toBeUndefined();
  });
});
