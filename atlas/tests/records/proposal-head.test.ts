// The front matter of a proposal (docs/governance/metadata.md, 提案: `task`, `batch`, `criteria`, `decided_by`)
// are the proposal's (koine/0.3/A02/T01 D2; koine/0.3/A02/T00 inventory no 85–88 of
// progress/data/koine-0.3/a02-t00-inventory.tsv, 0.2's DD-168; extractor/sources/records.ts proposalHead). Each
// key is read only with its shape, else left out, and a key the head does not write is none: neither the 性质
// bullet nor an ADR that cites the proposal gives one. The CAS records (cas-*.md) have no such keys.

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
/** What a head without the four keys gives, whatever the 性质 bullet says. */
const NONE = { family: 'comparison', tasks: [], criteria: [] };
const T00 = 'koine/0.3/G00/T00', T01 = 'koine/0.3/G00/T01';

describe('提案的头 (no 85–88)', () => {
  it('no 85: `task` read as a task id; a milestone id or other text is no task', () => {
    expect(proposal([])).toEqual(NONE);
    expect(proposal([`task: ${T01}`])).toEqual({ ...NONE, task: T01, tasks: [T01] });
    for (const bad of ['task: koine/0.3/G00', 'task: G00/T01', 'task: [koine/0.3/G00/T01]', 'task: koine/0.3/G00/T1']) expect(proposal([bad])).toEqual(NONE);
    // The frozen System's task ids have no stage version (archive/docs/proposals/object-wait.md; batch 4).
    expect(proposal(['task: system/V06/T00'])).toEqual({ ...NONE, task: 'system/V06/T00', tasks: ['system/V06/T00'] });
  });

  it('no 86: `batch` read as a whole number from 1; 0, text or a fraction is none', () => {
    expect(proposal(['task: koine/0.3/G00/T00', 'batch: 2'])).toEqual({ ...NONE, task: T00, tasks: [T00], batch: 2 });
    for (const bad of ['batch: 0', 'batch: "2"', 'batch: 1.5', 'batch: 批 2']) expect(proposal([bad])).toEqual(NONE);
  });

  it('no 87: `criteria` read as a list of criterion keys; a list with anything else, or a single key, is none', () => {
    expect(proposal(['task: koine/0.3/G00/T00', 'criteria: [D1, D3]'])).toEqual({ ...NONE, task: T00, tasks: [T00], criteria: ['D1', 'D3'] });
    for (const bad of ['criteria: [D1, 甲]', 'criteria: D1', 'criteria: []']) expect(proposal([bad])).toEqual(NONE);
  });

  it('no 88: `decided_by` read as a list of ADRs', () => {
    expect(proposal(['decided_by: [ADR-0078, ADR-0079]'])).toEqual({ ...NONE, decidedBy: ['ADR-0078', 'ADR-0079'] });
    for (const bad of ['decided_by: ADR-0078', 'decided_by: [0078]', 'decided_by: [ADR-78]']) expect(proposal([bad])).toEqual(NONE);
    // The CAS records are no proposals of the spec's front matter: their keys are not read.
    expect(proposal(['decided_by: [ADR-0078]', `task: ${T00}`], 'cas-example.md')).toEqual({ ...NONE, family: 'cas-record' });
  });
});
