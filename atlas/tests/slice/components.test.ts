// The slice command's `component` segments (slice/main.ts, shared/slice.ts): sections of the
// components a task names (Task.components), by heading (each heading of COMPONENT_HEADINGS, in
// each kind of file) and by the anchors its row and records write; not a heading outside the
// table, a level-1 section, a section inside one taken, or what the context segments give (a
// whole file at another commit, the same anchor); the order (components as named, by heading
// before by anchor, files in kind order, by line); their place before the dependencies and in the
// cap; the sections that context segments cut or dropped by the cap give, taken back first (DD-109),
// with the prerequisite rows ahead of the context segments counted; the pointers for what git cannot give (no checkout, a commit or a file missing, a file
// shorter than the section); Slice.components and the text output; and that reading changes
// nothing in the repository. Inputs: invented repositories (tests/lib/temp-repo.ts) read as
// CASXI_REPOS, their components and sections as the extractor reads them
// (extractor/sources/contracts.ts), and Task.components as the join computes it
// (extractor/component-refs.ts).

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Component, Criterion, Entity, RepoInfo, Section, Task } from '../../shared/model.ts';
import type { Slice, SliceSegment } from '../../shared/slice.ts';
import { componentIndex, sectionAnchor, taskComponents, type OwnRecord } from '../../extractor/component-refs.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { readContracts } from '../../extractor/sources/contracts.ts';
import { parseContextEntry } from '../../extractor/lib/records.ts';
import { CAP, COMPONENT_HEADINGS, slice } from '../../slice/main.ts';
import { commitFiles, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';
import { at, doc, koineRepo, writeBundle, type DocSpec } from './bundle.ts';

const T1 = 'krepi/0.1/F01/T01', T2 = 'krepi/0.1/F01/T02', T3 = 'krepi/0.1/F01/T03';
const text = (lines: string[]) => `${lines.join('\n')}\n`;

// ------------------------------------------------------------------------------------------------
// Repositories

const PT = 'docs/domains/memory/page-tables';
const PT_CONTRACT = [
  '# Page tables contract',                  // 1
  '',
  '## Entry points',                         // 3
  '',
  '| entry | meaning |',
  '| --- | --- |',
  '| map | maps a page |',
  '',
  '### Map',                                 // 9: inside Entry points
  '',
  'Maps.',
  '',
  '## Entry points (draft)',                 // 13: not a heading of the table
  '',
  'Old.',
  '',
  '## Design',                               // 17: not a heading of the table
  '',
  '### Walk',                                // 19: by anchor, from the end of a path
  '',
  'Walks.',
  '',
  '## Interface',                            // 23
  '',
  'Calls.',
  '',
  '## State fields',                         // 27
  '',
  '- root',
  '',
  '## Open obligations',                     // 31
  '',
  '- O1',
  '',
  '## Current deviations ##',                // 35: a closing sequence; the text is "Current deviations"
  '',
  '- none',                                  // 37
  '',
  '## Open Obligations',                     // 39: another case, so not a heading of the table
  '',
  '- O2',                                    // 41
];
const PT_REQ = [
  '# Scope',                                 // 1: level 1, not taken
  '',
  '## Scope',                                // 3: anchor scope-1
  '',
  'In scope.',
  '',
  '## Notes',                                // 7
  '',
  '### Scope',                               // 9: level 3, not taken by heading
  '',
  '### 边界',                                 // 11: by a percent-encoded anchor
  '',
  'Edges.',                                  // 13
];
const PT_SPEC = ['# Specification', '', '## Dependencies', '', '- boot', '', '## Algorithm', '', '### Steps', '', '1. walk'];
const PT_PROOF = ['# Proof', '', '## Unclosed dependencies', '', '- D1', '', '## Not proved', '', '- N1', '', '## Targets', '', '- T1'];
const ARCH = ['# Architecture', '', 'Intro.', '', '## Layers', '', 'Text.', '', '### Kernel', '', 'Kernel.', '', '## Limits', '', 'End.'];
const BOOT = ['# Boot contract', '', '## Entry points', '', '- start', ''];
const VM_OLD = ['# VM contract', '', '## Interface', '', '- run'];
const VM = ['# VM contract', '', '## Interface', '', '- run', '- stop'];
const POLY = ['# Polynomials', '', '## Interface', '', '- add'];

let tmp: ReturnType<typeof tempDir>;
let repos: string;          // krepi and kalyx
let partial: string;        // krepi only
let K0: string, K1: string, X1: string;
let contracts: Entity[];

beforeAll(async () => {
  tmp = tempDir('slice-components');
  repos = join(tmp.dir, 'repos');
  const krepi = join(repos, 'krepi');
  initRepo(krepi, 'https://github.com/casxi-lab/krepi.git');
  K0 = commitFiles(krepi, { 'docs/domains/vm/vm/contract.md': text(VM_OLD) }, 'vm');
  K1 = commitFiles(krepi, {
    [`${PT}/contract.md`]: text(PT_CONTRACT), [`${PT}/requirements.md`]: text(PT_REQ), [`${PT}/specification.md`]: text(PT_SPEC),
    [`${PT}/proof.md`]: text(PT_PROOF), 'docs/architecture.md': text(ARCH), 'docs/domains/boot-platform/boot/contract.md': text(BOOT),
    'docs/domains/vm/vm/contract.md': text(VM),
  }, 'documents');
  const kalyx = join(repos, 'kalyx');
  initRepo(kalyx, 'https://github.com/casxi-lab/kalyx.git');
  X1 = commitFiles(kalyx, { 'docs/components/polynomials/contract.md': text(POLY) }, 'polynomials');
  partial = join(tmp.dir, 'partial');
  mkdirSync(partial);
  symlinkSync(krepi, join(partial, 'krepi'));
  contracts = [];
  for (const [key, head] of [['krepi', K1], ['kalyx', X1]] as const) {
    const repo = new GitRepo(join(repos, key), key);
    try {
      contracts.push(...(await readContracts(repo, { key, head })).entities);
    } finally {
      repo.close();
    }
  }
});
afterAll(() => tmp.remove());

const repoInfo = (key: string, head: string): RepoInfo => ({ key, owner: 'casxi-lab', name: key, head, ref: 'origin/main', url: `https://github.com/casxi-lab/${key}` });

// ------------------------------------------------------------------------------------------------
// The bundle

/** A history record of `task` with `body` after its H1, and `context` in its front matter. */
function recordOf(path: string, kind: string, day: string, task: string, body: string[], context: string[] = []): DocSpec {
  const front = ['---', `kind: ${kind}`, `date: ${day}`, `task: ${task}`, ...(context.length ? ['context:', ...context.map(e => `  - "${e}"`)] : []), '---'];
  const lines = [...front, '', `# ${kind} record of ${task}`, '', ...body];
  return doc(path, lines, {
    kind: 'record', dir: 'krepi', day, recordKind: kind, task, tasks: [task], checked: [], progress: {}, closes: false,
    prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [],
    fromFrontMatter: true, confidence: 'front-matter', src: at(path, front.length + 2),
    frontMatter: { kind, date: day, task, ...(context.length ? { context } : {}) },
    ...(context.length ? { context: context.map(e => parseContextEntry(e)) } : {}),
  });
}

const PLAN_HEAD = ['# krepi 0.1', '', '## 任务', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |'];

let T1_D1 = '', T1_DELIVERABLE = '', T3_DELIVERABLE = '';

function task(id: string, line: number, fields: Record<string, unknown> = {}): Task {
  return {
    id, kind: 'task', title: `task ${id.slice(-3)}`, project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F01', stream: 'F',
    deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN',
    statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', line), ...fields,
  } as unknown as Task;
}
const criterion = (taskId: string, key: string, t: string): Criterion =>
  ({ id: `${taskId}#${key}`, kind: 'criterion', title: key, task: taskId, key, text: t, progress: [], src: at('plans/krepi-0.1.md', 7) }) as unknown as Criterion;

/** Task.components as the join computes them (component-refs.ts), from the row, the criteria and the own records. */
function withComponents(t: Task, criteria: Criterion[], records: DocSpec[]): Task {
  const own: OwnRecord[] = records.map(r => {
    const e = r.entity as unknown as OwnRecord & { context?: OwnRecord['context'] };
    return { id: e.id, artifacts: [], ...(e.context ? { context: e.context } : {}), src: (r.entity as Entity).src, text: r.text };
  });
  const comps = contracts.filter((e): e is Component => e.kind === 'component');
  const res = taskComponents(t, criteria, own, componentIndex(comps, ['krepi', 'kalyx']));
  return { ...t, ...(res.components.length ? { components: res.components } : {}) };
}

interface Built { entities: Entity[]; docs: DocSpec[]; repos: RepoInfo[]; plan: string[]; status: string[] }

/** The bundle: T1 (every case of taking and leaving a section), T3 (the cap), at krepi K1 and kalyx X1. */
function build(): Built {
  const k = `krepi@${K1.slice(0, 7)}`;
  T3_DELIVERABLE = `${k}:docs/domains/boot-platform/boot/contract.md`;
  T1_DELIVERABLE = `${T3_DELIVERABLE} 与 \`${k}:${PT}\``;
  T1_D1 = `D1：见 \`${k}:docs/architecture.md#layers\`、\`${k}:docs/architecture.md#kernel\`、\`${k}:docs/architecture.md#architecture\`、${k}:${PT}/specification.md#steps, 与 \`${k}:${PT}/contract.md#walk\`；\`${k}:${PT}/contract.md#entry-points\` 已按标题取。`;
  const start = recordOf('progress/history/krepi/2026-11-01-f01-t01-start.md', 'start', '2026-11-01', T1, ['Start.'], [
    `krepi@${K0.slice(0, 7)}:docs/domains/vm/vm/contract.md`,        // the whole file, at another commit
    `krepi@${K1.slice(0, 7)}:${PT}/proof.md#not-proved`,              // the same anchor
  ]);
  const batch = recordOf('progress/history/krepi/2026-11-02-f01-t01-batch1.md', 'batch', '2026-11-02', T1, [
    `改 krepi@${K0.slice(0, 7)}:docs/domains/vm/vm/contract.md。`,
    `见 https://github.com/casxi-lab/krepi/blob/${K1}/${PT}/requirements.md#%E8%BE%B9%E7%95%8C。`,
  ]);
  const t1Criteria = [criterion(T1, 'D1', T1_D1)];
  const t1 = withComponents(task(T1, 7, { deliverable: T1_DELIVERABLE, criteria: [`${T1}#D1`], records: [start.entity.id, batch.entity.id] }), t1Criteria, [start, batch]);
  const t3 = withComponents(task(T3, 9, { deliverable: T3_DELIVERABLE, deps: [T1] }), [], []);
  const status = ['# krepi 0.1 状态', '', '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |', '| --- | --- | --- | --- | --- | --- |',
    `| KD-01 | 2026-11-01 | OPEN | 批 1 | 表太长 | \`${T3}\` |`];                                      // 7
  // T3's row fills the cap but for 20 bytes with its finding (the segments before the component one).
  const findingBytes = Buffer.byteLength(`${status[6]}\n`);
  const head = `| ${T3} | ${T3_DELIVERABLE} | \`${T1}\` | D1：`;
  const tail = ' | — | S |';
  const fill = CAP - 20 - findingBytes - Buffer.byteLength(`${head}${tail}\n`);
  const plan = [...PLAN_HEAD, `| ${T1} | ${T1_DELIVERABLE} | — | ${T1_D1} | — | S |`, `| ${T2} | 无组件 | — | D1：写完。 | — | S |`, `${head}${'x'.repeat(fill)}${tail}`];
  // The start-record template has the `context` key, so the bundle's start records are read for it.
  const template = doc('templates/task-start.md', ['---', 'context: []', '---', '', '# 开工记录'], { frontMatter: { context: [] } });
  const docs = [doc('plans/krepi-0.1.md', plan), doc('progress/projects/krepi-0.1.md', status), template, start, batch];
  const entities: Entity[] = [
    { id: 'krepi@0.1', kind: 'version', title: 'krepi@0.1', project: 'krepi', milestones: [], checkpoints: [], scopeItems: [], stages: [],
      plan: 'plans/krepi-0.1.md', statusPage: 'progress/projects/krepi-0.1.md' } as unknown as Entity,
    t1, task(T2, 8), t3, ...t1Criteria,
    { id: 'KD-01', kind: 'finding', title: 'KD-01', project: 'krepi', number: 'KD-01', text: '', owner: '', state: 'open', stateSource: 'column',
      ownerTasks: [T3], present: true, src: at('progress/projects/krepi-0.1.md', 7) } as unknown as Entity,
    ...contracts, ...docs.map(d => d.entity),
  ];
  return { entities, docs, repos: [koineRepo(), repoInfo('krepi', K1), repoInfo('kalyx', X1)], plan, status };
}

const section = (id: string) => contracts.find((e): e is Section => e.id === id)!;
const file = (lines: string[], s: Section) => lines.slice(s.line - 1, s.endLine).map(l => `${l}\n`).join('');

/** What a component segment of section `id` holds when kept whole. */
function seg(id: string, take: 'heading' | 'anchor', lines: string[]): Partial<SliceSegment> {
  const s = section(id);
  const body = file(lines, s);
  return {
    kind: 'component', id, component: s.component, take, anchor: s.anchor, repo: 'krepi', path: s.src.path, sha: K1,
    line: s.line, endLine: s.endLine, bytes: Buffer.byteLength(body), keptBytes: Buffer.byteLength(body), text: body,
  };
}
const S = (path: string, anchor: string) => `section:krepi:${path}#${anchor}`;

// ------------------------------------------------------------------------------------------------

describe('component segments', () => {
  let built: Built;
  let data: string;
  const json = async (id: string, env: Record<string, string> = { CASXI_REPOS: repos }): Promise<Slice> => {
    const r = await slice([id, '--data', data, '--json'], env);
    expect(r.stderr).toBe('');
    expect(r.code).toBe(0);
    return JSON.parse(r.stdout) as Slice;
  };
  beforeAll(async () => {
    built = build();
    data = await writeBundle(join(tmp.dir, 'bundle', 'data'), built.entities, built.docs, built.repos);
  });

  it('lists the headings of each kind of file', () => {
    expect(COMPONENT_HEADINGS).toEqual({
      contract: ['Entry points', 'Interface', 'State fields', 'Open obligations', 'Current deviations'],
      requirements: ['Scope'], specification: ['Dependencies'], proof: ['Unclosed dependencies', 'Not proved'], architecture: [],
    });
  });

  it('takes the sections by heading, then by anchor, component by component, and leaves the rest', async () => {
    const s = await json(T1);
    // The components in the order the task names them: its row, then its records.
    expect(s.components.map(c => [c.component, c.sections])).toEqual([
      ['component:krepi/boot', 1], ['component:krepi/page-tables', 11], ['component:krepi/architecture', 1], ['component:krepi/vm', 0],
    ]);
    expect(s.components[0].refs).toEqual([{ source: 'row', cell: 'deliverable', form: 'at' }]);
    expect(s.segments.filter(x => x.kind === 'component')).toEqual([
      seg(S('docs/domains/boot-platform/boot/contract.md', 'entry-points'), 'heading', BOOT),
      // By heading: every heading of the table, in file order (contract, requirements, specification,
      // proof) and by line; not "Entry points (draft)", "Design", "Open Obligations" (the table's
      // text in another case), the level-1 or level-3 "Scope", or "Not proved", which a context
      // entry gives by its anchor.
      seg(S(`${PT}/contract.md`, 'entry-points'), 'heading', PT_CONTRACT),
      seg(S(`${PT}/contract.md`, 'interface'), 'heading', PT_CONTRACT),
      seg(S(`${PT}/contract.md`, 'state-fields'), 'heading', PT_CONTRACT),
      seg(S(`${PT}/contract.md`, 'open-obligations'), 'heading', PT_CONTRACT),
      seg(S(`${PT}/contract.md`, 'current-deviations'), 'heading', PT_CONTRACT),
      seg(S(`${PT}/requirements.md`, 'scope-1'), 'heading', PT_REQ),
      seg(S(`${PT}/specification.md`, 'dependencies'), 'heading', PT_SPEC),
      seg(S(`${PT}/proof.md`, 'unclosed-dependencies'), 'heading', PT_PROOF),
      // By anchor, in file order: a backticked reference, a percent-encoded anchor with a 。 after it,
      // an anchor with a comma after it; not #entry-points again.
      seg(S(`${PT}/contract.md`, 'walk'), 'anchor', PT_CONTRACT),
      seg(S(`${PT}/requirements.md`, '边界'), 'anchor', PT_REQ),
      seg(S(`${PT}/specification.md`, 'steps'), 'anchor', PT_SPEC),
      // The architecture document has no heading of the table; #kernel is inside #layers, and the
      // level-1 #architecture is the whole file.
      seg(S('docs/architecture.md', 'layers'), 'anchor', ARCH),
    ]);
    // vm: its whole file is a context segment (at another commit), so none of its sections.
    expect(s.segments.filter(x => x.kind === 'context').map(x => [x.id, x.sha])).toEqual([
      [`krepi@${K0.slice(0, 7)}:docs/domains/vm/vm/contract.md`, K0], [`krepi@${K1.slice(0, 7)}:${PT}/proof.md#not-proved`, K1],
    ]);
    // The contracts the row names at a commit are pointers too.
    expect(s.pointers.map(p => [p.kind, p.path, p.sha])).toEqual([['contract', 'docs/domains/boot-platform/boot/contract.md', K1], ['contract', `${PT}/contract.md`, K1]]);
  });

  it('puts them after the findings and before the dependencies, and in the cap', async () => {
    const s = await json(T3);
    expect(s.segments.map(x => [x.kind, x.cut ?? 'whole'])).toEqual([
      ['task-row', 'whole'], ['finding', 'whole'], ['component', 'truncated'],
      ['dependency', 'dropped'], ['dependency', 'dropped'], ['dependency', 'dropped'],
    ]);
    // 20 bytes were left: `## Entry points` (16) and the blank line (1), not `- start` (8).
    const c = s.segments[2];
    expect(c).toMatchObject({ id: S('docs/domains/boot-platform/boot/contract.md', 'entry-points'), line: 3, endLine: 6, keptEndLine: 4, keptBytes: 17, text: '## Entry points\n\n' });
    expect(s.keptBytes).toBe(CAP - 3);
    expect(s.truncated).toBe(true);
  });

  it('writes the segments, the dropped ones and one line per component in the text output', async () => {
    const r = await slice([T1, '--data', data], { CASXI_REPOS: repos });
    expect(r.code).toBe(0);
    const out = r.stdout.split('\n');
    const boot = section(S('docs/domains/boot-platform/boot/contract.md', 'entry-points'));
    expect(out).toContain(`=== component ${boot.id}  krepi ${boot.src.path}:3-6 @${K1.slice(0, 7)}  26 bytes; component:krepi/boot, by heading`);
    expect(out).toContain(`=== component ${S('docs/architecture.md', 'layers')}  krepi docs/architecture.md:5-12 @${K1.slice(0, 7)}  ${section(S('docs/architecture.md', 'layers')).bytes} bytes; component:krepi/architecture, by anchor`);
    const lines = out.filter(l => l.startsWith('component  '));
    expect(lines).toEqual([
      'component  component:krepi/boot  1 section; row deliverable at',
      'component  component:krepi/page-tables  11 sections; row deliverable at, row D1 at, context progress/history/krepi/2026-11-01-f01-t01-start.md, record progress/history/krepi/2026-11-02-f01-t01-batch1.md:10 url',
      'component  component:krepi/architecture  1 section; row D1 at',
      'component  component:krepi/vm  0 sections; context progress/history/krepi/2026-11-01-f01-t01-start.md, record progress/history/krepi/2026-11-02-f01-t01-batch1.md:9 at',
    ]);
    // After the segments and the dropped ones, before the pointers.
    expect(out.indexOf(lines[0])).toBeGreaterThan(out.findIndex(l => l.startsWith('=== context ')));
    expect(out.indexOf(lines[3]) + 1).toBe(out.indexOf('pointers  2'));
    const t3 = (await slice([T3, '--data', data], { CASXI_REPOS: repos })).stdout.split('\n');
    expect(t3).toContain(`=== component ${boot.id}  krepi ${boot.src.path}:3-6 @${K1.slice(0, 7)}  truncated: lines 3-4 kept, 17 of 26 bytes; component:krepi/boot, by heading`);
    expect(t3.filter(l => l.startsWith('dropped  dependency'))).toHaveLength(3);
    // With dropped segments too, the component line comes after their lines and before the pointers.
    const bootLine = t3.indexOf('component  component:krepi/boot  1 section; row deliverable at');
    expect(bootLine).toBe(t3.findLastIndex(l => l.startsWith('dropped  ')) + 1);
    expect(t3[bootLine + 1]).toMatch(/^pointers {2}\d+$/);
  });

  it('has an empty component list for a task that names none', async () => {
    const s = await json(T2);
    expect(s.components).toEqual([]);
    expect(s.segments.some(x => x.kind === 'component')).toBe(false);
  });

  it('lists a section git cannot give as a pointer with the reason', async () => {
    const poly: Component = contracts.find((e): e is Component => e.id === 'component:kalyx/polynomials')!;
    const boot = section(S('docs/domains/boot-platform/boot/contract.md', 'entry-points'));
    const ghost = (name: string, sha: string, path: string, endLine = 3): [Component, Section] => {
      const id = `component:krepi/${name}`;
      const sec = { ...boot, id: `section:krepi:${path}#entry-points`, component: id, endLine, src: { ...boot.src, sha, path, endLine } };
      return [{ ...contracts.find((e): e is Component => e.id === 'component:krepi/boot')!, id, name, path: path.slice(0, path.lastIndexOf('/')), sections: [sec.id] }, sec];
    };
    const missingFile = ghost('ghost', K1, 'docs/domains/x/ghost/contract.md');
    const missingCommit = ghost('old', 'e'.repeat(40), 'docs/domains/x/old/contract.md');
    const short = ghost('short', K1, 'docs/domains/boot-platform/boot/contract.md', 99);
    short[1] = { ...short[1], id: `${short[1].id}-short` };
    short[0] = { ...short[0], sections: [short[1].id] };
    const names = [poly.id, missingFile[0].id, missingCommit[0].id, short[0].id];
    const t = task(T2, 8, { components: names.map(component => ({ component, refs: [{ source: 'row', cell: 'deliverable', form: 'at' }] })) });
    const b = build();
    const entities = [...b.entities.filter(e => e.id !== T2), t, ...missingFile, ...missingCommit, ...short];
    const dir = await writeBundle(join(tmp.dir, 'unreadable', 'data'), entities, b.docs, b.repos);
    const r = await slice([T2, '--data', dir, '--json'], { CASXI_REPOS: partial });
    expect(r.code).toBe(0);
    const s = JSON.parse(r.stdout) as Slice;
    expect(s.segments.some(x => x.kind === 'component')).toBe(false);
    expect(s.components.map(c => c.sections)).toEqual([1, 1, 1, 1]);
    expect(s.pointers.map(p => [p.kind, p.id, p.component, p.take, p.sha, p.bytes, p.note?.reason])).toEqual([
      ['component', 'section:kalyx:docs/components/polynomials/contract.md#interface', poly.id, 'heading', undefined, section2(poly).bytes, 'repository-unreadable'],
      ['component', missingFile[1].id, missingFile[0].id, 'heading', K1, boot.bytes, 'file-missing'],
      ['component', missingCommit[1].id, missingCommit[0].id, 'heading', undefined, boot.bytes, 'commit-missing'],
      ['component', short[1].id, short[0].id, 'heading', K1, boot.bytes, 'lines-missing'],
    ]);
    expect(s.pointers[3].note?.text).toBe(`docs/domains/boot-platform/boot/contract.md at ${K1.slice(0, 7)} has 6 lines, fewer than the section's lines 3-99`);
    const text = (await slice([T2, '--data', dir], { CASXI_REPOS: partial })).stdout;
    expect(text).toContain(`pointer  component ${missingFile[1].id}  krepi docs/domains/x/ghost/contract.md @${K1.slice(0, 7)}  ${boot.bytes} bytes  Entry points; ${missingFile[0].id}, by heading; docs/domains/x/ghost/contract.md is not a file of krepi at ${K1.slice(0, 7)}`);
    expect(text).toContain('pointer  component section:kalyx:docs/components/polynomials/contract.md#interface  kalyx docs/components/polynomials/contract.md  ');
  });

  it('reads only with rev-parse and the cat-file reader, and changes nothing in the repository', async () => {
    const dir = join(repos, 'krepi');
    const files = (): Record<string, string> => {
      const out: Record<string, string> = {};
      for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
        if (!e.isFile()) continue;
        const p = join(e.parentPath, e.name);
        out[relative(dir, p)] = createHash('sha256').update(readFileSync(p)).digest('hex');
      }
      return out;
    };
    const look = (...args: string[]) => execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd: dir, env: { ...GIT_ENV, GIT_OPTIONAL_LOCKS: '0' }, encoding: 'utf8' });
    const state = () => ({
      status: look('status', '--porcelain=v1', '--untracked-files=all'),
      refs: look('for-each-ref', '--format=%(refname) %(objectname)'),
      index: statSync(join(dir, '.git', 'index'), { bigint: true }).mtimeNs,
      files: files(),
    });
    // A working tree that differs from the commit read: a changed and an untracked file.
    writeFileSync(join(dir, PT, 'contract.md'), '# changed\n');
    writeFileSync(join(dir, 'untracked.md'), '# untracked\n');
    const before = state();
    expect(before.status).not.toBe('');
    const run = vi.spyOn(GitRepo.prototype, 'run');
    try {
      const s = await json(T1);
      expect(s.segments.filter(x => x.kind === 'component')).toHaveLength(13);
      // The committed text, not the working tree's.
      expect(s.segments.find(x => x.id === S(`${PT}/contract.md`, 'entry-points'))?.text).toBe(file(PT_CONTRACT, section(S(`${PT}/contract.md`, 'entry-points'))));
      expect(run.mock.calls.length).toBeGreaterThan(0);
      expect(new Set(run.mock.calls.map(([args]) => args[0]))).toEqual(new Set(['rev-parse']));
    } finally {
      run.mockRestore();
    }
    expect(state()).toEqual(before);
  });
});

/** The polynomials Interface section. */
function section2(c: Component): Section {
  return contracts.find((e): e is Section => e.kind === 'section' && e.component === c.id && e.anchor === 'interface')!;
}

describe('the anchor a reference writes', () => {
  it('drops the characters at its end that no anchor has, and decodes percent-escapes', () => {
    expect(sectionAnchor('docs/x/contract.md#scope,')).toBe('scope');
    expect(sectionAnchor('docs/x/contract.md#scope。')).toBe('scope');
    expect(sectionAnchor('docs/x/contract.md#entry-points；')).toBe('entry-points');
    expect(sectionAnchor('docs/x/requirements.md#%E8%BE%B9%E7%95%8C。')).toBe('边界');
    expect(sectionAnchor('docs/x/contract.md#d1_x-2')).toBe('d1_x-2');
    expect(sectionAnchor('docs/x/contract.md#v1.2')).toBe('v1.2');      // only at its end
    expect(sectionAnchor('docs/x/contract.md#,')).toBeUndefined();
    expect(sectionAnchor('docs/x/contract.md')).toBeUndefined();
  });
});

describe('the sections of context segments cut by the cap (DD-109)', () => {
  const T4 = 'krepi/0.1/F01/T04';
  const k1 = () => K1.slice(0, 7);
  // An entry by anchor, a whole file, lines (which give no section) and another anchor.
  const context = () => [
    `krepi@${k1()}:${PT}/contract.md#entry-points`,
    `krepi@${k1()}:${PT}/proof.md`,
    `krepi@${k1()}:${PT}/specification.md:3–5`,
    `krepi@${k1()}:${PT}/contract.md#open-obligations`,
  ];
  const head = `| ${T4} | page-tables 组件 | — | D1：`;
  const tail = ' | — | S |';

  /** A row of a prerequisite table in which T4's D1 waits (line 8 of the plan), with the edge the extractor reads from it. */
  const PRE_ROW = `| \`${T4}#D1\` | \`${T1}#D1\` | 前提 | 记 BLOCKED |`;
  const preEdge = { from: `${T4}#D1`, to: `${T1}#D1`, kind: 'criterion-prereq', structured: true, label: `${T1}#D1`, src: at('plans/krepi-0.1.md', 8) };

  /** The bundle of T4 alone, its row filled to `rowBytes` bytes (with its newline) when given; with `pre`, also the row above. */
  async function sliceT4(name: string, rowBytes?: number, pre = false): Promise<Slice> {
    const fill = rowBytes === undefined ? 1 : rowBytes - Buffer.byteLength(`${head}${tail}\n`);
    const plan = [...PLAN_HEAD, `${head}${'x'.repeat(fill)}${tail}`, ...(pre ? [PRE_ROW] : [])];
    const start = recordOf('progress/history/krepi/2026-11-04-f01-t04-start.md', 'start', '2026-11-04', T4, ['Start.'], context());
    const t = withComponents(task(T4, 7, { deliverable: 'page-tables 组件', records: [start.entity.id], ...(pre ? { criteria: [`${T4}#D1`] } : {}) }), [], [start]);
    const template = doc('templates/task-start.md', ['---', 'context: []', '---', '', '# 开工记录'], { frontMatter: { context: [] } });
    const docs = [doc('plans/krepi-0.1.md', plan), template, start];
    const entities: Entity[] = [
      { id: 'krepi@0.1', kind: 'version', title: 'krepi@0.1', project: 'krepi', milestones: [], checkpoints: [], scopeItems: [], stages: [], plan: 'plans/krepi-0.1.md' } as unknown as Entity,
      t, ...contracts, ...docs.map(d => d.entity),
    ];
    const dir = await writeBundle(join(tmp.dir, name, 'data'), entities, docs, [koineRepo(), repoInfo('krepi', K1), repoInfo('kalyx', X1)]);
    if (pre) {
      const core = JSON.parse(readFileSync(join(dir, 'core.json'), 'utf8')) as Record<string, unknown>;
      writeFileSync(join(dir, 'core.json'), JSON.stringify({ ...core, edges: [preEdge] }));
    }
    const r = await slice([T4, '--data', dir, '--json'], { CASXI_REPOS: repos });
    expect(r.stderr).toBe('');
    expect(r.code).toBe(0);
    return JSON.parse(r.stdout) as Slice;
  }
  const items = (s: Slice) => s.segments.filter(x => x.kind === 'component').map(x => [x.id.slice(x.id.indexOf(PT) + PT.length + 1), x.take, x.cut ?? 'whole']);
  const bytes = (s: Slice, kind: string) => s.segments.filter(x => x.kind === kind).reduce((n, x) => n + x.bytes, 0);

  it('leaves out what the context segments kept whole give, and nothing for lines', async () => {
    const s = await sliceT4('cap-none');
    expect(s.truncated).toBe(false);
    expect(items(s)).toEqual([
      ['contract.md#interface', 'heading', 'whole'], ['contract.md#state-fields', 'heading', 'whole'], ['contract.md#current-deviations', 'heading', 'whole'],
      ['requirements.md#scope-1', 'heading', 'whole'],
      // The lines entry gives the same lines of specification.md, but no section.
      ['specification.md#dependencies', 'heading', 'whole'],
    ]);
    expect(s.segments.filter(x => x.kind === 'context').map(x => [x.line, x.endLine, x.cut ?? 'whole'])).toEqual([[3, 12, 'whole'], [1, 13, 'whole'], [3, 5, 'whole'], [31, 34, 'whole']]);
    expect(s.components.map(c => [c.component, c.sections])).toEqual([['component:krepi/page-tables', 5]]);
  });

  it('takes them back first, in the order of the key, until the segments kept whole stay the same', async () => {
    const base = await sliceT4('cap-base');
    const record = bytes(base, 'record'), comp = bytes(base, 'component');
    const ctx = base.segments.filter(x => x.kind === 'context').map(x => x.bytes);
    // The first context segment just fits: the proof file is dropped, so its sections come back
    // ahead of the others, with those of the last entry; then the first no longer fits either.
    const s = await sliceT4('cap-all', CAP - comp - ctx[0] - record);
    expect(items(s).slice(0, 4)).toEqual([
      ['contract.md#entry-points', 'context', 'whole'], ['proof.md#unclosed-dependencies', 'context', 'whole'], ['proof.md#not-proved', 'context', 'whole'],
      ['contract.md#open-obligations', 'context', 'whole'],
    ]);
    expect(items(s).slice(4).map(([id, take]) => [id, take])).toEqual([
      ['contract.md#interface', 'heading'], ['contract.md#state-fields', 'heading'], ['contract.md#current-deviations', 'heading'],
      ['requirements.md#scope-1', 'heading'], ['specification.md#dependencies', 'heading'],
    ]);
    expect(s.segments.filter(x => x.kind === 'context').map(x => x.cut)).toEqual(['dropped', 'dropped', 'dropped', 'dropped']);
    expect(s.components[0].sections).toBe(9);
    const ep = s.segments.find(x => x.id === S(`${PT}/contract.md`, 'entry-points'))!;
    expect(ep).toMatchObject({ component: 'component:krepi/page-tables', take: 'context', anchor: 'entry-points', sha: K1, line: 3, endLine: 12 });

    // One byte over: only the last entry is cut, and its section comes back; the segments kept whole
    // still give theirs, the lines entry (now cut) none.
    const t = await sliceT4('cap-last', CAP - comp - ctx[0] - ctx[1] - ctx[2] - ctx[3] - record + 1);
    expect(items(t).map(([id, take]) => [id, take])).toEqual([
      ['contract.md#open-obligations', 'context'], ['contract.md#interface', 'heading'], ['contract.md#state-fields', 'heading'],
      ['contract.md#current-deviations', 'heading'], ['requirements.md#scope-1', 'heading'], ['specification.md#dependencies', 'heading'],
    ]);
    expect(t.segments.filter(x => x.kind === 'context').map(x => x.cut ?? 'whole')).toEqual(['whole', 'whole', 'truncated', 'dropped']);
  });

  it('counts the prerequisite rows, which come before the context segments, when it takes them back', async () => {
    const base = await sliceT4('cap-pre-base', undefined, true);
    expect(base.segments.filter(x => x.kind === 'prerequisite').map(x => [x.line, x.cut ?? 'whole'])).toEqual([[8, 'whole']]);
    const ctx = base.segments.filter(x => x.kind === 'context').map(x => x.bytes);
    // As one byte over above, with the row's bytes: only the last entry is cut, and its section comes back.
    const t = await sliceT4('cap-pre-last', CAP - bytes(base, 'component') - ctx[0] - ctx[1] - ctx[2] - ctx[3] - bytes(base, 'record') - bytes(base, 'prerequisite') + 1, true);
    expect(items(t).map(([id, take]) => [id, take])).toEqual([
      ['contract.md#open-obligations', 'context'], ['contract.md#interface', 'heading'], ['contract.md#state-fields', 'heading'],
      ['contract.md#current-deviations', 'heading'], ['requirements.md#scope-1', 'heading'], ['specification.md#dependencies', 'heading'],
    ]);
    expect(t.segments.filter(x => x.kind === 'prerequisite' || x.kind === 'context').map(x => [x.kind, x.cut ?? 'whole'])).toEqual([
      ['prerequisite', 'whole'], ['context', 'whole'], ['context', 'whole'], ['context', 'truncated'], ['context', 'dropped'],
    ]);
  });

  it('writes how a section was taken back in the text output', async () => {
    const base = await sliceT4('cap-text-base');
    const ctx = base.segments.filter(x => x.kind === 'context').map(x => x.bytes);
    const fill = CAP - bytes(base, 'component') - ctx[0] - ctx[1] - ctx[2] - ctx[3] - bytes(base, 'record') + 1;
    const s = await sliceT4('cap-text', fill);
    const oo = s.segments.find(x => x.take === 'context')!;
    const r = await slice([T4, '--data', join(tmp.dir, 'cap-text', 'data')], { CASXI_REPOS: repos });
    expect(r.stdout.split('\n')).toContain(`=== component ${oo.id}  krepi ${PT}/contract.md:31-34 @${k1()}  ${oo.bytes} bytes; component:krepi/page-tables, by context`);
  });
});
