// The slice command on what pins koine files to a commit (koine 0.2's DD-145): context entries that
// name lines (`koine@<commit>:<path>:<lines>`, `casxi-build@…` too, and another repository's
// `<repository>@<commit>:<path>:<lines>`), read at the commit named, a file shorter than the lines
// as a pointer, a koine document named so as the context entry of its id (an archived one listed,
// not expanded, as unpinned); and the ADR, architecture
// and research pointers that backticked citations pinned to a commit give, as the same path does.
// Inputs: a small bundle built here and invented git repositories (tests/lib/temp-repo.ts) as
// CASXI_REPOS.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity, RepoInfo } from '../../shared/model.ts';
import type { Slice, SlicePointer } from '../../shared/slice.ts';
import { codePath, slice } from '../../slice/main.ts';
import { commitFiles, initRepo, tempDir } from '../lib/temp-repo.ts';
import { at, doc, koineRepo, record, writeBundle, type DocSpec } from './bundle.ts';

const T01 = 'krepi/0.1/F00/T01';
const text = (lines: string[]) => `${lines.join('\n')}\n`;
const bytesOf = (lines: string[]) => Buffer.byteLength(text(lines));

// koine at K0 (the commit the entries name) and K (the head the bundle read); krepi at C1.
const TOOL_K0 = ['export const a = 1;', 'export const b = 2;', 'export const c = 3;'];
const TOOL_K = ['export const a = 10;', 'export const b = 20;', 'export const c = 30;', 'export const d = 40;'];
const KOINE_K0 = ['# koine plan', '', '## Old', '', '- old rule'];
const KOINE = ['# koine plan', '', '## 任务行与执行', '', '- rule'];
const ADR1 = ['# ADR-0001：t1', '', 'Text.'];
const NOTES = ['# Notes', '', 'one', 'two'];

let repos: ReturnType<typeof tempDir>;
let K0: string, K: string, C1: string;
beforeAll(() => {
  repos = tempDir('slice-lines');
  const koine = join(repos.dir, 'casxi-build');
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  K0 = commitFiles(koine, {
    'atlas/tool.ts': text(TOOL_K0), 'plans/koine.md': text(KOINE_K0), 'docs/decisions/0001-t1.md': text(ADR1), 'docs/architecture/old.md': '# 旧\n\nz\n',
  }, 'k0');
  K = commitFiles(koine, { 'atlas/tool.ts': text(TOOL_K), 'plans/koine.md': text(KOINE) }, 'k');
  const krepi = join(repos.dir, 'krepi');
  initRepo(krepi, 'https://github.com/casxi-lab/krepi.git');
  C1 = commitFiles(krepi, { 'docs/notes.md': text(NOTES) }, 'one');
});
afterAll(() => repos.remove());

const repoInfo = (key: string, head: string): RepoInfo => ({ key, owner: 'casxi-lab', name: key, head, ref: 'origin/main', url: `https://github.com/casxi-lab/${key}` });

function adr(n: number, lines: string[]): DocSpec {
  return doc(`ADR-000${n}`, lines, {
    kind: 'adr', number: n, title: `t${n}`, docKind: 'adr', statusText: '', status: 'accepted', projects: [], header: [], relations: [],
    inbound: [], decisions: [], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: true,
  }, `docs/decisions/000${n}-t${n}.md`);
}

/** The bundle at koine's head K: T01's row cites pinned koine files; its start record names lines. */
function build(): { entities: Entity[]; docs: DocSpec[]; repos: RepoInfo[] } {
  const k0 = K0.slice(0, 8), c1 = C1.slice(0, 7);
  const context = [
    `koine@${k0}:atlas/tool.ts:2–3`,                  // koine's file at the commit named, not at the head
    `casxi-build@${k0}:atlas/tool.ts:1`,              // the key before the rename, one line
    `krepi@${c1}:docs/notes.md:2-3`,                  // another repository, the range written with -
    `krepi@${c1}:docs/notes.md:4–9`,                  // fewer lines than named: a pointer
    `koine@${k0}:plans/koine.md:1–3`,                 // a document of the bundle: through git at K0
    `koine@${k0}:docs/decisions/0001-t1.md:1`,        // names ADR-0001, so it is no pointer
    `koine@${k0}:docs/architecture/old.md:1–2`,       // archived since: listed, not expanded
  ];
  const plan = [
    '# krepi 0.1', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
    // 5: pinned citations in backticks, under both keys, with lines, a range and an anchor; another
    // repository's key, a pinned file that is no ADR, architecture or research document, and ADR-0001.
    `| ${T01} | 行段 | — | D1：\`koine@abcdef0:docs/decisions/0002-t2.md:3\`、\`casxi-build@abcdef01:docs/architecture/overview.md#x\`、\`koine@abcdef0123:docs/research/r.md:1–2\`、\`krepi@abcdef0:docs/research/r.md\`、\`koine@abcdef0:plans/koine.md:3\`、\`koine@abcdef0:docs/decisions/0001-t1.md\` | — | S |`,
  ];
  const start = record('progress/history/krepi/2026-11-02-f00-t01-start.md', 'start', '2026-11-02', T01, undefined, { context });
  const docs: DocSpec[] = [
    doc('plans/krepi-0.1.md', plan, { docKind: 'stage-plan', project: 'krepi' }),
    doc('plans/koine.md', KOINE, { docKind: 'project-plan', project: 'koine', title: 'koine plan' }),
    doc('docs/architecture/overview.md', ['# 总体', '', 'x'], { docKind: 'architecture', title: '总体施工图' }),
    doc('docs/research/r.md', ['# 研究', '', 'r'], { docKind: 'research', title: '研究' }),
    doc('docs/architecture/old.md', ['# 旧', '', 'z'], { docKind: 'architecture', title: '旧架构', lifecycle: 'archived' }, 'archive/docs/architecture/old.md'),
    adr(1, ADR1), adr(2, ['# ADR-0002：t2', '', 'More.']),
    start,
    doc('templates/task-start.md', ['---', 'kind: start', '---', '', '# 开工记录'], { docKind: 'template', frontMatter: { kind: 'start', context: ['待填写'] } }),
  ];
  const entities: Entity[] = [
    {
      id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', plan: 'plans/krepi-0.1.md', milestones: [], checkpoints: [], scopeItems: [], stages: [],
    } as unknown as Entity,
    {
      id: T01, kind: 'task', title: 'task T01', project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F', deliverable: '', deps: [],
      depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN', statusHistory: [], records: [start.entity.id],
      batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', 5),
    } as unknown as Entity,
    ...docs.map(d => d.entity),
  ];
  return { entities, docs, repos: [koineRepo(K), repoInfo('krepi', C1)] };
}

const tmp = tempDir('slice-lines-bundle');
afterAll(() => tmp.remove());
let data: string;
beforeAll(async () => {
  const b = build();
  data = await writeBundle(join(tmp.dir, 'data'), b.entities, b.docs, b.repos);
});

async function sliceOf(json = true): Promise<Slice | string> {
  const r = await slice([T01, '--data', data, ...(json ? ['--json'] : [])], { CASXI_REPOS: repos.dir });
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  return json ? (JSON.parse(r.stdout) as Slice) : r.stdout;
}

describe('context entries that name lines', () => {
  it('expands the lines at the commit named, koine files and other repositories alike', async () => {
    const s = await sliceOf() as Slice;
    const k0 = K0.slice(0, 8), c1 = C1.slice(0, 7);
    expect(s.context).toMatchObject({ entries: 7, expanded: 5 });
    expect(s.segments.filter(x => x.kind === 'context').map(x => [x.id, x.read, x.repo, x.path, x.sha, x.line, x.endLine, x.bytes, x.text])).toEqual([
      [`koine@${k0}:atlas/tool.ts:2–3`, 'git', 'casxi-build', 'atlas/tool.ts', K0, 2, 3, bytesOf(TOOL_K0.slice(1, 3)), text(TOOL_K0.slice(1, 3))],
      [`casxi-build@${k0}:atlas/tool.ts:1`, 'git', 'casxi-build', 'atlas/tool.ts', K0, 1, 1, bytesOf(TOOL_K0.slice(0, 1)), text(TOOL_K0.slice(0, 1))],
      [`krepi@${c1}:docs/notes.md:2-3`, 'git', 'krepi', 'docs/notes.md', C1, 2, 3, bytesOf(NOTES.slice(1, 3)), text(NOTES.slice(1, 3))],
      // The commit named, not the bundle's text at the head.
      [`koine@${k0}:plans/koine.md:1–3`, 'git', 'casxi-build', 'plans/koine.md', K0, 1, 3, bytesOf(KOINE_K0.slice(0, 3)), text(KOINE_K0.slice(0, 3))],
      [`koine@${k0}:docs/decisions/0001-t1.md:1`, 'git', 'casxi-build', 'docs/decisions/0001-t1.md', K0, 1, 1, bytesOf(ADR1.slice(0, 1)), text(ADR1.slice(0, 1))],
    ]);
  });

  it('lists an entry whose file has fewer lines as a pointer that says so', async () => {
    const s = await sliceOf() as Slice;
    const c1 = C1.slice(0, 7);
    expect(s.pointers.filter(p => p.kind === 'context')).toEqual<SlicePointer[]>([
      {
        kind: 'context', id: `krepi@${c1}:docs/notes.md:4–9`, title: 'Notes', repo: 'krepi', path: 'docs/notes.md', sha: C1, bytes: bytesOf(NOTES),
        note: { reason: 'lines-missing', text: `docs/notes.md at ${c1} has 4 lines, fewer than the entry's lines 4-9` },
      },
      {
        kind: 'context', id: `koine@${K0.slice(0, 8)}:docs/architecture/old.md:1–2`, title: '旧架构', repo: 'casxi-build', path: 'archive/docs/architecture/old.md',
        sha: K, bytes: bytesOf(['# 旧', '', 'z']), lifecycle: 'archived', note: { reason: 'lifecycle', text: 'not expanded: the default reading leaves out archived documents' },
      },
    ]);
    const t = (await sliceOf(false) as string).split('\n');
    expect(t).toContain(`=== context koine@${K0.slice(0, 8)}:atlas/tool.ts:2–3  casxi-build atlas/tool.ts:2-3 @${K0.slice(0, 7)}  ${bytesOf(TOOL_K0.slice(1, 3))} bytes`);
    expect(t).toContain(`pointer  context krepi@${c1}:docs/notes.md:4–9  krepi docs/notes.md @${c1}  ${bytesOf(NOTES)} bytes  Notes; docs/notes.md at ${c1} has 4 lines, fewer than the entry's lines 4-9`);
  });
});

describe('backticked citations pinned to a commit', () => {
  it('give the ADR, architecture and research pointers the same path gives, at the head the bundle read', async () => {
    const s = await sliceOf() as Slice;
    const head = { repo: 'casxi-build', sha: K };
    expect(s.pointers.filter(p => p.kind !== 'context')).toEqual<SlicePointer[]>([
      // Not ADR-0001, which a context entry names (at another commit); not another repository's key.
      { kind: 'adr', id: 'ADR-0002', title: 't2', ...head, path: 'docs/decisions/0002-t2.md', bytes: bytesOf(['# ADR-0002：t2', '', 'More.']) },
      { kind: 'architecture', id: 'docs/architecture/overview.md', title: '总体施工图', ...head, path: 'docs/architecture/overview.md', bytes: bytesOf(['# 总体', '', 'x']) },
      { kind: 'research', id: 'docs/research/r.md', title: '研究', ...head, path: 'docs/research/r.md', bytes: bytesOf(['# 研究', '', 'r']) },
    ]);
  });

  it('read as the path pinned, lines and anchor dropped', () => {
    expect(codePath('koine@4b001855:atlas/slice/main.ts:472–485')).toBe('atlas/slice/main.ts');
    expect(codePath('casxi-build@abcdef0:docs/research/r.md#n01')).toBe('docs/research/r.md');
    expect(codePath('krepi@abcdef0:docs/x.md')).toBeUndefined();
  });
});
