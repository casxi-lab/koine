// Which components a task names (extractor/component-refs.ts) and how the join reports them
// (Task.components, component-ref-unresolved, task-component-none), on invented components,
// tasks and records: each source and form, positive and negative.

import { describe, expect, it } from 'vitest';
import type { Component, Criterion, Entity, SourceRef, Task } from '../../shared/model.ts';
import { componentIndex, namesContractFile, resolveComponent, resolveFile, taskComponents, textRefs, type OwnRecord } from '../../extractor/component-refs.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import type { ParsedRecord } from '../../extractor/sources/records.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const at = (path: string, line?: number, repo = 'casxi-build'): SourceRef => ({ repo, path, sha: SHA, ...(line ? { line } : {}) });

function component(repo: string, name: string, path: string, files: string[]): Component {
  const doc = (f: string) => (f === 'docs/architecture.md' ? 'architecture' : f.slice(f.lastIndexOf('/') + 1, -3)) as Component['documents'][number]['doc'];
  return {
    id: `component:${repo}/${name}`, kind: 'component', title: `${repo} ${name}`, project: repo as Component['project'], repo, name, path,
    documents: files.map(f => ({ path: f, doc: doc(f), bytes: 1, sha256: '0' })), sections: [], src: at(path, undefined, repo),
  };
}

const COMPONENTS = [
  component('krepi', 'architecture', 'docs/architecture.md', ['docs/architecture.md']),
  component('krepi', 'boot', 'docs/domains/boot-platform/boot', ['docs/domains/boot-platform/boot/contract.md', 'docs/domains/boot-platform/boot/requirements.md']),
  component('krepi', 'page-tables', 'docs/domains/memory/page-tables', ['docs/domains/memory/page-tables/contract.md']),
  // Two directories with the same last segment (the later one is named by its path).
  component('krepi', 'shared', 'docs/domains/a/shared', ['docs/domains/a/shared/contract.md']),
  component('krepi', 'docs/domains/b/shared', 'docs/domains/b/shared', ['docs/domains/b/shared/contract.md']),
  component('kalyx', 'polynomials', 'docs/components/polynomials', ['docs/components/polynomials/contract.md']),
];
const index = componentIndex(COMPONENTS, ['krepi', 'kalyx']);

const task = (id: string, deliverable: string, project: Task['project'] = 'krepi'): Pick<Task, 'id' | 'project' | 'deliverable' | 'src'> =>
  ({ id, project, deliverable, src: at('plans/krepi-0.1.md', 40) });
const rec = (id: string, over: Partial<OwnRecord> = {}): OwnRecord => ({ id, dir: 'krepi', artifacts: [], src: at(id), ...over });
const ids = (r: ReturnType<typeof taskComponents>) => r.components.map(c => c.component);

describe('resolving a path', () => {
  it('takes a component file, a component directory or a path inside one', () => {
    expect(resolveComponent(index, 'krepi', 'docs/domains/memory/page-tables/contract.md')).toBe('component:krepi/page-tables');
    expect(resolveComponent(index, 'krepi', 'docs/domains/memory/page-tables/')).toBe('component:krepi/page-tables');
    expect(resolveComponent(index, 'krepi', './docs/domains/memory/page-tables/src/notes.md#x')).toBe('component:krepi/page-tables');
    expect(resolveComponent(index, 'krepi', 'docs/architecture.md#layers')).toBe('component:krepi/architecture');
  });

  it('reads any other path as the end of one, when exactly one file or directory ends with it', () => {
    expect(resolveComponent(index, 'krepi', 'boot-platform/boot')).toBe('component:krepi/boot');
    expect(resolveComponent(index, 'krepi', 'boot/requirements.md')).toBe('component:krepi/boot');
    expect(resolveComponent(index, 'krepi', 'shared/contract.md')).toBeUndefined();
    expect(resolveComponent(index, 'kalyx', 'boot-platform/boot')).toBeUndefined();
  });

  it('does not take the domain directory, its README or another repository', () => {
    expect(resolveComponent(index, 'krepi', 'docs/domains/memory')).toBeUndefined();
    expect(resolveComponent(index, 'krepi', 'docs/domains/memory/README.md')).toBeUndefined();
    expect(resolveComponent(index, 'kosmo', 'docs/architecture.md')).toBeUndefined();
  });

  it('reports a path of the four file names with a directory, or docs/architecture.md', () => {
    expect(namesContractFile('docs/x/requirements.md#scope')).toBe(true);
    expect(namesContractFile('docs/architecture.md')).toBe(true);
    expect(namesContractFile('contract.md')).toBe(false);
    expect(namesContractFile('docs/x/README.md')).toBe(false);
  });
});

describe('references in a text', () => {
  it('reads the at form, GitHub links and backticked paths, in the order written', () => {
    const t = 'See `docs/domains/memory/page-tables/contract.md` and krepi@61d38d3:docs/architecture.md#layers and '
      + '[x](https://github.com/casxi-lab/krepi/tree/main/docs/domains/boot-platform/boot).';
    expect(textRefs(t, { repo: 'krepi' }).map(r => [r.form, r.repo, r.path])).toEqual([
      ['path', 'krepi', 'docs/domains/memory/page-tables/contract.md'],
      ['at', 'krepi', 'docs/architecture.md#layers'],
      ['url', 'krepi', 'docs/domains/boot-platform/boot'],
    ]);
  });

  it('reads no backticked path without a repository, nor one with a space, an @ or no slash', () => {
    expect(textRefs('`docs/a/contract.md`')).toEqual([]);
    expect(textRefs('`contract.md` `docs/a b/contract.md` `krepi@abc`', { repo: 'krepi' })).toEqual([]);
    // A backticked at form is read once, as the at form.
    expect(textRefs('`kalyx@146cb00:docs/components/polynomials/contract.md`', { repo: 'krepi' }).map(r => r.form)).toEqual(['at']);
  });

  it('skips fenced code blocks', () => {
    const t = ['```text', '`docs/domains/memory/page-tables/contract.md`', '```', '~~~', 'krepi@61d38d3:docs/architecture.md', '```', '~~~', '`docs/architecture.md`'].join('\n');
    expect(textRefs(t, { repo: 'krepi' }).map(r => [r.line, r.path])).toEqual([[8, 'docs/architecture.md']]);
  });

  it('reads no other repository\'s at form or link', () => {
    const t = 'casxi-cas@f2d2fba:docs/domains/x/contract.md https://github.com/casxi-lab/casxi-cas/blob/main/docs/architecture.md '
      + 'https://github.com/casxi-lab/koine/blob/main/docs/architecture.md';
    expect(textRefs(t, { repo: 'krepi' })).toEqual([]);
  });

  it('reads `组件` names only when asked', () => {
    expect(textRefs('page-tables 组件', { repo: 'krepi' })).toEqual([]);
    expect(textRefs('page-tables 组件、`Boot` 组件', { repo: 'krepi', names: true }).map(r => [r.form, r.path, r.backticked ?? false])).toEqual([
      ['name', 'page-tables', false], ['name', 'Boot', true],
    ]);
  });
});

describe('the components a task names', () => {
  it('reads the row: 交付物, then D1…Dn, every form; names in any case, not architecture', () => {
    const r = taskComponents(
      task('krepi/0.1/F01/T01', '改 `Page-Tables` 组件；architecture 组件'),
      [{ key: 'D1', text: '`boot-platform/boot` 组件' }, { key: 'D2', text: 'kalyx@146cb00:docs/components/polynomials/contract.md' }],
      [], index,
    );
    expect(ids(r)).toEqual(['component:krepi/page-tables', 'component:krepi/boot', 'component:kalyx/polynomials']);
    expect(r.components[1].refs).toEqual([{ source: 'row', cell: 'D1', form: 'path' }, { source: 'row', cell: 'D1', form: 'name' }]);
    expect(r.components[2].refs).toEqual([{ source: 'row', cell: 'D2', form: 'at' }]);
    expect(r.unresolved).toEqual([]);
    expect(r.none).toBe(false);
  });

  it('reads a koine task\'s row only for the at form and links', () => {
    const r = taskComponents(task('koine/0.1/A01/T02', '`docs/architecture.md`、page-tables 组件、krepi@61d38d3:docs/architecture.md', 'koine'), [], [], index);
    expect(r.components).toEqual([{ component: 'component:krepi/architecture', refs: [{ source: 'row', cell: 'deliverable', form: 'at' }] }]);
    expect(r.none).toBe(false);
  });

  it('reads a record\'s artifacts, its text and its context, in that order, one ref per form', () => {
    const text = [
      '---', 'kind: batch', 'artifacts: [krepi@abc1234:docs/domains/boot-platform/boot/requirements.md]', '---',
      '# Batch', '', 'Changed `docs/domains/memory/page-tables/contract.md` and again `page-tables/contract.md`.',
      'Also `docs/domains/memory/page-tables/contract.md` once more.',
    ].join('\n');
    const r = taskComponents(task('krepi/0.1/F01/T01', '—'), [], [rec('progress/history/krepi/2026-11-01-f01-t01-batch1.md', {
      text,
      artifacts: [{ repo: 'krepi', path: 'docs/domains/boot-platform/boot/requirements.md' }, { repo: 'casxi-build', path: 'docs/architecture.md' }],
      context: [{ entry: 'kalyx@146cb00:docs/components/polynomials/contract.md#interface', repo: 'kalyx', rev: '146cb00', path: 'docs/components/polynomials/contract.md', anchor: 'interface' }],
    })], index);
    const R = 'progress/history/krepi/2026-11-01-f01-t01-batch1.md';
    expect(r.components).toEqual([
      { component: 'component:krepi/boot', refs: [{ source: 'record', record: R, form: 'artifact' }] },
      { component: 'component:krepi/page-tables', refs: [{ source: 'record', record: R, form: 'path', line: 7 }] },
      { component: 'component:kalyx/polynomials', refs: [{ source: 'context', record: R, form: 'context' }] },
    ]);
  });

  it('reads no unbackticked directory 组件, no koine artifact and no koine context entry', () => {
    const r = taskComponents(task('krepi/0.1/F01/T01', 'boot-platform/boot 组件'), [], [rec('progress/history/krepi/c.md', {
      artifacts: [{ repo: 'casxi-build', path: 'docs/domains/memory/page-tables/contract.md' }],
      context: [{ entry: 'docs/architecture.md#layers', repo: 'casxi-build', path: 'docs/architecture.md', anchor: 'layers' }],
    })], index);
    expect(r).toEqual({ components: [], unresolved: [], none: true, anchors: [] });
  });

  it('reads a backticked path of a record in its own directory\'s repository, and none in a koine record', () => {
    const krepiTask = task('krepi/0.1/F01/T01', '—');
    const kalyxDir = taskComponents(krepiTask, [], [rec('progress/history/kalyx/x.md', { dir: 'kalyx', text: '`docs/components/polynomials/contract.md`' })], index);
    expect(ids(kalyxDir)).toEqual(['component:kalyx/polynomials']);
    const koine = taskComponents(krepiTask, [], [rec('progress/history/koine/x.md', { dir: 'koine', text: '`docs/domains/memory/page-tables/contract.md`, krepi@61d38d3:docs/architecture.md' })], index);
    expect(ids(koine)).toEqual(['component:krepi/architecture']);
  });

  it('reads a frozen tree\'s path quoted in an implementation repository\'s record as that repository\'s', () => {
    // kalyx records quote casxi-cas paths; read as kalyx's, such a path names no component of kalyx
    // and is reported, and one that kalyx happens to have too would name kalyx's.
    const quoted = '冻结树 `docs/domains/cross-cutting/coefficient-fields/requirements.md`';
    const r = taskComponents(task('kalyx/0.2/F01/T00', '—', 'kalyx'), [], [rec('progress/history/kalyx/2026-11-06-f01-t00-start.md', { dir: 'kalyx', text: quoted })], index);
    expect(r.components).toEqual([]);
    expect(r.unresolved).toEqual([{
      repo: 'kalyx', path: 'docs/domains/cross-cutting/coefficient-fields/requirements.md', form: 'path',
      where: 'record progress/history/kalyx/2026-11-06-f01-t00-start.md', src: at('progress/history/kalyx/2026-11-06-f01-t00-start.md', 1),
    }]);
    expect(r.none).toBe(true);
    const same = componentIndex([...COMPONENTS, component('kalyx', 'coefficient-fields', 'docs/domains/cross-cutting/coefficient-fields',
      ['docs/domains/cross-cutting/coefficient-fields/requirements.md'])], ['krepi', 'kalyx']);
    const r2 = taskComponents(task('kalyx/0.2/F01/T00', '—', 'kalyx'), [], [rec('progress/history/kalyx/2026-11-06-f01-t00-start.md', { dir: 'kalyx', text: quoted })], same);
    expect(ids(r2)).toEqual(['component:kalyx/coefficient-fields']);
  });

  it('takes no file name without a directory, no several matches, no domain README', () => {
    const r = taskComponents(task('krepi/0.1/F01/T01', '组件的 `contract.md`；`shared/contract.md`；`docs/domains/memory/README.md`'), [], [], index);
    expect(r.components).toEqual([]);
    // shared/contract.md ends two files: none, reported; the others are not references.
    expect(r.unresolved.map(u => [u.repo, u.path, u.form, u.where])).toEqual([['krepi', 'shared/contract.md', 'path', 'row deliverable']]);
    expect(r.none).toBe(true);
  });

  it('reports a backticked directory 组件 that names none, and a contract path that names none', () => {
    const r = taskComponents(task('krepi/0.1/F02/T03', '新建 `boot-platform/pcie-rp1` 组件'), [{ key: 'D6', text: '`boot-platform/pcie-rp1` 组件' }],
      [rec('progress/history/krepi/r.md', { text: 'line\n`docs/domains/x/y/requirements.md`' })], index);
    expect(r.unresolved.map(u => [u.form, u.where, u.src?.path, u.src?.line])).toEqual([
      ['name', 'row deliverable', 'plans/krepi-0.1.md', 40],
      ['name', 'row D6', 'plans/krepi-0.1.md', 40],
      ['path', 'record progress/history/krepi/r.md', 'progress/history/krepi/r.md', 2],
    ]);
  });

  it('leaves out repositories that were not read and their tasks', () => {
    const krepiOnly = componentIndex(COMPONENTS.filter(c => c.repo === 'krepi'), ['krepi']);
    const r = taskComponents(task('kalyx/0.2/F01/T00', 'kalyx@146cb00:docs/components/polynomials/contract.md', 'kalyx'), [], [], krepiOnly);
    expect(r).toEqual({ components: [], unresolved: [], none: false, anchors: [] });
    expect(taskComponents(task('krepi/0.1/F01/T01', '—'), [], [], krepiOnly).none).toBe(true);
  });
});

describe('the references with an anchor (the slice takes sections by them)', () => {
  it('resolves a component file only: as written, or as the end of exactly one path', () => {
    expect(resolveFile(index, 'krepi', 'docs/domains/memory/page-tables/contract.md#entry-points')).toBe('docs/domains/memory/page-tables/contract.md');
    expect(resolveFile(index, 'krepi', 'boot/requirements.md#scope')).toBe('docs/domains/boot-platform/boot/requirements.md');
    expect(resolveFile(index, 'krepi', 'docs/architecture.md#layers')).toBe('docs/architecture.md');
    // A directory, a path inside one, several ends, another repository.
    expect(resolveFile(index, 'krepi', 'docs/domains/memory/page-tables#x')).toBeUndefined();
    expect(resolveFile(index, 'krepi', 'docs/domains/memory/page-tables/notes.md#x')).toBeUndefined();
    expect(resolveFile(index, 'krepi', 'shared/contract.md#x')).toBeUndefined();
    expect(resolveFile(index, 'kalyx', 'docs/architecture.md#layers')).toBeUndefined();
  });

  it('lists them in the order written, with where they are, the anchor read without a trailing comma', () => {
    const r = taskComponents(task('krepi/0.1/F01/T01', '见 `docs/architecture.md#layers`、`docs/domains/memory/page-tables#x`'),
      [{ key: 'D1', text: 'krepi@61d38d3:docs/domains/memory/page-tables/contract.md#entry-points, 与 `docs/architecture.md`' }], [rec('progress/history/krepi/a.md', {
        text: 'Line one.\nSee https://github.com/casxi-lab/krepi/blob/main/docs/domains/boot-platform/boot/requirements.md#%E8%8C%83%E5%9B%B4。\n',
        context: [{ entry: 'krepi@61d38d3:docs/architecture.md#limits', repo: 'krepi', rev: '61d38d3', path: 'docs/architecture.md', anchor: 'limits' }],
      })], index);
    expect(r.anchors).toEqual([
      { component: 'component:krepi/architecture', repo: 'krepi', path: 'docs/architecture.md', anchor: 'layers', source: 'row' },
      { component: 'component:krepi/page-tables', repo: 'krepi', path: 'docs/domains/memory/page-tables/contract.md', anchor: 'entry-points', source: 'row' },
      { component: 'component:krepi/boot', repo: 'krepi', path: 'docs/domains/boot-platform/boot/requirements.md', anchor: '范围', source: 'record', record: 'progress/history/krepi/a.md', line: 2 },
      { component: 'component:krepi/architecture', repo: 'krepi', path: 'docs/architecture.md', anchor: 'limits', source: 'context', record: 'progress/history/krepi/a.md' },
    ]);
  });
});

// ---------------------------------------------------------------------------------------------
// Through the join

function input(over: { plans: Entity[]; records: Entity[]; shards: JoinInput['docs']['shards']; docs: JoinInput['docs']['part']['entities'] }): JoinInput {
  return {
    generatedAt: '2026-11-12T10:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: SHA, ref: 'origin/main', url: 'https://github.com/casxi-lab/koine' }],
    plans: { entities: over.plans, edges: [], diagnostics: [] },
    status: { entities: [], edges: [], diagnostics: [], status: {}, archived: {}, next: {}, nextItems: [], active: [], checkpoints: {}, pages: [], projects: [], stages: [] },
    adrs: { entities: [], edges: [], diagnostics: [], adrs: [] },
    records: { entities: over.records, edges: [], diagnostics: [] },
    docs: { part: { entities: over.docs, edges: [], diagnostics: [] }, shards: over.shards, backlinks: {}, searchDocs: [] },
    components: { part: { entities: [], edges: [], diagnostics: [] }, events: [], repos: [] },
    contracts: { entities: COMPONENTS, edges: [], diagnostics: [], repos: ['krepi', 'kalyx'] },
    timeline: { timeline: { commits: [], events: [], burnup: {} }, part: { entities: [], edges: [], diagnostics: [] }, statusHistory: {}, pathTimes: {}, registerTimes: {} },
    diagnostics: [],
  };
}

function planTask(id: string, project: Task['project'], deliverable: string, excludes = '—'): Task {
  const [, v, m] = id.split('/');
  return {
    id, kind: 'task', title: id, project, version: `${project}@${v}`, milestone: id.split('/').slice(0, 3).join('/'), stream: m[0],
    deliverable, deps: [], depsRaw: '—', criteria: [`${id}#D1`], excludes, budget: { raw: 'S' }, work: 'PLANNED', result: 'NOT RUN',
    statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at(`plans/${project}-${v}.md`, 30),
  };
}
const crit = (taskId: string, text: string): Criterion => ({ id: `${taskId}#D1`, kind: 'criterion', title: 'D1', task: taskId, key: 'D1', text, progress: [], src: at('plans/krepi-0.1.md', 30) });

describe('the join', () => {
  const REC = 'progress/history/krepi/2026-11-01-f00-t01-start.md';
  const out = join(input({
    plans: [
      planTask('krepi/0.1/F00/T01', 'krepi', '`page-tables` 组件'), crit('krepi/0.1/F00/T01', '`docs/domains/x/requirements.md`'),
      // 不含 is not read.
      planTask('krepi/0.1/F00/T02', 'krepi', '—', '`boot` 组件交给后续任务'), crit('krepi/0.1/F00/T02', '—'),
      planTask('koine/0.1/A00/T01', 'koine', '—'), crit('koine/0.1/A00/T01', '—'),
    ],
    records: [{
      id: REC, kind: 'record', title: REC, project: 'krepi', dir: 'krepi', recordKind: 'start', task: 'krepi/0.1/F00/T01', tasks: ['krepi/0.1/F00/T01'],
      checked: [], progress: {}, closes: false, prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [],
      fromFrontMatter: true, confidence: 'front-matter', extra: {}, fieldConfidence: {}, src: at(REC),
    } as ParsedRecord],
    docs: [{ id: REC, kind: 'record', title: REC, path: REC, docKind: 'record', headings: [], bytes: 10, contentShard: 'records-0', src: at(REC) }],
    shards: { 'records-0': { [REC]: '# Start\n\nSee https://github.com/casxi-lab/kalyx/blob/main/docs/components/polynomials/contract.md\n' } },
  }));
  const get = (id: string) => out.core.entities.find(e => e.id === id) as Task;

  it('fills Task.components and reports the two info diagnostics', () => {
    expect(get('krepi/0.1/F00/T01').components).toEqual([
      { component: 'component:krepi/page-tables', refs: [{ source: 'row', cell: 'deliverable', form: 'name' }] },
      { component: 'component:kalyx/polynomials', refs: [{ source: 'record', record: REC, form: 'url', line: 3 }] },
    ]);
    expect(get('krepi/0.1/F00/T02').components).toBeUndefined();
    const codes = out.core.diagnostics.filter(d => d.code === 'component-ref-unresolved' || d.code === 'task-component-none');
    expect(codes).toEqual([
      { level: 'info', code: 'component-ref-unresolved', message: 'krepi/0.1/F00/T01: krepi:docs/domains/x/requirements.md (path, row D1) is no component file or directory at the krepi head', src: at('plans/krepi-0.1.md', 30) },
      { level: 'info', code: 'task-component-none', message: 'krepi/0.1/F00/T02: its row, its own records and their context name no component', src: at('plans/krepi-0.1.md', 30) },
    ]);
  });

  it('keeps the components and sections as entities, without dangling references', () => {
    expect(out.core.entities.filter(e => e.kind === 'component').map(e => e.id)).toEqual(COMPONENTS.map(c => c.id));
    expect(out.core.diagnostics.filter(d => d.code === 'join-dangling-ref' && /component|section/.test(d.message))).toEqual([]);
    expect(out.searchDocs.some(d => d.id === 'component:krepi/page-tables')).toBe(true);
  });
});
