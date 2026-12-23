// The collector of the origin marks (extractor/lib/origins.ts; koine/0.3/A02/T01 D4) and its reader (shared/origins.ts):
// what `except` holds, the last mark of a field, `old` by a Permit alone, a value put together from others, the texts,
// the aggregates, and a value no code marked.

import { describe, expect, it } from 'vitest';
import type { Core, Edge, Entity } from '../../shared/model.ts';
import { originReader } from '../../shared/origins.ts';
import { OriginMarks } from '../../extractor/lib/origins.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';

const task = (id: string, more: Record<string, unknown> = {}) => ({ id, kind: 'task', title: id, work: 'PLANNED', ...more }) as unknown as Entity;
const concludes = (from: string, to: string) => ({ from, to, kind: 'concludes', structured: true }) as Edge;
const core = (entities: Entity[], edges: Edge[] = []): Pick<Core, 'entities' | 'edges'> => ({ entities, edges });
const permitOf = (old: OldReading) => old.permit({ kind: 'page', file: 'progress/projects/kyto-0.1.md', project: 'kyto', stage: '0.1' })!;

describe('the origin marks', () => {
  it('writes what differs from the defaults, the ids with the same fields together, in a fixed order', () => {
    const old = new OldReading([{ project: 'koine', stage: '0.3', state: '台账' }]);
    const permit = permitOf(old);
    const marks = new OriginMarks();
    marks.set('koine/0.3/A02/T01', 'ledger', 'work', 'active', 'wait');
    for (const id of ['kyto/0.1/M00/T02', 'kyto/0.1/E00/T02']) {
      marks.set(id, 'derived', 'work');
      marks.set(id, 'column', 'work');
      marks.old(permit, id, 'active', 'wait');
    }
    marks.edge(concludes('ADR-0020', 'OD-K12'), 'field');
    marks.oldEdge(permit, concludes('ADR-0008', 'OD-K01'));
    permit.count('parseNext');
    permit.count('parseNext');
    const c = core([task('koine/0.3/A02/T01'), task('kyto/0.1/M00/T02', { active: true }), task('kyto/0.1/E00/T02')], [concludes('ADR-0020', 'OD-K12'), concludes('ADR-0008', 'OD-K01')]);
    const { origins, diagnostics } = marks.origins(c, old);
    expect(diagnostics).toEqual([]);
    expect(origins.except).toEqual([
      { fields: { active: 'old', wait: 'old', work: 'column' }, ids: ['kyto/0.1/E00/T02', 'kyto/0.1/M00/T02'] },
      { fields: { edge: 'old' }, ids: ['concludes ADR-0008 → OD-K01'] },
    ]);
    expect(origins.old).toEqual([{ name: 'parseNext', reason: 'not-switched', project: 'kyto', calls: 2, files: 1 }]);
    const read = originReader(origins);
    expect([read.of('task', 'koine/0.3/A02/T01', 'work'), read.of('task', 'kyto/0.1/M00/T02', 'work'), read.of('task', 'kyto/0.1/M00/T02', 'active')]).toEqual(['ledger', 'column', 'old']);
    expect([read.edge(concludes('ADR-0020', 'OD-K12')), read.edge(concludes('ADR-0008', 'OD-K01'))]).toEqual(['field', 'old']);
    // what no exception names has its default, a field whose origin does not vary too, and every kind of edges but `mentions`
    expect([read.of('task', 'kyto/0.1/M00/T02', 'note'), read.of('task', 'kyto/0.1/M00/T02', 'criteria'), read.edge({ kind: 'depends', from: 'a', to: 'b' })]).toEqual(['ledger', 'column', 'column']);
    expect(read.edge({ kind: 'mentions', from: 'a', to: 'b' })).toBeUndefined();
  });

  it('a value put together from others is old when one of them is, and only then', () => {
    const old = new OldReading([]);
    const marks = new OriginMarks();
    marks.set('koine/0.3/A02/T01', 'derived', 'records', 'findings');
    marks.old(permitOf(old), 'koine/0.3/A02/T02', 'records');
    marks.derive('koine/0.3', 'derived', ['records'], [['koine/0.3/A02/T01', 'records'], ['koine/0.3/A02/T01', 'findings']]);
    marks.derive('kyto/0.1', 'derived', ['records'], [['koine/0.3/A02/T01', 'records'], ['koine/0.3/A02/T02', 'records']]);
    marks.derive('kosmo/0.1', 'derived', ['records'], []);
    const milestones = ['koine/0.3', 'kyto/0.1', 'kosmo/0.1'];
    const read = originReader(marks.origins(core(milestones.map(id => ({ id, kind: 'milestone', title: id }) as unknown as Entity)), old).origins);
    expect(milestones.map(id => read.of('milestone', id, 'records'))).toEqual(['derived', 'old', 'derived']);
  });

  it('names the texts shown as written, which have no origin; an aggregate is derived whatever the mark of the edge between the same two', () => {
    const marks = new OriginMarks();
    const direct = concludes('ADR-0020', 'OD-K12');
    marks.oldEdge(permitOf(new OldReading([])), direct);
    const { origins, diagnostics } = marks.origins(core([], [direct, { ...concludes('ADR-0020', 'OD-K13'), aggregate: { count: 1, structured: 1 } }]), new OldReading());
    expect(diagnostics, 'an aggregate needs no mark').toEqual([]);
    expect(origins.text?.criterion).toEqual(['summary', 'text']);
    expect(Object.entries(origins.text ?? {}).flatMap(([kind, fields]) => fields.filter(f => origins.default[kind as 'task']?.[f] !== undefined).map(f => `${kind}.${f}`)), 'a text with an origin').toEqual([]);
    const read = originReader(origins);
    expect([read.of('criterion', 'koine/0.3/A02/T01#D4', 'text'), read.edge(direct), read.edge({ ...direct, aggregate: { count: 1, structured: 1 } })]).toEqual([undefined, 'old', 'derived']);
  });

  it('says of a field FIELDS does not have that nothing says where it comes from', () => {
    const { diagnostics } = new OriginMarks().origins(core([{ id: 'v1.0.0', kind: 'tag', title: 'v1.0.0', invented: 1 } as unknown as Entity]), new OldReading());
    expect(diagnostics.map(d => [d.code, d.message])).toEqual([['origin-missing', '1 value(s) of a marked field have no origin mark (extractor/lib/origins.ts), e.g. v1.0.0 invented (not in FIELDS)']]);
  });

  it('says of a value of a marked field that no code marked: the default would speak for it', () => {
    const { diagnostics } = new OriginMarks().origins(core([task('kyto/0.1/M00/T02', { ledger: { wait: { reason: 'ci' } } })], [concludes('ADR-0020', 'OD-K12')]), new OldReading());
    expect(diagnostics.map(d => [d.level, d.code, d.message])).toEqual([['error', 'origin-missing',
      '3 value(s) of a marked field have no origin mark (extractor/lib/origins.ts), e.g. kyto/0.1/M00/T02 work; kyto/0.1/M00/T02 wait; concludes ADR-0020 → OD-K12']]);
  });
});
