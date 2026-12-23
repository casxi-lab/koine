// The origin marks the join gives (Core.origins; koine/0.3/A02/T01 D4) of what is put together from several places, on
// records as committed and rows of a page in memory: a value has the mark of the reading that gave it, old when one of the
// values it is put together from is. An error in the leave taken would leave the default, which nothing else reports.

import { describe, expect, it } from 'vitest';
import type { Edge, Entity, PullRequest } from '../../shared/model.ts';
import { originReader } from '../../shared/origins.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import { OriginMarks } from '../../extractor/lib/origins.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { joinInput, type JoinCase } from '../lib/join-input.ts';

const A = 'koine/0.3/A02/T01', B = 'koine/0.3/A02/T02';
const RECORDS = 'progress/history/koine';
const front = (task: string, more = '') => `---\nkind: batch\ndate: 2026-12-08\ntask: ${task}\nbatch: 1\ncriteria_checked: [D1]\n${more}---\n\n本批勾选：D1\n\n# 批次记录\n`;
const headless = (task: string) => `# 批次记录：${task} 批 1\n\n日期：2026-12-08\n\n本批勾选：D1\n`;

/** The marks of the join of `c`, `edit` applied to its input first; koine switched at 0.3 unless `rows` says otherwise. */
function marked(c: JoinCase, edit: (input: JoinInput, old: OldReading) => void = () => undefined, rows = [{ project: 'koine', stage: '0.3', state: '台账' as const }]) {
  const old = new OldReading(rows), origins = new OriginMarks(), input: JoinInput = { ...joinInput(c), old, origins };
  edit(input, old);
  const { core } = join(input);
  const got = origins.origins(core, old);
  expect(got.diagnostics, 'every value has its mark').toEqual([]);
  const read = originReader(got.origins);
  const entity = (id: string) => core.entities.find(e => e.id === id)!;
  return { core, read, entity, of: (id: string, ...fields: string[]) => Object.fromEntries(fields.map(f => [f, read.of(entity(id).kind, id, f)])) };
}

describe('the origin marks of the join (koine/0.3/A02/T01 D4)', () => {
  it('what a task and its criteria have of a record without front matter is old, of one with it derived', () => {
    const { of } = marked({
      tasks: [{ id: A }, { id: B }],
      records: [{ path: `${RECORDS}/2026-12-08-a02-t01-batch1.md`, text: headless(A) }, { path: `${RECORDS}/2026-12-08-a02-t02-batch1.md`, text: front(B) }],
    }, undefined, []);
    expect(of(A, 'records', 'batches')).toEqual({ records: 'old', batches: 'old' });
    expect(of(B, 'records', 'batches')).toEqual({ records: 'derived', batches: 'derived' });
    expect([of(`${A}#D1`, 'checked'), of(`${B}#D1`, 'checked')]).toEqual([{ checked: 'old' }, { checked: 'derived' }]);
    expect([of(`${RECORDS}/2026-12-08-a02-t01-batch1.md`, 'task', 'day'), of(`${RECORDS}/2026-12-08-a02-t02-batch1.md`, 'task', 'day')]).toEqual([{ task: 'old', day: 'old' }, { task: 'field', day: 'field' }]);
  });

  it('the tasks of a koine PR merged before the switch are its title\'s (old), after it its records\' (derived)', () => {
    const run = (before: string[]) => marked({ tasks: [{ id: A }, { id: B }], records: [{ path: `${RECORDS}/2026-12-08-a02-t02-batch1.md`, text: front(B), pr: 8 }], prs: ['casxi-build#7'] }, input => {
      (input.timeline.part.entities.find(e => e.id === 'casxi-build#7') as PullRequest).tasks = [A];
      input.timeline.prPermits = new Map(before.map(id => [id, new OldReading().permit({ kind: 'pr', file: id })!]));
    });
    const { of, core } = run(['casxi-build#7']);
    expect(['casxi-build#7', 'casxi-build#8'].map(id => (core.entities.find(e => e.id === id) as PullRequest).tasks)).toEqual([[A], [B]]);
    expect([of('casxi-build#7', 'tasks'), of('casxi-build#8', 'tasks')]).toEqual([{ tasks: 'old' }, { tasks: 'derived' }]);
    // the PRs of a task: one that only its title gives is old, one that added its record is the record's, whenever it merged
    expect([of(A, 'prs'), of(B, 'prs')]).toEqual([{ prs: 'old' }, { prs: 'derived' }]);
    const both = run(['casxi-build#7', 'casxi-build#8']);
    expect([both.of('casxi-build#8', 'tasks'), both.of(B, 'prs')]).toEqual([{ tasks: 'old' }, { prs: 'derived' }]);
  });

  it('a finding on the page of a stage closed before the switch: the cells are the columns\', what its wording says is old, its state may be the export\'s', () => {
    const row = (id: string, more: Record<string, unknown>) => ({ id, src: { repo: 'casxi-build', path: 'progress/projects/koine-0.2.md', sha: '0'.repeat(40), line: 9 }, stateSource: 'column', sourceText: '批 1', day: '2026-11-20', assignees: [], ...more });
    const { of } = marked({ tasks: [{ id: A }], records: [], findings: ['DD-101', 'DD-102'] }, input => {
      const rows = [row('DD-101', { sameAs: ['DD-102'], rejectedBy: 'DD-102', transferredTo: 'DD-102' }), row('DD-102', { ledger: { seq: 7 } })];
      input.status.entities = input.status.entities.map(e => ({ ...e, ...rows.find(r => r.id === e.id) }) as unknown as Entity);
    });
    expect(of('DD-101', 'text', 'day', 'sourceText', 'state', 'ownerTasks', 'assignees')).toEqual({ text: 'column', day: 'column', sourceText: 'column', state: 'column', ownerTasks: 'column', assignees: 'column' });
    expect(of('DD-101', 'rejectedBy', 'sameAs', 'transferredTo')).toEqual({ rejectedBy: 'old', sameAs: 'old', transferredTo: 'old' });
    expect(of('DD-102', 'text', 'state', 'ownerTasks')).toEqual({ text: 'column', state: 'ledger', ownerTasks: 'ledger' });
  });

  it('a prerequisite of a table the old reading read is old, of the current table a column\'s', () => {
    const wait = (n: number): Edge => ({ from: `${A}#D${n}`, to: `${B}#D1`, kind: 'criterion-prereq', structured: true, src: { repo: 'casxi-build', path: 'plans/koine-0.3.md', sha: '0'.repeat(40), line: 20 + n } });
    const { read } = marked({ tasks: [{ id: A }, { id: B }], records: [] }, input => {
      input.plans.edges = [wait(1), wait(2)];
      input.plans.prereqPermits = new Map([['plans/koine-0.3.md:21', new OldReading().permit({ kind: 'plan', file: 'plans/koine-0.3.md' })!]]);
    });
    expect([read.edge(wait(1)), read.edge(wait(2))]).toEqual(['old', 'column']);
  });

  it('an ADR with front matter and one without: its fields and edges are the field\'s, or old', () => {
    const { of, read } = marked({
      tasks: [{ id: A }], records: [],
      adrs: [{ id: 'ADR-0901', delivers: [`${A}#D1`], frontMatter: { status: 'accepted' } as never }, { id: 'ADR-0902', delivers: [`${A}#D2`], fromFrontMatter: false }],
    });
    expect([of('ADR-0901', 'delivers', 'projects', 'status'), of('ADR-0902', 'delivers', 'projects', 'status')])
      .toEqual([{ delivers: 'field', projects: 'field', status: 'field' }, { delivers: 'old', projects: 'old', status: 'derived' }]);
    expect([read.edge({ kind: 'delivers', from: 'ADR-0901', to: `${A}#D1` }), read.edge({ kind: 'delivers', from: 'ADR-0902', to: `${A}#D2` })]).toEqual(['field', 'old']);
    // the ADRs of a task: one read without front matter makes the whole old
    expect(of(A, 'adrs', 'adrLinks')).toEqual({ adrs: 'old', adrLinks: 'old' });
  });
});
