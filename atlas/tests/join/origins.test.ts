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
    const { of, entity } = marked({
      tasks: [{ id: A }, { id: B }],
      records: [{ path: `${RECORDS}/2026-12-08-a02-t01-batch1.md`, text: headless(A) }, { path: `${RECORDS}/2026-12-08-a02-t02-batch1.md`, text: front(B) }],
    }, undefined, []);
    expect(of(A, 'records', 'batches')).toEqual({ records: 'old', batches: 'old' });
    // no project switched: the active slots are computed from the wording of the page
    expect([entity(A), of(A, 'active', 'activeComputed')]).toMatchObject([{ active: true, activeComputed: true }, { active: 'old', activeComputed: 'old' }]);
    expect(of(B, 'records', 'batches')).toEqual({ records: 'derived', batches: 'derived' });
    expect([of(`${A}#D1`, 'checked'), of(`${B}#D1`, 'checked')]).toEqual([{ checked: 'old' }, { checked: 'derived' }]);
    expect([of(`${RECORDS}/2026-12-08-a02-t01-batch1.md`, 'task', 'day'), of(`${RECORDS}/2026-12-08-a02-t02-batch1.md`, 'task', 'day')]).toEqual([{ task: 'old', day: 'old' }, { task: 'field', day: 'field' }]);
  });

  it('what is found in the text of a record is computed, not a field of its front matter; old without front matter', () => {
    const cites = '\n见 ADR-0901、krepi#42。\n', a = `${RECORDS}/2026-12-08-a02-t01-batch1.md`, b = `${RECORDS}/2026-12-08-a02-t02-batch1.md`;
    const { of, entity } = marked({ tasks: [{ id: A }, { id: B }], records: [{ path: a, text: `本批勾选：D1\n\n${headless(A)}${cites}` }, { path: b, text: front(B) + cites }], prs: ['krepi#42'], adrs: [{ id: 'ADR-0901' }] }, undefined, []);
    const fields = ['criteriaLine', 'mentionedPrs', 'citedAdrs'];
    expect([a, b].map(id => fields.map(f => (entity(id) as unknown as Record<string, unknown>)[f]))).toEqual([[1, ['krepi#42'], ['ADR-0901']], [9, ['krepi#42'], ['ADR-0901']]]);
    expect(of(a, ...fields)).toEqual({ criteriaLine: 'old', mentionedPrs: 'old', citedAdrs: 'old' });
    expect(of(b, ...fields)).toEqual({ criteriaLine: 'derived', mentionedPrs: 'derived', citedAdrs: 'derived' });
    // a component's PR has the records that name it, in passing too: one of them read the old way makes the list old
    expect([entity('krepi#42'), of('krepi#42', 'records')]).toMatchObject([{ records: [a, b] }, { records: 'old' }]);
  });

  it('what is worked out from records and from the wording of a status page is old when one of them was read the old way', () => {
    const C = 'koine/0.3/A03/T01', of3 = (task: string) => ({ start: `${RECORDS}/2026-12-08-${task}-start.md`, batch: `${RECORDS}/2026-12-08-${task}-batch1.md` });
    const [a, c] = [of3('a02-t01'), of3('a03-t01')], page = 'progress/projects/koine-0.3.md';
    const budget = { raw: 'M，≤3 PR', count: 3, unit: 'PR' } as never;
    const { of } = marked({
      tasks: [{ id: A, budget }, { id: C, budget }], prs: ['krepi#42', 'krepi#43', 'krepi#44'], findings: ['DD-101', 'DD-102', 'DD-103'],
      records: [
        { path: a.start, text: `# 开工记录：${A}\n\n日期：2026-12-08\n` },
        { path: c.start, text: `---\nkind: start\ndate: 2026-12-08\ntask: ${C}\n---\n\n# 开工记录：${C}\n` },
        { path: a.batch, text: `${headless(A)}\n实现：krepi#42。\n\n## 发现\n\n新登记 DD-101。\n` },
        { path: c.batch, text: front(C, 'findings: [DD-102]\nprs: [krepi#43]\nartifacts: [krepi@0123456:src/b.rs]\n') },
        { path: `${RECORDS}/2026-12-08-a02-t01-close.md`, text: `# 关闭记录：${A}\n\n日期：2026-12-08\n` },
        { path: `${RECORDS}/2026-12-08-a03-t01-close.md`, text: `---\nkind: close\ndate: 2026-12-08\ntask: ${C}\ncloses: true\n---\n\n# 关闭记录：${C}\n` },
        { path: `${RECORDS}/2026-12-08-a02-close.md`, text: '# 关闭记录：koine/0.3/A02\n\n日期：2026-12-08\n' },
        { path: `${RECORDS}/2026-12-08-a03-close.md`, text: '---\nkind: close\ndate: 2026-12-08\ntask: koine/0.3/A03\n---\n\n# 关闭记录：koine/0.3/A03\n' },
      ],
    }, input => {
      const src = { repo: 'casxi-build', path: page, sha: '0'.repeat(40), line: 9 };
      input.status.entities = input.status.entities.map(e => ({ ...e, stateSource: 'column', assignees: [], src }) as unknown as Entity);
      for (const r of input.records.entities as { id: string; artifacts: unknown[]; progress: Record<string, string>; denominators?: Record<string, number> }[]) {
        if (r.id === a.batch) r.artifacts.push({ repo: 'krepi', path: 'src/a.rs', record: r.id });
        if (r.id === a.batch || r.id === c.batch) r.progress = { D2: '4/9' };
        if (r.id === a.start || r.id === c.start) r.denominators = { D2: 9 };
      }
      const component = { id: 'krepi:src', kind: 'component', title: 'src', project: 'krepi', repo: 'krepi', name: 'src', path: 'src', documents: [], sections: [] };
      input.contracts = { entities: [component], edges: [], diagnostics: [], repos: ['krepi'] } as unknown as typeof input.contracts;
      const row = { kind: 'task', work: 'COMPLETE', result: 'PASS', page, src };
      input.status.status = {
        [A]: { id: A, ...row, note: '实现 krepi#44', findingEvents: [{ finding: 'DD-103', event: 'registered' }] }, [C]: { id: C, ...row },
      } as unknown as typeof input.status.status;
      input.status.nextItems = [{ task: A, ordinal: 1, raw: `\`${A}\`（活动）`, tags: ['活动'], tagsRaw: '活动', body: '', src }] as unknown as typeof input.status.nextItems;
      input.timeline.statePermits = new Map([['DD-101', new OldReading().permit({ kind: 'page', file: page, project: 'koine', stage: '0.3' })!]]);
      for (const f of input.status.entities as { id: string; stateHistory?: unknown[] }[]) if (f.id !== 'DD-103') f.stateHistory = [{ state: 'open' }];
    }, []);
    const task = ['started', 'closed', 'findings', 'artifacts', 'budgetUse', 'components'];
    expect(of(A, ...task)).toEqual(Object.fromEntries(task.map(f => [f, 'old'])));
    expect(of(C, ...task)).toEqual(Object.fromEntries(task.map(f => [f, 'derived'])));
    expect([of('koine/0.3/A02', 'records'), of('koine/0.3/A03', 'records')]).toEqual([{ records: 'old' }, { records: 'derived' }]);
    expect([of('krepi#42', 'records'), of('krepi#43', 'records')]).toEqual([{ records: 'old' }, { records: 'derived' }]);
    expect([of(`${A}#D2`, 'progress', 'denominator'), of(`${C}#D2`, 'progress', 'denominator')]).toEqual([{ progress: 'old', denominator: 'old' }, { progress: 'derived', denominator: 'derived' }]);
    // a PR that only the note of a task's row names
    expect(['krepi#42', 'krepi#43', 'krepi#44'].map(id => of(id, 'tasks').tasks)).toEqual(['derived', 'derived', 'old']);
    const finding = ['sourceTask', 'sourceRecord', 'stateHistory'];
    expect([of('DD-101', ...finding), of('DD-102', ...finding)]).toEqual(['old', 'derived'].map(o => Object.fromEntries(finding.map(f => [f, o]))));
    // the note of the task's row, and its item of 下一步
    expect([of(A, 'findingEvents', 'activeLabel', 'next'), of('DD-103', 'sourceTask')]).toEqual([{ findingEvents: 'old', activeLabel: 'old', next: 'old' }, { sourceTask: 'old' }]);
  });

  it('the tasks of a koine PR merged before the switch are its title\'s (old), after it its records\' (derived)', () => {
    const run = (before: string[]) => marked({ tasks: [{ id: A }, { id: B }], records: [{ path: `${RECORDS}/2026-12-08-a02-t02-batch1.md`, text: front(B, 'baseline: [koine@7777777, koine@8888888]\n'), pr: 8 }], prs: ['casxi-build#7'] }, input => {
      (input.timeline.part.entities.find(e => e.id === 'casxi-build#7') as PullRequest).tasks = [A];
      input.timeline.prPermits = new Map(before.map(id => [id, new OldReading().permit({ kind: 'pr', file: id })!]));
      input.timeline.timeline.commits = [7, 8].map(n => ({ sha: String(n).repeat(40), t: '2026-12-08T12:00:00-08:00', title: `#${n}`, pr: `casxi-build#${n}` })) as typeof input.timeline.timeline.commits;
    });
    const { of, core } = run(['casxi-build#7']);
    expect(['casxi-build#7', 'casxi-build#8'].map(id => (core.entities.find(e => e.id === id) as PullRequest).tasks)).toEqual([[A], [B]]);
    expect([of('casxi-build#7', 'tasks'), of('casxi-build#8', 'tasks')]).toEqual([{ tasks: 'old' }, { tasks: 'derived' }]);
    // the project of a PR follows its tasks, a commit's its PR's
    expect(['casxi-build#7', 'casxi-build#8', 'casxi-build@7777777', 'casxi-build@8888888'].map(id => of(id, 'project').project)).toEqual(['old', 'derived', 'old', 'derived']);
    // a PR with no leave of its own whose record was read the old way: its tasks are that record's, its project theirs
    const { of: added } = marked({ tasks: [{ id: A }], records: [{ path: `${RECORDS}/2026-12-08-a02-t01-batch1.md`, text: headless(A), pr: 9 }] }, undefined, []);
    expect(added('casxi-build#9', 'tasks', 'project')).toEqual({ tasks: 'old', project: 'old' });
    // the PRs of a task: one that only its title gives is old, one that added its record is the record's, whenever it merged
    expect([of(A, 'prs'), of(B, 'prs')]).toEqual([{ prs: 'old' }, { prs: 'derived' }]);
    const both = run(['casxi-build#7', 'casxi-build#8']);
    expect([both.of('casxi-build#8', 'tasks'), both.of(B, 'prs')]).toEqual([{ tasks: 'old' }, { prs: 'derived' }]);
  });

  it('a finding on the page of a stage closed before the switch: the cells are the columns\', what its wording says is old, its state may be the export\'s', () => {
    const row = (id: string, more: Record<string, unknown>) => ({ id, src: { repo: 'casxi-build', path: 'progress/projects/koine-0.2.md', sha: '0'.repeat(40), line: 9 }, stateSource: 'column', sourceText: '批 1', day: '2026-11-20', assignees: [], ...more });
    const { of } = marked({ tasks: [{ id: A }], records: [], findings: ['DD-101', 'DD-102', 'DD-103', 'DD-104'] }, input => {
      const rows = [row('DD-101', { sameAs: ['DD-102'], rejectedBy: 'DD-102', transferredTo: 'DD-102', sourceTask: A, sourceRecord: `${RECORDS}/2026-11-20-a02-t01-start.md` }), row('DD-102', { ledger: { seq: 7 } }), row('DD-103', { sourceText: undefined, sourcePr: 'casxi-build#9' }), row('DD-104', { stateSource: 'text', assignees: undefined })];
      input.status.entities = input.status.entities.map(e => ({ ...e, ...rows.find(r => r.id === e.id) }) as unknown as Entity);
    });
    expect(of('DD-101', 'text', 'day', 'sourceText', 'state', 'ownerTasks', 'assignees')).toEqual({ text: 'column', day: 'column', sourceText: 'column', state: 'column', ownerTasks: 'column', assignees: 'column' });
    // neither its 来源 cell nor its text names the task and the record: the section's introduction does
    expect(of('DD-101', 'rejectedBy', 'sameAs', 'transferredTo', 'sourceTask', 'sourceRecord')).toEqual({ rejectedBy: 'old', sameAs: 'old', transferredTo: 'old', sourceTask: 'old', sourceRecord: 'old' });
    // a table without the 来源 column: the text names the PR
    expect(of('DD-103', 'sourcePr')).toEqual({ sourcePr: 'old' });
    // and without 状态 and 承接任务, the text says both
    expect(of('DD-104', 'state', 'ownerTasks')).toEqual({ state: 'old', ownerTasks: 'old' });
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
      adrs: [{ id: 'ADR-0901', delivers: [`${A}#D1`], frontMatter: { status: 'accepted' } as never }, { id: 'ADR-0902', delivers: [`${A}#D2`], basis: ['ADR-0901'], relations: [{ type: 'amends', to: 'ADR-0901' }] as never, fromFrontMatter: false }],
    }, input => input.adrs.edges.push({ kind: 'adr', from: 'ADR-0902', to: 'ADR-0901', structured: false }));
    expect([of('ADR-0901', 'delivers', 'projects', 'concludes', 'status'), of('ADR-0902', 'delivers', 'projects', 'concludes', 'status')])
      .toEqual([{ delivers: 'field', projects: 'field', concludes: 'field', status: 'field' }, { delivers: 'old', projects: 'old', concludes: 'old', status: 'derived' }]);
    expect([read.edge({ kind: 'delivers', from: 'ADR-0901', to: `${A}#D1` }), read.edge({ kind: 'delivers', from: 'ADR-0902', to: `${A}#D2` })]).toEqual(['field', 'old']);
    expect((['basis', 'adr'] as const).map(kind => read.edge({ kind, from: 'ADR-0902', to: 'ADR-0901' }))).toEqual(['old', 'old']);
    // the ADRs of a task: one read without front matter makes the whole old
    expect(of(A, 'adrs', 'adrLinks')).toEqual({ adrs: 'old', adrLinks: 'old' });
  });
});
