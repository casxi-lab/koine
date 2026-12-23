// The collector of the origin marks (extractor/lib/origins.ts; koine/0.3/A02/T01 D4) and its reader (shared/origins.ts):
// what `except` holds, the last mark of a field, `old` by a Permit alone, and a value no code marked.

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
    // a field without a mark says nothing: neither of a task's note nor of a kind of edges none is written for
    expect([read.of('task', 'kyto/0.1/M00/T02', 'note'), read.edge({ kind: 'depends', from: 'a', to: 'b' })]).toEqual([undefined, undefined]);
  });

  it('says of a value of a marked field that no code marked: the default would speak for it', () => {
    const { diagnostics } = new OriginMarks().origins(core([task('kyto/0.1/M00/T02', { ledger: { wait: { reason: 'ci' } } })], [concludes('ADR-0020', 'OD-K12')]), new OldReading());
    expect(diagnostics.map(d => [d.level, d.code, d.message])).toEqual([['error', 'origin-missing',
      '3 value(s) of a marked field have no origin mark (extractor/lib/origins.ts), e.g. kyto/0.1/M00/T02 work; kyto/0.1/M00/T02 wait; concludes ADR-0020 → OD-K12']]);
  });
});
