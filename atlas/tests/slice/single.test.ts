// The slice of a task whose record is a single record (ADR-0083; koine/0.3/A03/T00 batch 2, inventory no 29): its two
// parts quoted as two `record` segments (the start part its title, as a start record is quoted; the close part, once
// completed, its criteria line, as a close record is), in the record layer and in a dependency's, and the `context`
// key of its start part read as a start record's. Small bundles built here (bundle.ts); nothing is read through git.

import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import type { Slice } from '../../shared/slice.ts';
import { slice } from '../../slice/main.ts';
import { tempDir } from '../lib/temp-repo.ts';
import { at, doc, record, writeBundle, type DocSpec } from './bundle.ts';

const T01 = 'krepi/0.1/F00/T01', T02 = 'krepi/0.1/F00/T02', T03 = 'krepi/0.1/F00/T03';
const COMPLETE = 'progress/history/krepi/2026-12-20-f00-t01-single.md';
const DRAFT = 'progress/history/krepi/2026-12-21-f00-t03-single.md';
const PLAN = ['# krepi 0.1', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
  `| ${T01} | 甲 | — | D1：写。 | — | S |`, `| ${T02} | 乙 | \`${T01}\` | D1：写。 | — | S |`, `| ${T03} | 丙 | — | D1：写。 | — | S |`];
const KOINE = ['# koine plan', '', '## 任务行与执行', '', '- rule'];

const task = (id: string, line: number, fields: Record<string, unknown> = {}) => ({
  id, kind: 'task', title: `task ${id.slice(-3)}`, project: 'krepi', version: 'krepi@0.1', milestone: id.slice(0, -4), stream: 'F',
  deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: 'S' }, work: 'IN PROGRESS', result: 'NOT RUN',
  statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', line), ...fields,
}) as unknown as Entity;

function bundle(): { entities: Entity[]; docs: DocSpec[] } {
  // The completed one: its criteria line and title (bundle.ts writes the criteria line after the title; the slice quotes
  // the lines the entity names, its H1 and criteriaLine). The draft one: no criteria line yet.
  const complete = record(COMPLETE, 'single', '2026-12-20', T01, '本批勾选：D1', { context: ['plans/koine.md#任务行与执行'] });
  const draft = record(DRAFT, 'single', '2026-12-21', T03, undefined, { context: ['plans/koine.md'] });
  const docs: DocSpec[] = [
    doc('plans/krepi-0.1.md', PLAN, { docKind: 'stage-plan', project: 'krepi' }),
    doc('plans/koine.md', KOINE, { docKind: 'project-plan', project: 'koine', title: 'koine plan' }),
    complete, draft,
    doc('templates/task-start.md', ['---', 'kind: start', '---', '', '# 开工记录'], { docKind: 'template', frontMatter: { kind: 'start', context: ['待填写'] } }),
  ];
  const entities: Entity[] = [
    { id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', plan: 'plans/krepi-0.1.md', milestones: [], checkpoints: [], scopeItems: [], stages: [] } as unknown as Entity,
    task(T01, 5, { records: [COMPLETE], work: 'COMPLETE' }),
    task(T02, 6, { deps: [T01], depsRaw: `\`${T01}\`` }),
    task(T03, 7, { records: [DRAFT] }),
    ...docs.map(d => d.entity),
  ];
  return { entities, docs };
}

const tmp = tempDir('slice-single');
afterAll(() => tmp.remove());
let n = 0;
async function sliceOf(id: string, json = true): Promise<Slice | string> {
  const b = bundle();
  const data = await writeBundle(join(tmp.dir, `b${n++}`, 'data'), b.entities, b.docs);
  const r = await slice([id, '--data', data, ...(json ? ['--json'] : [])], { CASXI_REPOS: join(tmp.dir, 'none') });
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  return json ? (JSON.parse(r.stdout) as Slice) : r.stdout;
}

describe('a single record in the slice (inventory no 29)', () => {
  it('quotes a completed single record\'s two parts: its title as the start part, its criteria line as the close part', async () => {
    const s = await sliceOf(T01) as Slice;
    const records = s.segments.filter(x => x.kind === 'record');
    expect(records.map(x => [x.id, x.line, x.text, x.record?.kind, x.record?.part])).toEqual([
      [COMPLETE, 7, `# single record of ${T01}\n`, 'single', 'start'],
      [COMPLETE, 9, '本批勾选：D1\n', 'single', 'close'],
    ]);
    const text = await sliceOf(T01, false) as string;
    expect(text).toContain('single record 2026-12-20 (start part), file');
    expect(text).toContain('single record 2026-12-20 (close part), file');
  });

  it('quotes a single record in its draft stage by its start part only', async () => {
    const s = await sliceOf(T03) as Slice;
    expect(s.segments.filter(x => x.kind === 'record').map(x => [x.id, x.line, x.record?.part])).toEqual([[DRAFT, 7, 'start']]);
  });

  it('quotes a dependency\'s single record by its two parts', async () => {
    const s = await sliceOf(T02) as Slice;
    expect(s.segments.filter(x => x.kind === 'dependency' && x.part === 'record').map(x => [x.dependency, x.line, x.record?.part])).toEqual([[T01, 7, 'start'], [T01, 9, 'close']]);
  });

  it('reads the context of a single record\'s start part as a start record\'s', async () => {
    const s = await sliceOf(T01) as Slice;
    expect(s.context).toMatchObject({ state: 'expanded', record: COMPLETE, entries: 1, expanded: 1 });
    expect(s.segments.filter(x => x.kind === 'context').map(x => [x.id, x.line, x.endLine])).toEqual([['plans/koine.md#任务行与执行', 3, 5]]);
    expect((await sliceOf(T03) as Slice).context).toMatchObject({ state: 'expanded', record: DRAFT, entries: 1, expanded: 1 });
  });
});
