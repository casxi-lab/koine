// The table spec (extractor/lib/spec.ts): the `## 表类型` section and the two key tables of koine's
// docs/governance/metadata.md, read at the commit the extractor reads. The readers take every
// header, enumeration and key from it: a header changed only in the page's spec is read under its
// new name (by a parser in a run with that spec, and by the whole extractor on a repository whose
// page says so), the old one no longer; the old headers of lib/legacy.ts are read only on pages
// that are not current; without the section nothing is read.
//
// Fixtures: tests/fixtures/lib/metadata.md (koine's docs/governance/metadata.md beside atlas/);
// invented repositories (tests/lib/temp-repo.ts).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { LEGACY_DECISION_LETTERS, LEGACY_HEADERS } from '../../extractor/lib/legacy.ts';
import { bindTable, parseTableSpec, READ_TYPES, tableSpec, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { archivedId, liveIds, vocab } from '../../extractor/lib/vocab.ts';
import { sync } from '../../extractor/main.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';
import { parseStatusSnapshot } from '../../extractor/timeline.ts';
import { configureIds, idKeys, kindOfId, parseWorkId, RE_MAIN_REPO, RE_PR_REPO, scanRefs } from '../../shared/ids.ts';
import { lineBareRefs } from '../../extractor/gate.ts';
import type { Core, Sample } from '../../shared/model.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { SPEC_PAGE_IN_REPOS, SPEC_PAGE_TEXT } from './spec-setup.ts';
import { commitFiles, git, initRepo, tempDir } from './temp-repo.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ctx = parseCtx(SHA);
const specOf = (text: string) => parseTableSpec(text, ctx);
const SPEC = specOf(SPEC_PAGE_TEXT).spec!;

/** The page with the T15 column 数量 renamed 件数: only its column table changes. */
const RENAMED = SPEC_PAGE_TEXT.replace('| 数量 | 文字 | 是 | — |', '| 件数 | 文字 | 是 | — |');

const samplePage = (quantity: string) => [
  '# kyto 0.1 阶段：当前状态', '', '## 样件登记', '',
  `| 样件（型号） | 依据 | ${quantity} | 状态 | 记录 |`, '| --- | --- | --- | --- | --- |',
  '| CM5 | 授权 | 1 | 已到货 | — |', '',
].join('\n');
const samples = (text: string, spec: TableSpec) =>
  withTableSpec(spec, () => parseStatusPage(text, sourceRef('casxi-build', SHA, 'progress/projects/kyto-0.1.md')).samples);

describe('the table spec of docs/governance/metadata.md', () => {
  it('is the same on the page the invented repositories commit, without the stage IDs and the links to other files', () => {
    expect(SPEC_PAGE_IN_REPOS).not.toBe(SPEC_PAGE_TEXT);
    expect(SPEC_PAGE_IN_REPOS).not.toMatch(/(?<![0-9A-Za-z_])(?:krepi|kalyx|kosmo|kyto|koine)\/\d+\.\d+\/[A-Z]\d{2}/);
    expect(SPEC_PAGE_IN_REPOS).not.toMatch(/\]\((?!#|[a-z]+:)/);
    expect(specOf(SPEC_PAGE_IN_REPOS).spec!.fingerprint).toBe(SPEC.fingerprint);
    // The metadata rules but for the code tables of the target research groups, which the links of the 代码表 cells name.
    const rules = (text: string) => JSON.stringify(parseMetadataRules(text, ctx).rules, (key, value) => (key === 'codeTable' ? undefined : value));
    expect(rules(SPEC_PAGE_IN_REPOS)).toBe(rules(SPEC_PAGE_TEXT));
    expect(parseMetadataRules(SPEC_PAGE_TEXT, ctx).rules!.researchGroups!.filter(g => g.codeTable)).toHaveLength(3);
    expect(parseMetadataRules(SPEC_PAGE_IN_REPOS, ctx).rules!.researchGroups!.filter(g => g.codeTable)).toEqual([]);
  });

  it('reads every type of the summary table with its column list and variants, and the types the extractor reads', () => {
    const { spec, diagnostics } = specOf(SPEC_PAGE_TEXT);
    expect(diagnostics).toEqual([]);
    expect(READ_TYPES.every(id => spec!.type(id))).toBe(true);
    expect(spec!.names('T08')).toEqual(['ID', '工作状态', '验证结果', '说明']);
    // T04: the column list, then the four variants the lead writes as `a|b|c`.
    expect(spec!.type('T04')!.headers.slice(1)).toEqual([
      ['位次', 'Task ID', '目标'], ['位次', 'Task ID', '预留', '目标'], ['位次', 'Task ID', '检查点', '目标'], ['位次', 'Task ID', '线', '目标'],
    ]);
    // A parenthetical (或“X”) or (<project> 为“X”) gives another name; any other is part of the name.
    expect(spec!.type('T18')!.columns.slice(0, 3).map(c => [c.name, c.alts])).toEqual([['版本', ['阶段']], ['主题', []], ['内容', ['要点']]]);
    expect(spec!.names('T03')[0]).toBe('版本（标签）');
    expect(spec!.is('T34', ['ID / 能力', 'casxi 最终目标', '依赖与验收落点'])).toBe(true);
    // Only the backticked strings after the word 变体 are variants; T06 and T16 write their header before it.
    expect(spec!.type('T06')!.headers).toEqual([['等待的判据', '前提', '关系', '未满足时'], ['等待的判据', '前提', '未满足时']]);
    expect(spec!.type('T16')!.headers).toEqual([['Project', '状态', '工作状态', '日期', '继任', '仓库', '当前权威记录'], ['Project', '工作状态', '当前权威记录']]);
    expect(spec!.type('T18')!.headers).toHaveLength(4);
    // T20 (the proposals' key table) is read since batch 2 (the keys and status of a proposal's front matter).
    expect(READ_TYPES).toContain('T20');
    expect(spec!.type('T19')!.section).toEqual({ depth: 2, title: 'ADR' });
    expect(spec!.type('T27')!.rowKeys).toEqual(['仓库键', '项目键']);
  });

  it('reads the enumerations of the value types and the two key tables', () => {
    expect(SPEC.enumeration('工作状态')).toEqual(['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE']);
    expect(SPEC.enumeration('发现状态')).toEqual(['OPEN', 'ABSORBED', 'RESOLVED', 'TRANSFERRED', 'DEFERRED']);
    expect(SPEC.enumeration('样件状态')).toEqual(['已授权未下单', '已下单', '已到货', '已开箱']);
    expect(SPEC.repoKeys.map(k => k.key)).toEqual([
      'casxi-build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'ktema', 'casxi-cas', 'casxi-system', 'casxi-atlas', 'koine',
    ]);
    expect(SPEC.projectKeys.find(p => p.key === 'kalyx')).toEqual({
      key: 'kalyx', name: 'kalyx', findingPrefix: 'CD', decisionLetter: 'C', streams: ['F', 'P', 'V'],
      codeShapes: ['[A-Z]{1}[0-9]{1,2}', '[A-Z]{1}[0-9]{1}[a-z]{1}', '[A-Z0-9]+(-[A-Z0-9]+)+'],
      foreignDependencies: true,
    });
    expect([...SPEC.findingPrefixes()]).toEqual([['KD', 'krepi'], ['CD', 'kalyx'], ['UD', 'kosmo'], ['MD', 'kyto'], ['FD', 'krino'], ['ED', 'kyma'], ['DD', 'koine'], ['DS', 'system']]);
    expect([...SPEC.decisionLetters().keys()]).toEqual(['K', 'C', 'U', 'M', 'F', 'D']);
  });

  it('gives nothing without the 表类型 section, and names a type it cannot read', () => {
    const none = specOf(SPEC_PAGE_TEXT.replace('## 表类型', '## 表的类型'));
    expect(none.spec).toBeUndefined();
    expect(none.diagnostics.map(d => [d.level, d.code])).toEqual([['info', 'spec-missing']]);
    const lacking = specOf(SPEC_PAGE_TEXT.replace('### T15 状态页：样件登记', '### 样件登记'));
    expect(lacking.spec!.type('T15')).toBeUndefined();
    expect(lacking.diagnostics.map(d => d.message)).toEqual([
      'docs/governance/metadata.md: T15 状态页：样件登记 has no subsection ### T15 …; the tables of that type are not read',
    ]);
    // A changed spec changes its fingerprint (the timeline's cache key).
    expect(specOf(RENAMED).spec!.fingerprint).not.toBe(SPEC.fingerprint);
  });

  it('has the same fingerprint when its tables only stand on other lines, and another when a column is renamed (0.3\'s DD-512)', () => {
    // A paragraph above the spec: every type's heading and every row of the key tables moves down, nothing else changes.
    const moved = specOf(SPEC_PAGE_TEXT.replace('\n## 表类型\n', '\n一段说明，不改表。\n\n## 表类型\n')).spec!;
    expect(moved.type('T15')!.line).toBe(SPEC.type('T15')!.line + 2);
    expect([...moved.types.keys()]).toEqual([...SPEC.types.keys()]);
    expect(moved.fingerprint).toBe(SPEC.fingerprint);
    // The same page with the T15 column 数量 renamed: only the name counts, on whichever line.
    const renamed = specOf(RENAMED.replace('\n## 表类型\n', '\n一段说明，不改表。\n\n## 表类型\n')).spec!;
    expect(renamed.fingerprint).not.toBe(SPEC.fingerprint);
    expect(renamed.fingerprint).toBe(specOf(RENAMED).spec!.fingerprint);
  });

  it('reads a table under the header its type has in the spec only (D2): renamed in the page alone, the new header is read', () => {
    const renamed = specOf(RENAMED).spec!;
    expect(renamed.names('T15')).toEqual(['样件（型号）', '依据', '件数', '状态', '记录']);
    expect(samples(samplePage('数量'), SPEC).map(s => s.quantity)).toEqual(['1']);
    expect(samples(samplePage('件数'), SPEC)).toEqual([]);
    expect(samples(samplePage('件数'), renamed).map(s => [s.title, s.quantity, s.state])).toEqual([['CM5', '1', '已到货']]);
    expect(samples(samplePage('数量'), renamed)).toEqual([]);
    // A value taken out of the spec's 样件状态 is no longer in the vocabulary.
    const fewer = specOf(SPEC_PAGE_TEXT.replace('`已到货` 或 `已开箱`', '`已开箱`')).spec!;
    const diags = withTableSpec(fewer, () => parseStatusPage(samplePage('数量'), sourceRef('casxi-build', SHA, 'progress/projects/kyto-0.1.md')).diagnostics);
    expect(diags.map(d => d.code)).toEqual(['sample-state-vocabulary']);
  });

  it('reads the old headers of lib/legacy.ts only on a page that is not current, and never without the spec', () => {
    const old = LEGACY_HEADERS.find(l => l.type === 'T14' && l.header.length === 6)!;
    expect(bindTable({ headers: old.header }, 'T14')).toBeUndefined();
    const b = bindTable({ headers: old.header }, 'T14', true)!;
    expect([b.legacy, b.col(5), b.col(6)]).toEqual([old, 5, -1]);
    expect(withTableSpec(undefined, () => bindTable({ headers: SPEC.names('T14') }, 'T14', true))).toBeUndefined();
    // Every old header is of a type of the spec, and none is one of the spec's own.
    for (const l of LEGACY_HEADERS) {
      expect(SPEC.type(l.type), l.type).toBeDefined();
      expect(SPEC.is(l.type, l.header), l.header.join('|')).toBe(false);
    }
    expect(LEGACY_DECISION_LETTERS.map(l => [l.letter, l.project])).toEqual([['E', 'kyma'], ['', 'system']]);
  });

  it('reads a status snapshot in history with the old headers, and the spec\'s work states', () => {
    const page = ['# System', '', '| 引用 | Linear 显示名 | 工作状态 | 验证结果与验收条件 |', '| --- | --- | --- | --- |', '| system/M01 | 裸机 | COMPLETE | PASS，三项 |', ''].join('\n');
    expect(parseStatusSnapshot(page).rows).toEqual([{ id: 'system/M01', kind: 'milestone', line: 5, work: 'COMPLETE', result: 'PASS', note: 'PASS，三项' }]);
    const noComplete = specOf(SPEC_PAGE_TEXT.replace('`BLOCKED` 或 `COMPLETE`', '`BLOCKED`')).spec!;
    expect(withTableSpec(noComplete, () => parseStatusSnapshot(page)).rows[0].work).toBeUndefined();
  });
});

describe('the numbers and keys of the project key table', () => {
  afterAll(() => configureIds(vocab(SPEC).ids));

  it('gives the identifier grammar its keys: every finding prefix of the table, ED and DS too', () => {
    expect(idKeys()).toEqual(vocab(SPEC).ids);
    expect(scanRefs('ED-03、DS-12、KD-140、OD-K09、OD-12、krepi#34').map(r => [r.kind, r.id])).toEqual([
      ['finding', 'ED-03'], ['finding', 'DS-12'], ['finding', 'KD-140'], ['owner-decision', 'OD-K09'], ['owner-decision', 'OD-12'], ['pr', 'krepi#34'],
    ]);
    expect(kindOfId('DS-12')).toBe('finding');
    // Without keys: no finding, no decision with a letter, no PR of a repository key (a number
    // without a letter is the old writing of lib/legacy.ts, read either way).
    configureIds({ repos: [], findings: [], decisions: [], staged: [] });
    expect(scanRefs('KD-140 OD-K09 krepi#34 OD-12').map(r => [r.kind, r.id])).toEqual([['owner-decision', 'OD-12']]);
    expect(kindOfId('KD-140')).toBe('project');
  });

  it('takes the staged projects of the key table, and none for keys without any (koine/0.3/A02/T02)', () => {
    const ids = vocab(SPEC).ids;
    const parsed = (...xs: string[]) => xs.map(x => parseWorkId(x)?.project ?? null);
    configureIds(ids);
    expect(ids.staged).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'koine', 'kyma']);
    // The spec's: a project founded later is known once its row is (tests/lib/projects.test.ts), kamp not yet.
    expect(parsed('kyto/0.1/E00/T00', 'kyma/0.1/E00', 'kamp/0.1/N00/T01', 'cas/0.5/F00/T00')).toEqual(['kyto', 'kyma', null, 'cas']);
    configureIds({ ...ids, staged: [...ids.staged!, 'kamp'] });
    expect(parsed('kamp/0.1/N00/T01')).toEqual(['kamp']);
    expect(scanRefs('见 `kamp/0.1/N00/T01`–`T02`。').map(r => r.id)).toEqual(['kamp/0.1/N00/T01', 'kamp/0.1/N00/T02']);
    // Keys without staged stage none (a bundle written before the change has its staged projects read from its version
    // entities by buildAtlas, tests/site/staged-projects.test.ts).
    const { staged: _, ...old } = ids;
    configureIds(old);
    expect(idKeys().staged).toEqual([]);
    expect(parsed('koine/0.3/A02/T02', 'kamp/0.1/N00/T01', 'cas/0.5/F00/T00')).toEqual([null, null, 'cas']);
    // A run without a spec configures none (extractor/main.ts).
    configureIds({ repos: [], findings: [], decisions: [], staged: [] });
    expect(parsed('krepi/0.1/F00/T00', 'system/M01', 'cas/0.5/F00/T00')).toEqual([null, 'system', 'cas']);
    configureIds(ids);
  });

  it('gives the gate the patterns configureIds set: RE_PR_REPO and RE_MAIN_REPO are live bindings', () => {
    configureIds(vocab(SPEC).ids);
    const keys = new Set(SPEC.repoKeys.map(k => k.key));
    const judge = (text: string) => lineBareRefs(1, text, keys, () => false).map(r => [r.code, r.text]);
    // With the spec's keys: krepi PR #34 is a PR reference of the site, not written key#number.
    expect(RE_PR_REPO.source).toContain('krepi');
    expect(judge('见 krepi PR #34。')).toEqual([['gate-bare-pr', 'krepi PR #34']]);
    expect(judge('见 krepi#34。')).toEqual([]);
    // Configured without krepi, the gate reads what the module now holds: no PR reference of krepi,
    // and the bare #34 is the rule's own (a `#` and a number) — the binding changed under the import.
    configureIds({ ...vocab(SPEC).ids, repos: vocab(SPEC).ids.repos.filter(k => k !== 'krepi') });
    expect(RE_PR_REPO.source).not.toContain('krepi');
    expect(judge('见 krepi#34。')).toEqual([]);
    expect(RE_MAIN_REPO.test('kyto ')).toBe(true);
    configureIds(vocab(SPEC).ids);
    expect(RE_PR_REPO.source).toContain('krepi');
  });

  it('takes the register rows of projects that are not frozen or archived as entities, the others as archived namespaces', () => {
    const live = liveIds(new Set(['system', 'kyma', 'cas']));
    expect(['KD-01', 'DD-186', 'DS-01', 'ED-03'].map(id => live.finding.test(id))).toEqual([true, true, false, false]);
    expect(['OD-K09', 'OD-D185', 'OD-12', 'OD-E01'].map(id => live.decision.test(id))).toEqual([true, true, false, false]);
    expect(['DS-01', 'ED-03', 'OD-12', 'OD-E01', 'KD-01', 'OD-K09'].map(id => archivedId(id, new Set(['system', 'kyma'])))).toEqual([true, true, true, true, false, false]);
  });

  it('reads no project key the model\'s ProjectId lacks into an entity (ktema)', () => {
    expect(vocab(SPEC).projects).toEqual(['build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'koine', 'system', 'cas']);
    expect(vocab(SPEC).untypedProjects).toEqual(['ktema']);
  });
});

describe('the whole extractor reads the spec of the repository it reads', () => {
  const tmp = tempDir('spec');
  const repos = join(tmp.dir, 'repos');
  const koine = join(repos, 'casxi-build');
  afterAll(() => tmp.remove());

  it('reads the samples under the header the page\'s own spec gives, and nothing without the spec (D2)', async () => {
    initRepo(koine, 'https://github.com/casxi-lab/koine.git');
    const renamed = commitFiles(koine, {
      'docs/governance/metadata.md': RENAMED,
      'progress/projects/kyto-0.1.md': samplePage('件数'),
    }, 'the page renames a column of T15');
    const without = commitFiles(koine, { 'docs/governance/metadata.md': '# 文档元数据\n' }, 'the page without its spec');
    const spies = [vi.spyOn(console, 'log').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'error').mockImplementation(() => {})];
    const run = async (rev: string) => {
      const out = join(tmp.dir, rev.slice(0, 7), 'data');
      await sync(['--out', out, '--ref', `casxi-build=${rev}`], { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' });
      return JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core;
    };
    try {
      const a = await run(renamed);
      expect(a.entities.filter((e): e is Sample => e.kind === 'sample').map(s => [s.title, s.quantity])).toEqual([['CM5', '1']]);
      expect(a.ids?.findings).toContain('DS');
      const b = await run(without);
      expect(b.entities.filter(e => e.kind === 'sample')).toEqual([]);
      expect(b.diagnostics.filter(d => d.code === 'spec-missing').map(d => d.level)).toEqual(['info']);
      expect(b.ids).toBeUndefined();
    } finally {
      for (const s of spies) s.mockRestore();
    }
    // The run restores the keys and the spec outside it.
    expect(idKeys()).toEqual(vocab(SPEC).ids);
    expect(tableSpec()?.fingerprint).toBe(SPEC.fingerprint);
  });

  it('reads a head that predates the spec as history: with the main head\'s spec, old headers too', async () => {
    const dir = join(tmp.dir, 'history', 'casxi-build');
    initRepo(dir, 'https://github.com/casxi-lab/koine.git');
    // Before the spec: an old status table (lib/legacy.ts) and a samples table of the spec's header.
    const old = commitFiles(dir, {
      'progress/projects/kyto-0.1.md': `${samplePage('数量')}\n## 任务\n\n| Task ID | 工作状态 | 验证结果 | 证据与边界 |\n| --- | --- | --- | --- |\n| kyto/0.1/H00/T00 | COMPLETE | PASS | — |\n`,
    }, 'before the spec');
    const main = commitFiles(dir, { 'docs/governance/metadata.md': SPEC_PAGE_TEXT }, 'the spec');
    git(dir, 'update-ref', 'refs/remotes/origin/main', main);
    const out = join(tmp.dir, 'history', 'out', 'data');
    const spies = [vi.spyOn(console, 'log').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'error').mockImplementation(() => {})];
    try {
      await sync(['--out', out, '--ref', `casxi-build=${old}`], { ...process.env, CASXI_REPOS: join(tmp.dir, 'history'), ATLAS_CACHE: 'off' });
    } finally {
      for (const sp of spies) sp.mockRestore();
    }
    const core = JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core;
    expect(core.diagnostics.filter(d => d.code === 'spec-missing').map(d => d.message)).toEqual([
      `docs/governance/metadata.md is not at this commit: the commit is read as history, with the table spec of the main head ${main.slice(0, 8)} and the old headers of the extractor`,
    ]);
    expect(core.entities.filter((e): e is Sample => e.kind === 'sample').map(e => e.title)).toEqual(['CM5']);
    expect(core.diagnostics.filter(d => d.code === 'status-header-variant').map(d => d.message)).toEqual(['status table header "Task ID | 工作状态 | 验证结果 | 证据与边界"']);
  });
});
