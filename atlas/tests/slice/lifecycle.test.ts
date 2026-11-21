// The slice command and the documents' lifecycles (koine's docs/governance/documents.md#生命周期,
// as the bundle carries them): a context entry that names an archived or a frozen document is a
// pointer that says so, not a segment; an entry that names a legacy document is expanded and names
// its successors; the mandatory layer's links to legacy, frozen and archived documents are pointers
// that say so; and the text output of each. A bundle without lifecycles is read as before
// (tests/slice/context.test.ts). Inputs: a small bundle built here; no repository is read.

import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import type { Slice, SliceNote, SlicePointer } from '../../shared/slice.ts';
import { slice } from '../../slice/main.ts';
import { tempDir } from '../lib/temp-repo.ts';
import { at, doc, koineRepo, record, SHA, writeBundle } from './bundle.ts';

const T = 'krepi/0.1/F00/T01';
const START = 'progress/history/krepi/2026-11-20-f00-t01-start.md';
const PLAN = [
  '# krepi 0.1', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
  `| ${T} | 切片 | — | D1：见 [旧](../docs/architecture/old.md)、[遗留](../docs/architecture/legacy.md)、[研究](../docs/research/frozen.md)、[现行](../docs/research/r.md) | — | S |`,
];
const LEGACY_G = ['# 遗留治理', '', '## a', '', '- 规则', '', '## b', '', '- 别的'];

const docs = [
  doc('plans/krepi-0.1.md', PLAN, { docKind: 'stage-plan', project: 'krepi', lifecycle: 'active' }),
  doc('docs/architecture/old.md', ['# 旧', '', 'z'], { docKind: 'architecture', title: '旧架构', lifecycle: 'archived' }, 'archive/docs/architecture/old.md'),
  doc('docs/architecture/legacy.md', ['# 遗留', '', 'y'], { docKind: 'architecture', title: '遗留架构', lifecycle: 'legacy', successor: ['krepi:docs/architecture.md'] }),
  doc('docs/research/frozen.md', ['# 冻结', '', 'f'], { docKind: 'research', title: '冻结研究', lifecycle: 'frozen' }),
  doc('docs/research/r.md', ['# 现行', '', 'r'], { docKind: 'research', title: '现行研究', lifecycle: 'reference' }),
  doc('docs/research/cas-x.md', ['# CAS x', '', 'c'], { docKind: 'research', title: 'CAS x', lifecycle: 'archived' }, 'archive/docs/research/cas-x.md'),
  doc('docs/governance/legacy-g.md', LEGACY_G, { docKind: 'governance', title: '遗留治理', lifecycle: 'legacy', successor: ['krepi:docs/rules.md', 'KD-1'] }),
  doc('docs/governance/frozen-g.md', ['# 冻结治理', '', 'g'], { docKind: 'governance', title: '冻结治理', lifecycle: 'frozen' }),
  doc('templates/task-start.md', ['---', 'kind: start', '---', '', '# 开工记录'], { docKind: 'template', frontMatter: { kind: 'start', context: ['待填写'] } }),
  record(START, 'start', '2026-11-20', T, undefined, { context: ['docs/research/cas-x.md', 'docs/governance/legacy-g.md#a', 'docs/governance/frozen-g.md'] }),
];
const task = {
  id: T, kind: 'task', title: 'task T01', project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F',
  deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'IN PROGRESS', result: 'NOT RUN',
  statusHistory: [], records: [START], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', 5),
} as unknown as Entity;

const tmp = tempDir('slice-lifecycle');
afterAll(() => tmp.remove());
let n = 0;
async function run(json: boolean): Promise<string> {
  const data = await writeBundle(join(tmp.dir, `b${n++}`, 'data'), [task, ...docs.map(d => d.entity)], docs, [koineRepo()]);
  const r = await slice([T, '--data', data, ...(json ? ['--json'] : [])], { CASXI_REPOS: join(tmp.dir, 'none') });
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  return r.stdout;
}
const bytes = (lines: string[]) => Buffer.byteLength(`${lines.join('\n')}\n`);
const head = { repo: 'casxi-build', sha: SHA };

describe('lifecycles in a slice', () => {
  it('lists frozen and archived context entries as pointers, expands a legacy one with its successors', async () => {
    const s = JSON.parse(await run(true)) as Slice;
    expect(s.segments.map(x => x.kind)).toEqual(['task-row', 'record', 'context']);
    const legacy = s.segments[2];
    expect(legacy).toMatchObject({
      id: 'docs/governance/legacy-g.md#a', read: 'bundle', anchor: 'a', lifecycle: 'legacy', successor: ['krepi:docs/rules.md', 'KD-1'],
      path: 'docs/governance/legacy-g.md', line: 3, endLine: 6,
    });
    expect(s.context).toMatchObject({ state: 'expanded', entries: 3, expanded: 1 });
    const not = (what: string): SliceNote => ({ reason: 'lifecycle', text: `not expanded: the default reading leaves out ${what} documents` });
    expect(s.pointers).toEqual<SlicePointer[]>([
      // The task row's links: archived, legacy (with its successors) and frozen documents say so; a reference one does not.
      { kind: 'architecture', id: 'docs/architecture/old.md', title: '旧架构', ...head, path: 'archive/docs/architecture/old.md', bytes: bytes(['# 旧', '', 'z']), lifecycle: 'archived' },
      { kind: 'architecture', id: 'docs/architecture/legacy.md', title: '遗留架构', ...head, path: 'docs/architecture/legacy.md', bytes: bytes(['# 遗留', '', 'y']), lifecycle: 'legacy', successor: ['krepi:docs/architecture.md'] },
      { kind: 'research', id: 'docs/research/frozen.md', title: '冻结研究', ...head, path: 'docs/research/frozen.md', bytes: bytes(['# 冻结', '', 'f']), lifecycle: 'frozen' },
      { kind: 'research', id: 'docs/research/r.md', title: '现行研究', ...head, path: 'docs/research/r.md', bytes: bytes(['# 现行', '', 'r']) },
      // The context entries that name an archived and a frozen document.
      { kind: 'context', id: 'docs/research/cas-x.md', title: 'CAS x', ...head, path: 'archive/docs/research/cas-x.md', bytes: bytes(['# CAS x', '', 'c']), lifecycle: 'archived', note: not('archived') },
      { kind: 'context', id: 'docs/governance/frozen-g.md', title: '冻结治理', ...head, path: 'docs/governance/frozen-g.md', bytes: bytes(['# 冻结治理', '', 'g']), lifecycle: 'frozen', note: not('frozen') },
    ]);
  });

  it('writes the lifecycles in the text output', async () => {
    const t = (await run(false)).split('\n');
    const k = SHA.slice(0, 7);
    expect(t[2]).toBe(`context  3 entries of ${START}: 1 expanded, 2 not (listed as pointers)`);
    expect(t).toContain(`=== context docs/governance/legacy-g.md#a  casxi-build docs/governance/legacy-g.md:3-6 @${k}  ${bytes(LEGACY_G.slice(2, 6))} bytes; legacy, successor krepi:docs/rules.md, KD-1`);
    expect(t).toContain(`pointer  architecture  casxi-build archive/docs/architecture/old.md @${k}  ${bytes(['# 旧', '', 'z'])} bytes  旧架构; archived`);
    expect(t).toContain(`pointer  architecture  casxi-build docs/architecture/legacy.md @${k}  ${bytes(['# 遗留', '', 'y'])} bytes  遗留架构; legacy, successor krepi:docs/architecture.md`);
    expect(t).toContain(`pointer  research  casxi-build docs/research/r.md @${k}  ${bytes(['# 现行', '', 'r'])} bytes  现行研究`);
    expect(t).toContain(`pointer  context docs/research/cas-x.md  casxi-build archive/docs/research/cas-x.md @${k}  ${bytes(['# CAS x', '', 'c'])} bytes  CAS x; archived; not expanded: the default reading leaves out archived documents`);
  });
});
