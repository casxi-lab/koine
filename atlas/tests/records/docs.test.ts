// Fixtures: tests/fixtures/records/maintenance__2026-11-10-kyto-public.md is
// progress/history/maintenance/2026-11-10-kyto-public.md at casxi-build c7bdb98 (whole file); the
// other documents are written inline.

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Doc, Entity } from '../../shared/model.ts';
import { createContext, parseCtx, Snapshot } from '../../extractor/lib/context.ts';
import type { GitCommit } from '../../extractor/lib/git.ts';
import { parseMd } from '../../parse/md.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import {
  buildShards, docHistory, docKindOf, docProjectOf, docRefs, extractDocs, mainRepoOf, maskUrls, mergeDocEntities,
  parseDoc, resolveDocLink, searchTextOf, shardGroupOf, truncateUtf8, type DocsExtract,
} from '../../extractor/sources/docs.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
const ctx = parseCtx(SHA);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/records/${name}`, import.meta.url), 'utf8');

describe('kinds and projects by path', () => {
  it('classifies every directory of casxi-build', () => {
    const cases: [string, string][] = [
      ['plans/krepi-0.1.md', 'stage-plan'], ['plans/krepi.md', 'project-plan'], ['plans/krepi-target-scope.md', 'target-scope'],
      ['plans/krepi-target-v0.2.md', 'target-scope'], ['plans/krepi-target-v1.1.md', 'target-scope'], ['plans/krepi-target-codes.md', 'target-scope'],
      ['plans/roadmap.md', 'roadmap'], ['plans/krepi-id-migration.md', 'migration'], ['plans/id-migration.md', 'migration'],
      ['plans/archive/cas-0.5.md', 'archive'], ['progress/archive/system.md', 'archive'], ['progress/projects/kyto-0.1.md', 'status'],
      ['progress/README.md', 'progress'], ['progress/WORKSPACE.md', 'progress'], ['progress/history/linear.md', 'record'],
      ['progress/history/krepi/2026-11-11-f04-t08-start.md', 'record'], ['progress/data/kalyx-0.2/README.md', 'data'],
      ['docs/decisions/0036-kyma-into-kyto-and-hil.md', 'adr'], ['docs/proposals/cas-binary64.md', 'proposal'],
      ['docs/research/kosmo-target/a-shell.md', 'research'], ['docs/architecture/overview.md', 'architecture'],
      ['docs/governance/task-scoping.md', 'governance'], ['docs/product/capabilities.md', 'product'],
      ['templates/task-start.md', 'template'], ['AGENTS.md', 'governance'], ['CONTRIBUTING.md', 'governance'],
      ['README.md', 'readme'], ['tools/heavy/README.md', 'readme'], ['tools/heavy/DEPLOY.md', 'other'],
    ];
    for (const [path, kind] of cases) expect(docKindOf(path), path).toBe(kind);
  });

  it('derives the project where the path names one', () => {
    expect(docProjectOf('plans/kyto-0.1.md')).toBe('kyto');
    expect(docProjectOf('plans/archive/cas-0.5.md')).toBe('cas');
    expect(docProjectOf('progress/archive/system.md')).toBe('system');
    expect(docProjectOf('progress/projects/kalyx-0.2.md')).toBe('kalyx');
    expect(docProjectOf('progress/data/kalyx-0.2/README.md')).toBe('kalyx');
    expect(docProjectOf('docs/research/kosmo-target/a-shell.md')).toBe('kosmo');
    expect(docProjectOf('docs/proposals/krepi-device-trust.md')).toBe('krepi');
    expect(docProjectOf('progress/history/maintenance/2026-11-10-kyto-public.md')).toBe('build');
    expect(docProjectOf('progress/history/linear.md')).toBe('build');
    expect(docProjectOf('docs/proposals/object-wait.md')).toBeUndefined();
    expect(docProjectOf('docs/decisions/0036-kyma-into-kyto-and-hil.md')).toBeUndefined();
    expect(docProjectOf('plans/roadmap.md')).toBeUndefined();
    expect(['krepi', 'koine', 'cas', 'system', 'maintenance'].map(d => mainRepoOf(`progress/history/${d}/x.md`)))
      .toEqual(['krepi', 'casxi-build', 'casxi-cas', 'casxi-system', undefined]);
  });
});

describe('one document', () => {
  it('reads title, headings with anchors, size and kind', () => {
    const text = fixture('maintenance__2026-11-10-kyto-public.md');
    const { doc, diagnostics } = parseDoc('progress/history/maintenance/2026-11-10-kyto-public.md', text, ctx);
    expect(diagnostics).toEqual([]);
    expect(doc).toMatchObject({
      id: 'progress/history/maintenance/2026-11-10-kyto-public.md', kind: 'record', docKind: 'record', project: 'build',
      title: '2026-11-10：kyto 转公开', bytes: Buffer.byteLength(text), contentShard: '',
      src: { repo: 'casxi-build', path: 'progress/history/maintenance/2026-11-10-kyto-public.md', sha: SHA },
    });
    expect(doc.headings[0]).toEqual({ depth: 1, text: '2026-11-10：kyto 转公开', anchor: '2026-11-10kyto-转公开', line: 1 });
    expect(doc.headings.length).toBeGreaterThan(2);
    expect(doc.frontMatter).toBeUndefined();
  });

  it('keeps front matter and reports a broken block', () => {
    const ok = parseDoc('docs/decisions/0041-x.md', '---\nkind: adr\ndate: 2026-11-12\nprojects: [build]\n---\n\n# ADR-0041：x\n', ctx);
    expect(ok.doc.frontMatter).toEqual({ kind: 'adr', date: '2026-11-12', projects: ['build'] });
    expect(ok.doc.kind).toBe('adr');
    expect(ok.doc.headings).toEqual([{ depth: 1, text: 'ADR-0041：x', anchor: 'adr-0041x', line: 7 }]);
    const bad = parseDoc('docs/decisions/0041-x.md', '---\nkind: [adr\n---\n\n# ADR-0041：x\n', ctx);
    expect(bad.doc.frontMatter).toBeUndefined();
    expect(bad.diagnostics.map(d => d.code)).toEqual(['front-matter-invalid']);
    // The title count is sources/pages.ts's (tests/pages/pages.test.ts).
    expect(parseDoc('plans/x.md', 'no title\n', ctx).diagnostics.map(d => d.code)).toEqual([]);
  });

  it('search text has no Markdown syntax and is capped by bytes at a code point', () => {
    const md = parseMd('# 标题\n\n**粗体** 与 [链接](../x.md#a) 和 `code`，$x^2$。\n\n| a | b |\n| --- | --- |\n| 一 | 二 |\n');
    const text = searchTextOf(md);
    expect(text).toContain('粗体 与 链接 和 code，$x^2$。');
    expect(text).not.toMatch(/\*\*|\]\(|\|/);
    expect(truncateUtf8('abc中文', 5)).toBe('abc');
    expect(truncateUtf8('abc中文', 6)).toBe('abc中');
    expect(Buffer.byteLength(searchTextOf(parseMd(`# t\n\n${'中'.repeat(10000)}\n`), 20 * 1024))).toBeLessThanOrEqual(20 * 1024);
  });
});

describe('references', () => {
  it('masks link destinations and bare URLs, keeping offsets', () => {
    const line = '见 [决策 3](../decisions/0024-x.md#02-前) 与 https://github.com/erthoaers/casxi-cas/pull/52。';
    const masked = maskUrls(line);
    expect(masked).toHaveLength(line.length);
    expect(masked).not.toContain('#02');
    expect(masked).not.toContain('github');
    expect(resolveDocLink('progress/history/krepi/a.md', '../../../docs/decisions/0036-x.md#决策')).toBe('docs/decisions/0036-x.md');
    expect(resolveDocLink('progress/history/krepi/a.md', '2026-11-10-f03-t09-start.md')).toBe('progress/history/krepi/2026-11-10-f03-t09-start.md');
    expect(resolveDocLink('a.md', '#local')).toBeUndefined();
    expect(resolveDocLink('a.md', 'https://example.org/x.md')).toBeUndefined();
  });

  it('collects ids, document links (ADR files also as ADR ids) and GitHub URLs, one entry per target and line', () => {
    const path = 'progress/history/krepi/2026-11-11-x.md';
    const text = [
      '# 批次记录：krepi/0.1/F04/T08 批 1',
      '',
      '- 依据：[ADR-0040](../../../docs/decisions/0040-x.md)；[本记录](2026-11-11-x.md)；KD-140 与 KD-140。',
      '- 交付：krepi PR #43，合并为 main@`540baf6`；见 [锚点](#02-前复核)。',
      '- 链接：https://github.com/erthoaers/casxi-cas/pull/52 与 [开工](2026-11-11-y.md)、[缺失](missing.md)。',
    ].join('\n');
    const refs = docRefs(path, parseMd(text), { paths: new Set([path, 'docs/decisions/0040-x.md', 'progress/history/krepi/2026-11-11-y.md']), mainRepo: 'krepi' });
    expect(refs).toEqual([
      { target: 'krepi/0.1/F04/T08', line: 1 },
      { target: 'ADR-0040', line: 3 },
      { target: 'KD-140', line: 3 },
      { target: 'docs/decisions/0040-x.md', line: 3 },
      { target: 'krepi#43', line: 4 },
      { target: 'krepi@540baf6', line: 4 },
      { target: 'casxi-cas#52', line: 5 },
      { target: 'progress/history/krepi/2026-11-11-y.md', line: 5 },
    ]);
  });

  it('reads links pinned to a koine commit as links to the documents they name, with the commit', () => {
    const path = 'docs/research/kosmo-shell.md';
    const paths = new Set([path, 'docs/governance/metadata.md', 'docs/decisions/0042-x.md', 'archive/progress/history/cas/2026-10-10-x.md', 'plans/koine.md']);
    const text = [
      '# 研究', '',
      '- koine@`8977aa64`:docs/governance/metadata.md:120 与 casxi-build@3b869cb:plans/koine.md#用语。',
      '- [ADR-0042](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/docs/decisions/0042-x.md) 与 ADR-0042。',
      '- [归档](https://github.com/erthoaers/casxi-build/tree/0d68b462/progress/history/cas/2026-10-10-x.md)；koine@0d68b462:docs/research/kosmo-shell.md。',
      '- 不是文档：koine@0d68b462:scripts/check-docs.py:10、koine@0d68b462:docs/missing.md、krepi@0d68b46:docs/x.md。',
    ].join('\n');
    const refs = docRefs(path, parseMd(text), { paths });
    const pinned = refs.filter(r => r.commit !== undefined || /\.md$|^ADR-/.test(r.target));
    expect(pinned).toEqual([
      { target: 'docs/governance/metadata.md', line: 3, commit: '8977aa64' },
      { target: 'plans/koine.md', line: 3, commit: '3b869cb' },
      // The ADR's id on the same line takes the commit of the pinned link to its file.
      { target: 'ADR-0042', line: 4, commit: '0d68b4621eedac11ac664b4cb66e408e4483de03' },
      { target: 'docs/decisions/0042-x.md', line: 4, commit: '0d68b4621eedac11ac664b4cb66e408e4483de03' },
      // An archived file by its original path; the document itself is never a target.
      { target: 'progress/history/cas/2026-10-10-x.md', line: 5, commit: '0d68b462' },
    ]);
  });

  it('reads main@ in the frozen trees\' records by directory, a commit of koine\'s first-parent history as koine\'s', () => {
    const koine = 'ab12cd34ef56ab12cd34ef56ab12cd34ef56ab12';
    const text = ['# CAS 记录', '', '- 合并为 main@`27702c8c`；分支（自 main@`ab12cd34`）。', '- casxi-build main@`5555555`。'].join('\n');
    const read = (path: string) => docRefs(path, parseMd(text), { mainRepo: mainRepoOf(path), buildCommit: sha => koine.startsWith(sha) })
      .filter(r => /@[0-9a-f]{7}$/.test(r.target)).map(r => [r.line, r.target]);
    expect(read('progress/history/cas/2026-10-10-x.md')).toEqual([[3, 'casxi-build@ab12cd3'], [3, 'casxi-cas@27702c8'], [4, 'casxi-build@5555555']]);
    expect(read('progress/history/system/2026-10-10-x.md')).toEqual([[3, 'casxi-build@ab12cd3'], [3, 'casxi-system@27702c8'], [4, 'casxi-build@5555555']]);
    // Elsewhere the lookup is not consulted: a component's record reads the component.
    expect(read('progress/history/krepi/2026-11-10-x.md')).toEqual([[3, 'krepi@27702c8'], [3, 'krepi@ab12cd3'], [4, 'casxi-build@5555555']]);
  });

  it('reads requirement ids, with their ranges and lists, as no roadmap stage', () => {
    // progress/history/krepi/2026-11-16-v01-t00-start.md:113, 114 and 128 (shortened); the kalyx
    // and kyto records and ADR-0025 write the other shapes.
    const path = 'progress/history/krepi/2026-11-16-v01-t00-start.md';
    const text = [
      '    - 冻结需求清单为表 R 的 22 条：FDT-R01–R10、PGT-R01–R12。',
      '    - 对应表中 PGT-R05–R07、R09 关于适配层硬件效果的部分列为未覆盖。',
      '    - FDT-R02（不 panic）与 FDT-R10（确定性）的反例 STP。',
      '- D1：`TRM-R01`–`R05`；D3：CTX-R01、R02、R03、R04；需求 FLD-R01 至 R04 与 R12；POWER-R05/R06 一行。',
      '| ① | X2：FUN-R01、R02、R04–R06 | 调用 |',
      '- R04（硬件侧的器件选型）与 R05 阶段；R00–R06 的验收。',
    ].join('\n');
    const stages = docRefs(path, parseMd(text)).filter(r => /^R0\d$/.test(r.target));
    expect(stages).toEqual([
      { target: 'R00', line: 6 },
      { target: 'R04', line: 6 },
      { target: 'R05', line: 6 },
      { target: 'R06', line: 6 },
    ]);
  });

  it('reads a real record', () => {
    const path = 'progress/history/maintenance/2026-11-10-kyto-public.md';
    const refs = docRefs(path, parseMd(fixture('maintenance__2026-11-10-kyto-public.md')));
    const targets = new Set(refs.map(r => r.target));
    for (const t of ['ADR-0036', 'docs/decisions/0036-kyma-into-kyto-and-hil.md', 'ADR-0031', 'krepi/0.1/F00/T07']) expect(targets.has(t), t).toBe(true);
    expect(refs.every(r => r.target !== path)).toBe(true);
  });
});

describe('shards', () => {
  it('groups by area, packs within the limit, keeps an oversized document alone', () => {
    expect(shardGroupOf('progress/history/krepi/a.md')).toBe('history-krepi');
    expect(shardGroupOf('progress/history/linear.md')).toBe('history');
    expect(shardGroupOf('docs/decisions/0001-x.md')).toBe('docs-decisions');
    expect(shardGroupOf('plans/archive/x.md')).toBe('plans-archive');
    expect(shardGroupOf('progress/projects/krepi-0.1.md')).toBe('status');
    expect(shardGroupOf('README.md')).toBe('misc');
    const docs = [
      { id: 'plans/a.md', text: 'a'.repeat(400) },
      { id: 'plans/b.md', text: 'b'.repeat(400) },
      { id: 'plans/c.md', text: 'c'.repeat(2000) },
      { id: 'docs/decisions/0001-x.md', text: '决'.repeat(10) },
    ];
    const { shards, shardOf, oversized } = buildShards(docs, 700);
    expect(Object.keys(shards).sort()).toEqual(['docs-decisions-0', 'plans-0', 'plans-1', 'plans-2']);
    expect(shards['plans-0']).toEqual({ 'plans/a.md': 'a'.repeat(400) });
    expect(shardOf.get('plans/b.md')).toBe('plans-1');
    expect(oversized).toEqual(['plans/c.md']);
    for (const [name, s] of Object.entries(shards)) {
      if (name !== 'plans-2') expect(Buffer.byteLength(JSON.stringify(s))).toBeLessThanOrEqual(700);
    }
  });
});

describe('git history of documents', () => {
  const commit = (n: number, pr: number | undefined, changes: GitCommit['changes']): GitCommit => ({
    sha: String(n).repeat(40), parents: [], t: `2026-11-0${n}T10:00:00-08:00`, ct: n, author: '', authorEmail: '', subject: '', body: '',
    ...(pr ? { pr: { number: pr } } : {}), changes,
  });
  const ch = (status: 'A' | 'M' | 'R' | 'D', path: string, oldPath?: string) => ({ status, path, ...(oldPath ? { oldPath } : {}), blob: 'b'.repeat(40), oldBlob: 'a'.repeat(40), mode: '100644', oldMode: '100644' });

  it('follows renames and drops deleted paths', () => {
    const h = docHistory([
      commit(1, 10, [ch('A', 'a.md'), ch('A', 'gone.md')]),
      commit(2, undefined, [ch('M', 'a.md')]),
      commit(3, 12, [ch('R', 'b.md', 'a.md'), ch('D', 'gone.md')]),
    ]);
    expect([...h.keys()]).toEqual(['b.md']);
    expect(h.get('b.md')).toEqual({
      created: { t: '2026-11-01T10:00:00-08:00', commit: '1'.repeat(40), pr: 'casxi-build#10' },
      lastChanged: { t: '2026-11-03T10:00:00-08:00', commit: '3'.repeat(40), pr: 'casxi-build#12' },
    });
  });

  it('merges a Doc into the entity with the same id', () => {
    const doc = { id: 'p.md', kind: 'record', title: 'T', path: 'p.md', docKind: 'record', headings: [], bytes: 3, contentShard: 'history-0' } as Doc;
    const rec = { id: 'p.md', kind: 'record', title: 'T', recordKind: 'batch', prs: ['krepi#1'], contentShard: '' } as unknown as Entity;
    const merged = mergeDocEntities([doc, { id: 'q.md' } as Entity, rec]);
    expect(merged.map(e => e.id)).toEqual(['p.md', 'q.md']);
    expect(merged[0]).toMatchObject({ docKind: 'record', contentShard: 'history-0', recordKind: 'batch', prs: ['krepi#1'] });
  });
});

const BUILD_DIR = repoDir('casxi-build');

describe.skipIf(!isRepo(BUILD_DIR))('casxi-build at c7bdb98', () => {
  let out: DocsExtract;
  let close = () => {};
  beforeAll(async () => {
    const opened = await createContext({ keys: ['casxi-build'] });
    close = opened.close;
    const base = opened.ctx!;
    const snap = new Snapshot(base.build, SHA);
    out = await extractDocs({ ...base, buildHead: SHA, snap, src: (p, l, e, a) => snap.src(p, l, e, a) });
  });
  afterAll(() => close());

  it('indexes all 699 Markdown files', () => {
    const docs = out.part.entities as Doc[];
    expect(docs).toHaveLength(699);
    // c7bdb98 predates docs/governance/documents.md: no categories or lifecycles, which one info says.
    expect(out.part.diagnostics).toEqual([expect.objectContaining({ level: 'info', code: 'documents-rules-missing' })]);
    expect(docs.some(d => d.category !== undefined || d.lifecycle !== undefined)).toBe(false);
    const kinds: Record<string, number> = {};
    for (const d of docs) kinds[d.docKind] = (kinds[d.docKind] ?? 0) + 1;
    expect(kinds).toEqual({
      adr: 41, architecture: 14, archive: 18, data: 1, governance: 10, migration: 3, other: 1, product: 1, progress: 3,
      'project-plan': 4, proposal: 25, readme: 2, record: 514, research: 41, roadmap: 1, 'stage-plan': 5, status: 5,
      'target-scope': 4, template: 6,
    });
    expect(docs.every(d => d.created && d.lastChanged && d.title && d.headings.length > 0)).toBe(true);
    const close336 = docs.find(d => d.id === 'progress/history/kalyx/2026-11-11-f03-t00-close.md')!;
    expect(close336.created?.pr).toBe('casxi-build#336');
  });

  it('shards every document within 512 KB', () => {
    const docs = out.part.entities as Doc[];
    for (const d of docs) expect(out.shards[d.contentShard]?.[d.id], d.id).toBeDefined();
    for (const [name, s] of Object.entries(out.shards)) expect(Buffer.byteLength(JSON.stringify(s)), name).toBeLessThanOrEqual(512 * 1024);
    expect(Object.values(out.shards).reduce((n, s) => n + Object.keys(s).length, 0)).toBe(699);
  });

  it('builds search documents and backlinks', () => {
    expect(out.searchDocs).toHaveLength(699);
    expect(out.searchDocs.every(s => Buffer.byteLength(s.text) <= 20 * 1024 && s.title)).toBe(true);
    const from = (target: string) => new Set((out.backlinks[target] ?? []).map(b => b.from));
    expect(from('ADR-0036').has('progress/history/maintenance/2026-11-10-kyto-public.md')).toBe(true);
    expect(from('docs/decisions/0036-kyma-into-kyto-and-hil.md').has('progress/history/kyto/2026-11-10-reinstantiation.md')).toBe(true);
    expect(from('krepi/0.1/F04/T08').has('progress/projects/krepi-0.1.md')).toBe(true);
    expect(from('progress/history/krepi/2026-11-11-f04-t08-start.md').has('progress/projects/krepi-0.1.md')).toBe(true);
    // One entry per (target, line).
    for (const list of Object.values(out.backlinks)) {
      const keys = list.map(b => `${b.from}:${b.line}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});
