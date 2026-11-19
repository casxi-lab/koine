// The slice command's item 8 (the entries of the latest start record's `context` key) and its
// pointer layer (slice/main.ts, shared/slice.ts): each form of context entry (a koine document in
// the bundle, whole or a section; a koine file the bundle does not hold; another repository's file
// at a commit, whole or a section), each reason an entry is not expanded (anchor not found in the
// bundle and through git, repository unreadable, commit missing, file missing), the states of the
// key (skipped, no start record, no context key), each kind of pointer and each way it is cited, the
// files a context entry names left out of the pointers, and the text output of both; entries
// written with ./, an archived file by its original path, a directory, backticked contracts on a
// status page, ambiguous and partial path ends, and what is not a pointer. Inputs: small bundles
// built here and invented git repositories (tests/lib/temp-repo.ts) as CASXI_REPOS.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity, RepoInfo } from '../../shared/model.ts';
import type { Slice, SliceNote, SlicePointer, SliceSegment } from '../../shared/slice.ts';
import { codePath, linkTarget, parseContextEntry, sectionOf, slice } from '../../slice/main.ts';
import { commitFiles, initRepo, tempDir } from '../lib/temp-repo.ts';
import { at, doc, koineRepo, record, writeBundle, type DocSpec } from './bundle.ts';

const T01 = 'krepi/0.1/F00/T01', T02 = 'krepi/0.1/F00/T02', T03 = 'krepi/0.1/F00/T03', T04 = 'krepi/0.1/F00/T04';
const T05 = 'krepi/0.1/F00/T05';
const K00 = 'kyto/0.1/M00/T00';

// ------------------------------------------------------------------------------------------------
// Repositories: koine (files the bundle does not hold), krepi at two commits read and a later `main`
// the bundle did not read; kalyx has no checkout.

const README = ['# atlas', '', 'Intro.', '', '## Use', '', 'Run it.', '', '### Options', '', '- one', '', '## Deployment', '', 'Elsewhere.'];
const TOOL = ['export const a = 1;', '// end'];
// Names ADR-0002, which is no pointer: ADR numbers are read in koine documents only.
const ARCH = ['# Architecture', '', '## Boot sequence', '', 'Line one.', 'Line two, as ADR-0002 has it.'];
const BOOT_OLD = '# Boot contract\n\nEntries.\n';
const BOOT_NEW = '# Boot contract\n\nEntries, revised.\n';
const VM = '# VM 契约\n\n文本。\n';             // not ASCII: its size is in bytes, not characters
const text = (lines: string[]) => `${lines.join('\n')}\n`;

let repos: ReturnType<typeof tempDir>;
let K: string, C1: string, C2: string;
beforeAll(() => {
  repos = tempDir('slice-repos');
  const koine = join(repos.dir, 'casxi-build');
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  K = commitFiles(koine, { 'atlas/README.md': text(README), 'atlas/tool.ts': text(TOOL) }, 'koine');
  const krepi = join(repos.dir, 'krepi');
  initRepo(krepi, 'https://github.com/casxi-lab/krepi.git');
  C1 = commitFiles(krepi, { 'docs/architecture.md': text(ARCH), 'docs/domains/boot/boot/contract.md': BOOT_OLD }, 'one');
  C2 = commitFiles(krepi, {
    'docs/domains/boot/boot/contract.md': BOOT_NEW, 'docs/domains/vm/vm/contract.md': VM,
    // `twin/contract.md` ends two contracts' paths; `ole/contract.md` ends none (hole is not ole).
    'docs/domains/a/twin/contract.md': '# Twin A\n', 'docs/domains/b/twin/contract.md': '# Twin B\n', 'docs/domains/x/hole/contract.md': '# Hole\n',
  }, 'two');
  commitFiles(krepi, { 'docs/domains/vm/vm/contract.md': `${VM}Later.\n` }, 'three');
});
afterAll(() => repos.remove());

const ENV = () => ({ CASXI_REPOS: repos.dir });
const repoInfo = (key: string, head: string): RepoInfo => ({ key, owner: 'casxi-lab', name: key, head, ref: 'origin/main', url: `https://github.com/casxi-lab/${key}` });

// ------------------------------------------------------------------------------------------------
// The bundle

const KOINE_PLAN = [
  '# koine plan', '',                                        // 1
  '## 任务行与执行', '',                                     // 3
  '- rule a（ADR-0004）', '',                                // 5
  '### detail', '',                                          // 7
  '- rule b', '',                                            // 9
  '## TS 规则的读法', '',                                    // 11
  '- ts',                                                    // 13
];
const ADR3 = ['# ADR-0003：z', '', '## 背景', '', '- why', '', '## 决策', '', '1. do', '2. done'];

/** An ADR entity with the Doc fields of its file. */
function adr(n: number, lines = [`# ADR-000${n}：t${n}`, '', 'Text.']): DocSpec {
  return doc(`ADR-000${n}`, lines, {
    kind: 'adr', number: n, title: `t${n}`, docKind: 'adr', statusText: '', status: 'accepted', projects: [], header: [], relations: [],
    inbound: [], decisions: [], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: true,
  }, `docs/decisions/000${n}-t${n}.md`);
}

const CONTEXT = [
  'plans/koine.md#任务行与执行',                          // bundle, a section with a deeper heading inside
  'plans/koine.md#ts-规则的读法',                          // bundle, a section to the end of the file
  'docs/decisions/0003-t3.md#决策',                        // an ADR's file in the bundle (its text is keyed ADR-0003)
  'plans/koine.md',                                        // bundle, whole
  'atlas/README.md#use',                                   // koine through git, a section (anchor by lib/slug.ts)
  'atlas/tool.ts',                                         // koine through git, whole
  'krepi@C1:docs/architecture.md#boot-sequence',           // another repository at a commit, a section to the end
  'docs/architecture/microkernel.md',                      // bundle, whole; named, so not a pointer
  'krepi@C1:docs/domains/boot/boot/contract.md',           // a contract, named, so not a pointer at any commit
  'krepi@C1:docs/architecture.md#missing',                 // anchor not found through git
  'plans/koine.md#nope',                                   // anchor not found in the bundle
  'kalyx@1234567:docs/x.md',                               // no checkout of kalyx
  'krepi@abcdef0:docs/architecture.md',                    // no such commit
  'atlas/missing.md',                                      // no such file at koine's head
];

const PLAN = [
  '# krepi 0.1', '', '## 任务', '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
  // 7: T01 cites ADRs by number and by link, documents by link and backticked path; ADR-0003, the
  // microkernel page and the boot contract are named by its context entries.
  `| ${T01} | 切片 | — | D1：照 ADR-0001 与 ADR-0003，见 [决策](../docs/decisions/0002-t2.md#x)、[总体](../docs/architecture/overview.md)、\`docs/architecture/old.md\`、\`docs/research/r.md\`、\`docs/architecture/microkernel.md\`、[治理](../docs/governance/g.md)、\`docs/domains/boot/boot/contract.md\`、\`boot/contract.md:3\` | — | S |`,
  `| ${T02} | 无开工 | — | D1：写完。 | — | S |`,
  `| ${T03} | 无 context | — | D1：写完。 | — | S |`,
  // 10: T04 cites contracts in every form, and a bare contract.md.
  `| ${T04} | 契约 | — | D1：\`krepi@C1SHORT:docs/domains/boot/boot/contract.md:2\`；\`docs/domains/boot/boot/contract.md\`、\`boot/contract.md:3\`；[vm](https://github.com/casxi-lab/krepi/blob/main/docs/domains/vm/vm/contract.md#L3)；https://github.com/casxi-lab/krepi/blob/C1FULL/docs/domains/boot/boot/contract.md；krepi@abcdef0:docs/domains/boot/boot/contract.md；\`docs/domains/gone/gone/contract.md\`；kalyx@1234567:docs/components/a/contract.md；\`contract.md\` | — | S |`,
  // 11: T05 cites what its context entries name, a krepi file that is not a contract, and path ends.
  `| ${T05} | 其他 | — | D1：\`docs/architecture/old.md\`、ADR-0001、[notes](https://github.com/casxi-lab/krepi/blob/main/docs/notes.md)、\`twin/contract.md\`、\`ole/contract.md\` | — | S |`,
];
const STATUS = [
  '# krepi 0.1 状态', '', '| Task ID | 状态 | 结果 | 说明 |', '| --- | --- | --- | --- |',
  `| ${T05} | IN PROGRESS | NOT RUN | 见 \`docs/domains/vm/vm/contract.md\` |`,        // 5: a backticked contract on a status page
];
const KYTO_PLAN = [
  '# kyto 0.1', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
  `| ${K00} | 台架 | — | D1：\`docs/bench/contract.md\` | — | S |`,                        // 5
];

const task = (id: string, line: number, fields: Record<string, unknown> = {}) => ({
  id, kind: 'task', title: `task ${id.slice(-3)}`, project: 'krepi', version: 'krepi@0.1', milestone: id.slice(0, -4), stream: 'F',
  deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN',
  statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', line), ...fields,
}) as unknown as Entity;

/** The bundle at koine's head `K`, `template` the start-record template's front matter (null: no template). */
function build(template: Record<string, unknown> | null, koine: RepoInfo = koineRepo(K)): { entities: Entity[]; docs: DocSpec[]; repos: RepoInfo[] } {
  const sub = (l: string) => l.replace(/C1FULL/g, C1).replace(/C1SHORT/g, C1.slice(0, 9));
  const ctx = CONTEXT.map(e => e.replace('@C1:', `@${C1.slice(0, 7)}:`));
  const rec = {
    older: record('progress/history/krepi/2026-11-01-f00-t01-start.md', 'start', '2026-11-01', T01, undefined, { context: ['docs/governance/g.md'] }),
    start: record('progress/history/krepi/2026-11-02-f00-t01-start.md', 'start', '2026-11-02', T01, undefined, { context: ctx }),
    batch: record('progress/history/krepi/2026-11-03-f00-t01-batch1.md', 'batch', '2026-11-03', T01, '本批勾选：D1'),
    t03: record('progress/history/krepi/2026-11-02-f00-t03-start.md', 'start', '2026-11-02', T03),
    t04: record('progress/history/krepi/2026-11-04-f00-t04-batch1.md', 'batch', '2026-11-04', T04,
      `本批勾选：D1（\`docs/domains/other/other/contract.md\`、krepi@${C1.slice(0, 7)}:docs/domains/boot/boot/contract.md）`),
    t05: record('progress/history/krepi/2026-11-05-f00-t05-start.md', 'start', '2026-11-05', T05, undefined, {
      context: [
        './plans/koine.md#ts-规则的读法',                                  // ./ dropped: the bundle's text
        'docs/architecture/old.md',                                        // archived: by its original path, from the bundle
        './docs/decisions/0001-t1.md',                                     // ./ dropped: names ADR-0001
        `krepi@${C1.slice(0, 7)}:./docs/architecture.md#boot-sequence`,    // ./ dropped, through git
        `krepi@${C1.slice(0, 7)}:docs/domains`,                            // a directory, not a file
      ],
    }),
  };
  // A record has a project too, but its page is not a plan or status page.
  (rec.t04.entity as unknown as { project: string }).project = 'krepi';
  const docs: DocSpec[] = [
    doc('plans/krepi-0.1.md', PLAN.map(sub), { docKind: 'stage-plan', project: 'krepi' }),
    doc('plans/kyto-0.1.md', KYTO_PLAN, { docKind: 'stage-plan', project: 'kyto' }),
    doc('plans/koine.md', KOINE_PLAN, { docKind: 'project-plan', project: 'koine', title: 'koine plan' }),
    doc('docs/architecture/overview.md', ['# 总体', '', 'x'], { docKind: 'architecture', title: '总体施工图' }),
    doc('docs/architecture/microkernel.md', ['# 微内核', '', 'y'], { docKind: 'architecture', title: '微内核架构' }),
    doc('docs/architecture/old.md', ['# 旧', '', 'z'], { docKind: 'architecture', title: '旧架构' }, 'archive/docs/architecture/old.md'),
    doc('docs/research/r.md', ['# 研究', '', 'r'], { docKind: 'research', title: '研究' }),
    doc('docs/governance/g.md', ['# 治理'], { docKind: 'governance', title: '治理' }),
    doc('progress/projects/krepi-0.1.md', STATUS, { docKind: 'status', project: 'krepi' }),
    adr(1), adr(2), adr(3, ADR3), adr(4),
    ...Object.values(rec),
    ...(template ? [doc('templates/task-start.md', ['---', 'kind: start', '---', '', '# 开工记录'], { docKind: 'template', frontMatter: template })] : []),
  ];
  const entities: Entity[] = [
    {
      id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', plan: 'plans/krepi-0.1.md', statusPage: 'progress/projects/krepi-0.1.md',
      milestones: [], checkpoints: [], scopeItems: [], stages: [],
    } as unknown as Entity,
    task(T01, 7, { records: [rec.older.entity.id, rec.start.entity.id, rec.batch.entity.id] }),
    task(T02, 8),
    task(T03, 9, { records: [rec.t03.entity.id] }),
    task(T04, 10, { records: [rec.t04.entity.id] }),
    task(T05, 11, { records: [rec.t05.entity.id] }),
    task(K00, 5, { project: 'kyto', version: 'kyto@0.1', src: at('plans/kyto-0.1.md', 5) }),
    ...docs.map(d => d.entity),
  ];
  return { entities, docs, repos: [koine, repoInfo('krepi', C2), repoInfo('kalyx', '1'.repeat(40))] };
}

const tmp = tempDir('slice-context');
afterAll(() => tmp.remove());
let n = 0;
async function sliceOf(id: string, template: Record<string, unknown> | null = { kind: 'start', context: ['待填写'] }, koine?: RepoInfo, json = true) {
  const b = build(template, koine);
  const data = await writeBundle(join(tmp.dir, `b${n++}`, 'data'), b.entities, b.docs, b.repos);
  const r = await slice([id, '--data', data, ...(json ? ['--json'] : [])], ENV());
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  return json ? (JSON.parse(r.stdout) as Slice) : r.stdout;
}

/** Bytes of lines, each with its newline. */
const bytesOf = (lines: string[]) => Buffer.byteLength(text(lines));
const contextSegs = (s: Slice) => s.segments.filter(x => x.kind === 'context');
const brief = (x: SliceSegment) => [x.id, x.read, x.repo, x.path, x.sha, x.line, x.endLine, x.bytes];

// ------------------------------------------------------------------------------------------------

describe('context entries (item 8)', () => {
  it('expands each entry in the order written: bundle sections and files, git sections and files', async () => {
    const s = await sliceOf(T01) as Slice;
    expect(s.context).toEqual({
      state: 'expanded', record: 'progress/history/krepi/2026-11-02-f00-t01-start.md', entries: 14, expanded: 9,
      text: '14 entries of progress/history/krepi/2026-11-02-f00-t01-start.md: 9 expanded, 5 not (listed as pointers)',
    });
    const c1 = C1.slice(0, 7);
    expect(contextSegs(s).map(brief)).toEqual([
      // To the line before the next heading of the same or a higher level; a deeper one is inside.
      ['plans/koine.md#任务行与执行', 'bundle', 'casxi-build', 'plans/koine.md', K, 3, 10, bytesOf(KOINE_PLAN.slice(2, 10))],
      // To the last line of the file: the empty string after the final newline is no line.
      ['plans/koine.md#ts-规则的读法', 'bundle', 'casxi-build', 'plans/koine.md', K, 11, 13, bytesOf(KOINE_PLAN.slice(10))],
      ['docs/decisions/0003-t3.md#决策', 'bundle', 'casxi-build', 'docs/decisions/0003-t3.md', K, 7, 10, bytesOf(ADR3.slice(6))],
      ['plans/koine.md', 'bundle', 'casxi-build', 'plans/koine.md', K, 1, 13, bytesOf(KOINE_PLAN)],
      // A koine file the bundle does not hold: through git at the head the bundle read.
      ['atlas/README.md#use', 'git', 'casxi-build', 'atlas/README.md', K, 5, 12, bytesOf(README.slice(4, 12))],
      ['atlas/tool.ts', 'git', 'casxi-build', 'atlas/tool.ts', K, 1, 2, bytesOf(TOOL)],
      // Another repository at the commit the entry names (abbreviated there), not at its head.
      [`krepi@${c1}:docs/architecture.md#boot-sequence`, 'git', 'krepi', 'docs/architecture.md', C1, 3, 6, bytesOf(ARCH.slice(2))],
      ['docs/architecture/microkernel.md', 'bundle', 'casxi-build', 'docs/architecture/microkernel.md', K, 1, 3, bytesOf(['# 微内核', '', 'y'])],
      [`krepi@${c1}:docs/domains/boot/boot/contract.md`, 'git', 'krepi', 'docs/domains/boot/boot/contract.md', C1, 1, 3, Buffer.byteLength(BOOT_OLD)],
    ]);
    const use = contextSegs(s)[4];
    expect(use).toMatchObject({ kind: 'context', anchor: 'use', keptBytes: use.bytes, text: text(README.slice(4, 12)) });
    // Item 8 comes after items 1-7.
    expect(s.segments.findIndex(x => x.kind === 'context')).toBe(s.segments.length - 9);
    expect(s.bytes).toBe(s.segments.reduce((t, x) => t + x.bytes, 0));
  });

  it('lists each entry it cannot read as a pointer that says why', async () => {
    const s = await sliceOf(T01) as Slice;
    const c1 = C1.slice(0, 7);
    expect(s.pointers.filter(p => p.kind === 'context')).toEqual([
      {
        kind: 'context', id: `krepi@${c1}:docs/architecture.md#missing`, title: 'Architecture', repo: 'krepi', path: 'docs/architecture.md',
        sha: C1, bytes: bytesOf(ARCH), note: { reason: 'anchor-not-found', text: 'no heading of docs/architecture.md has the anchor missing' },
      },
      {
        kind: 'context', id: 'plans/koine.md#nope', title: 'koine plan', repo: 'casxi-build', path: 'plans/koine.md', sha: K, bytes: bytesOf(KOINE_PLAN),
        note: { reason: 'anchor-not-found', text: 'no heading of plans/koine.md has the anchor nope' },
      },
      {
        kind: 'context', id: 'kalyx@1234567:docs/x.md', repo: 'kalyx', path: 'docs/x.md',
        note: { reason: 'repository-unreadable', text: 'repository kalyx is not readable: there is no git checkout of it' },
      },
      {
        kind: 'context', id: 'krepi@abcdef0:docs/architecture.md', repo: 'krepi', path: 'docs/architecture.md',
        note: { reason: 'commit-missing', text: 'commit abcdef0 is not in repository krepi' },
      },
      {
        kind: 'context', id: 'atlas/missing.md', repo: 'casxi-build', path: 'atlas/missing.md', sha: K,
        note: { reason: 'file-missing', text: `atlas/missing.md is not a file of casxi-build at ${K.slice(0, 7)}` },
      },
    ]);
  });

  it('reads the latest start record; notes a task without one, or without the key', async () => {
    // The older start record names docs/governance/g.md; only the latest is read.
    expect(contextSegs(await sliceOf(T01) as Slice).some(x => x.path === 'docs/governance/g.md')).toBe(false);
    expect((await sliceOf(T02) as Slice).context).toEqual({ state: 'no-start-record', text: 'none: the task has no start record' });
    expect((await sliceOf(T03) as Slice).context).toEqual({
      state: 'no-context', record: 'progress/history/krepi/2026-11-02-f00-t03-start.md',
      text: 'none: progress/history/krepi/2026-11-02-f00-t03-start.md has no context key',
    });
  });

  it('skips the key when the bundle predates it: the template has no context key, or there is none', async () => {
    for (const template of [{ kind: 'start', task: '待填写' }, null]) {
      const s = await sliceOf(T01, template) as Slice;
      expect(s.context).toEqual({ state: 'skipped', text: 'skipped: the front matter of templates/task-start.md in the bundle has no context key' });
      expect(contextSegs(s)).toEqual([]);
      // Nothing is named, so the files the row cites are pointers again.
      expect(s.pointers.map(p => p.id)).toEqual(expect.arrayContaining(['ADR-0003', 'docs/architecture/microkernel.md']));
      expect(s.pointers.some(p => p.kind === 'context')).toBe(false);
    }
  });

  it('reads koine files the bundle does not hold at its HEAD for a worktree bundle', async () => {
    const w = await sliceOf(T01, { context: [] }, koineRepo(K, 'worktree')) as Slice;
    expect(contextSegs(w).find(x => x.id === 'atlas/tool.ts')).toMatchObject({ read: 'git', sha: K, line: 1, endLine: 2 });
  });
});

describe('pointers', () => {
  it('lists the ADRs, architecture and research documents a slice cites, once each, not expanded', async () => {
    const s = await sliceOf(T01) as Slice;
    const head = { repo: 'casxi-build', sha: K };
    const of = (d: DocSpec) => (d.entity as unknown as { bytes: number }).bytes;
    expect(s.pointers.filter(p => p.kind !== 'context')).toEqual([
      // By number (ADR-0001), by a link to its file (ADR-0002), in a context segment (ADR-0004);
      // ADR-0003 is named by a context entry.
      { kind: 'adr', id: 'ADR-0001', title: 't1', ...head, path: 'docs/decisions/0001-t1.md', bytes: of(adr(1)) },
      { kind: 'adr', id: 'ADR-0002', title: 't2', ...head, path: 'docs/decisions/0002-t2.md', bytes: of(adr(2)) },
      { kind: 'adr', id: 'ADR-0004', title: 't4', ...head, path: 'docs/decisions/0004-t4.md', bytes: of(adr(4)) },
      // By link, and an archived one by its original path; not the governance page; not the
      // microkernel page, which a context entry names.
      { kind: 'architecture', id: 'docs/architecture/overview.md', title: '总体施工图', ...head, path: 'docs/architecture/overview.md', bytes: bytesOf(['# 总体', '', 'x']) },
      { kind: 'architecture', id: 'docs/architecture/old.md', title: '旧架构', ...head, path: 'archive/docs/architecture/old.md', bytes: bytesOf(['# 旧', '', 'z']) },
      { kind: 'research', id: 'docs/research/r.md', title: '研究', ...head, path: 'docs/research/r.md', bytes: bytesOf(['# 研究', '', 'r']) },
      // No contract: the boot contract, by either path, is named by a context entry.
    ]);
  });

  it('reads contracts through git in every form they are cited, at the commit cited or the head', async () => {
    const s = await sliceOf(T04) as Slice;
    const boot = 'docs/domains/boot/boot/contract.md';
    expect(s.pointers).toEqual<SlicePointer[]>([
      // repository@commit:path (abbreviated; the commit resolves); the GitHub link to the same commit is the same pointer.
      { kind: 'contract', id: `krepi@${C1}:${boot}`, title: 'Boot contract', repo: 'krepi', path: boot, sha: C1, bytes: Buffer.byteLength(BOOT_OLD) },
      // A backticked path on a plan page, at the head the bundle read; the short `boot/contract.md` is the same file.
      { kind: 'contract', id: `krepi@${C2}:${boot}`, title: 'Boot contract', repo: 'krepi', path: boot, sha: C2, bytes: Buffer.byteLength(BOOT_NEW) },
      // A GitHub link to a branch: the head the bundle read, not the branch now.
      { kind: 'contract', id: `krepi@${C2}:docs/domains/vm/vm/contract.md`, title: 'VM 契约', repo: 'krepi', path: 'docs/domains/vm/vm/contract.md', sha: C2, bytes: Buffer.byteLength(VM) },
      // Unknown sizes, with the reason.
      {
        kind: 'contract', id: `krepi@abcdef0:${boot}`, repo: 'krepi', path: boot,
        note: { reason: 'commit-missing', text: 'commit abcdef0 is not in repository krepi' },
      },
      {
        kind: 'contract', id: `krepi@${C2}:docs/domains/gone/gone/contract.md`, repo: 'krepi', path: 'docs/domains/gone/gone/contract.md', sha: C2,
        note: { reason: 'file-missing', text: `docs/domains/gone/gone/contract.md is not a file of krepi at ${C2.slice(0, 7)}` },
      },
      {
        kind: 'contract', id: 'kalyx@1234567:docs/components/a/contract.md', repo: 'kalyx', path: 'docs/components/a/contract.md',
        note: { reason: 'repository-unreadable', text: 'repository kalyx is not readable: there is no git checkout of it' },
      },
      // Not the bare `contract.md`, and not a backticked path in a record (only on plan and status pages).
    ]);
    // Nothing of a pointer is in the layer.
    expect(s.segments.map(x => x.kind)).toEqual(['task-row', 'record']);
  });

  it('notes a backticked contract of a repository the bundle did not read', async () => {
    const s = await sliceOf(K00) as Slice;
    expect(s.pointers).toEqual([{
      kind: 'contract', id: 'kyto:docs/bench/contract.md', repo: 'kyto', path: 'docs/bench/contract.md',
      note: { reason: 'repository-unreadable', text: 'the bundle did not read repository kyto' },
    }]);
  });

  it('drops ./ from entries, finds archived files, and lists only what the rules name', async () => {
    const s = await sliceOf(T05) as Slice;
    const c1 = C1.slice(0, 7), c2 = C2.slice(0, 7);
    expect(s.segments.map(x => x.kind)).toEqual(['task-row', 'status-row', 'record', 'context', 'context', 'context', 'context']);
    expect(contextSegs(s).map(brief)).toEqual([
      ['./plans/koine.md#ts-规则的读法', 'bundle', 'casxi-build', 'plans/koine.md', K, 11, 13, bytesOf(KOINE_PLAN.slice(10))],
      ['docs/architecture/old.md', 'bundle', 'casxi-build', 'archive/docs/architecture/old.md', K, 1, 3, bytesOf(['# 旧', '', 'z'])],
      ['./docs/decisions/0001-t1.md', 'bundle', 'casxi-build', 'docs/decisions/0001-t1.md', K, 1, 3, bytesOf(['# ADR-0001：t1', '', 'Text.'])],
      [`krepi@${c1}:./docs/architecture.md#boot-sequence`, 'git', 'krepi', 'docs/architecture.md', C1, 3, 6, bytesOf(ARCH.slice(2))],
    ]);
    const missing = (path: string, at: string): SliceNote => ({ reason: 'file-missing', text: `${path} is not a file of krepi at ${at}` });
    expect(s.pointers).toEqual<SlicePointer[]>([
      // Not ADR-0001 or the archived page, which the entries name; not the GitHub link to a krepi file
      // that is not a contract; not ADR-0002, which only the krepi file names. Then the end of two
      // contracts' paths, and of none (`ole/contract.md` does not end `.../hole/contract.md`).
      { kind: 'contract', id: `krepi@${C2}:twin/contract.md`, repo: 'krepi', path: 'twin/contract.md', sha: C2, note: missing('twin/contract.md', c2) },
      { kind: 'contract', id: `krepi@${C2}:ole/contract.md`, repo: 'krepi', path: 'ole/contract.md', sha: C2, note: missing('ole/contract.md', c2) },
      // A backticked contract on the status page, at the head the bundle read.
      { kind: 'contract', id: `krepi@${C2}:docs/domains/vm/vm/contract.md`, title: 'VM 契约', repo: 'krepi', path: 'docs/domains/vm/vm/contract.md', sha: C2, bytes: Buffer.byteLength(VM) },
      // A directory is not a file.
      { kind: 'context', id: `krepi@${c1}:docs/domains`, repo: 'krepi', path: 'docs/domains', sha: C1, note: missing('docs/domains', c1) },
    ]);
    const t = (await sliceOf(T05, undefined, undefined, false) as string).split('\n');
    expect(t).toContain(`pointer  contract  krepi docs/domains/vm/vm/contract.md @${c2}  ${Buffer.byteLength(VM)} bytes  VM 契约`);
    expect(t).toContain(`pointer  contract  krepi twin/contract.md @${c2}  unknown bytes; twin/contract.md is not a file of krepi at ${c2}`);
  });

  it('writes the context line, the context segments and the pointers in the text output', async () => {
    const out = (await sliceOf(T01, null, undefined, false) as string).split('\n');
    expect(out[2]).toBe('context  skipped: the front matter of templates/task-start.md in the bundle has no context key');
    const t = (await sliceOf(T01, { context: [] }, undefined, false) as string).split('\n');
    const k = K.slice(0, 7);
    expect(t[2]).toBe('context  14 entries of progress/history/krepi/2026-11-02-f00-t01-start.md: 9 expanded, 5 not (listed as pointers)');
    const use = t.indexOf(`=== context atlas/README.md#use  casxi-build atlas/README.md:5-12 @${k}  ${bytesOf(README.slice(4, 12))} bytes`);
    expect(use).toBeGreaterThan(2);
    expect(t.slice(use + 1, use + 9)).toEqual(README.slice(4, 12));
    const p = t.indexOf('pointers  11');
    expect(p).toBeGreaterThan(use);
    expect(t.slice(p + 1, p + 2)).toEqual([`pointer  adr ADR-0001  casxi-build docs/decisions/0001-t1.md @${k}  ${bytesOf(['# ADR-0001：t1', '', 'Text.'])} bytes  t1`]);
    expect(t).toContain(`pointer  architecture  casxi-build archive/docs/architecture/old.md @${k}  ${bytesOf(['# 旧', '', 'z'])} bytes  旧架构`);
    expect(t).toContain('pointer  context kalyx@1234567:docs/x.md  kalyx docs/x.md  unknown bytes; repository kalyx is not readable: there is no git checkout of it');
    expect(t).toContain(`pointer  context plans/koine.md#nope  casxi-build plans/koine.md @${k}  ${bytesOf(KOINE_PLAN)} bytes  koine plan; no heading of plans/koine.md has the anchor nope`);
    expect(t.at(-1)).toBe('');
  });
});

describe('reading entries and citations', () => {
  it('splits entries into repository, commit, path and anchor', () => {
    expect(parseContextEntry('plans/koine.md#ts-规则的读法')).toEqual({ entry: 'plans/koine.md#ts-规则的读法', repo: 'casxi-build', path: 'plans/koine.md', anchor: 'ts-规则的读法' });
    expect(parseContextEntry('atlas/query/main.ts')).toEqual({ entry: 'atlas/query/main.ts', repo: 'casxi-build', path: 'atlas/query/main.ts' });
    expect(parseContextEntry('krepi@e099b40:docs/formal-verification.md#test-vectors')).toEqual({
      entry: 'krepi@e099b40:docs/formal-verification.md#test-vectors', repo: 'krepi', rev: 'e099b40', path: 'docs/formal-verification.md', anchor: 'test-vectors',
    });
    // A leading ./ (the check lets it through) is dropped; the entry stays as written.
    expect(parseContextEntry('./plans/koine.md#x')).toEqual({ entry: './plans/koine.md#x', repo: 'casxi-build', path: 'plans/koine.md', anchor: 'x' });
    expect(parseContextEntry('krepi@e099b40:././docs/x.md')).toEqual({ entry: 'krepi@e099b40:././docs/x.md', repo: 'krepi', rev: 'e099b40', path: 'docs/x.md' });
  });

  it('finds sections by anchor, percent-encoded too', () => {
    const hs = [{ depth: 1, anchor: 'a', line: 1 }, { depth: 2, anchor: '决策', line: 3 }, { depth: 3, anchor: 'c', line: 5 }, { depth: 2, anchor: 'd', line: 8 }];
    expect(sectionOf(hs, '决策', 10)).toEqual({ line: 3, endLine: 7 });
    expect(sectionOf(hs, '%E5%86%B3%E7%AD%96', 10)).toEqual({ line: 3, endLine: 7 });
    expect(sectionOf(hs, 'c', 10)).toEqual({ line: 5, endLine: 7 });
    expect(sectionOf(hs, 'd', 10)).toEqual({ line: 8, endLine: 10 });
    expect(sectionOf(hs, 'x', 10)).toBeUndefined();
  });

  it('resolves relative links and backticked paths', () => {
    expect(linkTarget('progress/projects/koine-0.1.md', '../../docs/decisions/0056-x.md#d1')).toBe('docs/decisions/0056-x.md');
    expect(linkTarget('plans/koine.md', '/docs/architecture/a.md')).toBe('docs/architecture/a.md');
    expect(linkTarget('plans/koine.md', 'koine-0.1.md?plain=1')).toBe('plans/koine-0.1.md');
    for (const url of ['https://github.com/x', '#here', '../../outside.md', 'mailto:a@b']) expect(linkTarget('plans/koine.md', url)).toBeUndefined();
    expect(codePath('docs/domains/x/contract.md:369–381')).toBe('docs/domains/x/contract.md');
    expect(codePath('./docs/research/r.md#n01')).toBe('docs/research/r.md');
    for (const span of ['krepi@abc1234:docs/x.md', 'two words', 'https://x/y']) expect(codePath(span)).toBeUndefined();
  });
});
