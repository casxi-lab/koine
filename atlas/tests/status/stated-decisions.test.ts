// The owner decisions of the switched projects that no register holds (sources/stated-decisions.ts; koine/0.3/A02/T01 D3,
// change classes 21, 22 and 26): from the numbers taken out of koine's registers, and from the front matter of the record
// or the ADR that says so. The view, the file and the records are invented.

import { describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import { sourceRef } from '../../extractor/lib/context.ts';
import type { LedgerView } from '../../extractor/lib/ledger-view.ts';
import { CLEARED, statedDecisions } from '../../extractor/sources/stated-decisions.ts';
import '../lib/spec-setup.ts';

const at = (path: string, line?: number) => sourceRef('casxi-build', '0'.repeat(40), path, line);
/** koine switched at 0.3 and krepi at 0.1, their numbers up to 290 and 90 in use at the import; kosmo is not switched. */
const view = {
  switched: new Map([['koine', { project: 'koine', stage: '0.3', since: '0.3' }], ['krepi', { project: 'krepi', stage: '0.1', since: '0.1' }]]),
  group: { leases: { 'OD-D': { floor: 290, segments: [] }, 'OD-K': { floor: 90, segments: [] }, 'OD-S': { floor: 40, segments: [] } } },
} as unknown as LedgerView;
const HEADER = 'od\tpage\tdate\tanswer_file\tsha256\trow_sha256\trecorded_in';
const cleared = (...rows: string[][]) => `${[HEADER, ...rows.map(([od, page, date, recorded]) => [od, page, date, 'a.json', 'x', 'y', recorded].join('\t'))].join('\n')}\n`;
const ctx = (text?: string) => ({ snap: { readText: async (p: string) => (p === CLEARED ? text : undefined) }, src: at }) as unknown as Parameters<typeof statedDecisions>[0];
const record = (path: string, resolves: string[], o: object = {}) => ({ id: path, kind: 'record', fromFrontMatter: true, resolves, day: '2026-11-20', src: at(path), ...o }) as unknown as Entity;
const adr = (id: string, concludes: string[], o: object = {}) => ({ id, kind: 'adr', fromFrontMatter: true, concludes, day: '2026-11-05', src: at(`docs/decisions/${id}.md`), ...o }) as unknown as Entity;
const read = async (o: { text?: string; present?: string[]; records?: Entity[]; adrs?: Entity[]; view?: LedgerView }) =>
  statedDecisions(ctx(o.text), o.view ?? view, new Set(o.present ?? []), o.records ?? [], o.adrs ?? []);

describe('the decisions no register holds', () => {
  it('a number taken out of a register: its day, what records it and its line, for the stages that are the ledger\'s', async () => {
    const text = cleared(['OD-D240', 'koine-0.3', '2026-12-04', 'progress/history/koine/a.md#负责人的决定;docs/decisions/0079-koine-plan-page-columns.md'], ['OD-D27', 'koine-0.1', '2026-11-21', 'progress/history/koine/b.md'], ['OD-D241', 'koine-0.3', '2026-12-04', '-']);
    const got = await read({ text, present: ['OD-D241'] });
    // OD-D27's page is a stage closed before the switch, which lists it; OD-D241 has an entity
    expect(got).toEqual([{
      id: 'OD-D240', kind: 'owner-decision', title: 'OD-D240', project: 'koine', number: 'OD-D240', question: '', concerns: '', tasks: [], state: 'decided', present: false,
      stateSource: 'stated', decidedDay: '2026-12-04', decidedBy: ['progress/history/koine/a.md', 'ADR-0079'], src: at(CLEARED, 2),
    }]);
    expect(await read({})).toEqual([]);
  });

  it('a number the import found in use: the record that resolves it, else the ADR that concludes it', async () => {
    const records = [record('progress/history/krepi/2026-11-20-a.md', ['OD-K20', 'OD-K91']), record('progress/history/krepi/2026-11-22-b.md', ['OD-K20'], { day: '2026-11-22' })];
    const adrs = [adr('ADR-0020', ['OD-K12', 'OD-K20', 'OD-S08', 'OD-K13'])];
    const got = await read({ records, adrs, present: ['OD-K13'] });
    // OD-K91 is after the floor (the ledger's), OD-S08 of a project that is not switched, OD-K13 has an entity
    expect(got.map(d => [d.id, d.project, d.decidedDay, d.resolvedBy, d.src?.path, d.ledger])).toEqual([
      ['OD-K20', 'krepi', '2026-11-20', records.map(r => r.id), 'progress/history/krepi/2026-11-20-a.md', undefined],
      ['OD-K12', 'krepi', '2026-11-05', undefined, 'docs/decisions/ADR-0020.md', undefined],
    ]);
  });

  it('nothing from a body: a record or an ADR without front matter states none, nor does anything before the switch', async () => {
    const records = [record('progress/history/krepi/2026-11-20-a.md', ['OD-K20'], { fromFrontMatter: false })], adrs = [adr('ADR-0020', ['OD-K12'], { fromFrontMatter: false })];
    expect(await read({ records, adrs })).toEqual([]);
    expect(await read({ text: cleared(['OD-D240', 'koine-0.3', '2026-12-04', '-']), adrs: [adr('ADR-0020', ['OD-K12'])], view: { ...view, switched: new Map() } })).toEqual([]);
  });
});
