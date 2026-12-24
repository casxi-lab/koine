// Fixtures (tests/fixtures/records/) are copied from casxi-build at c7bdb98; `<dir>__<file>.md` is
// progress/history/<dir>/<file>.md, `*.head.md` keeps only the lines named below, and
// `proposal__<file>.md` is the first 12 lines of docs/proposals/<file>.md:
// - kyma__2026-11-08-founding.head.md: lines 1–10 and 50–56
// - cas__2026-10-22-domain-docs-batch-1.head.md: lines 1–12
// - krepi__2026-11-05-f00-t03-start.head.md: lines 1–12 and the 分母清单 section
// - krepi__2026-11-03-f00-t00-close.head.md: lines 1–8
// - krepi__2026-11-03-f00-t00-start.head.md: lines 1–8 and 30–40 (开工时已取得的结果)
// Front matter cases are built in the tests by prepending a block to a fixture.

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createContext, parseCtx, Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import { scanRefs } from '../../shared/ids.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { isRepo, REPO_KEYS, repoDir } from '../../extractor/lib/repos.ts';
import {
  attachRecordGit, extractRecords, parseProposal, parseRecord, prHints, reconcileMerges, type MergeIndex, type ProposalDoc,
} from '../../extractor/sources/records.ts';
import {
  affirmedWorkIds, artifactPaths, isPlanning, cjkNumber, dedupeFindingActs, detectKind, expandCriteria, expandFindingRange, findCriteriaLine,
  inferRecordSeries, parseDayValue, parseProgress,
} from '../../extractor/old-reading/records.ts';
import { parseArtifactRef, parseContextEntry, recordPathInfo, repoTree, type ParsedRecord, type RecordOptions } from '../../extractor/lib/records.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
/** Records of the new projects with a task at c7bdb98 (141 when the planning record krepi/2026-11-03-layout-tiers-checkpoints took the F00/T00 it leaves alone). */
const TASKED = 140;
const ctx = parseCtx(SHA);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/records/${name}`, import.meta.url), 'utf8');
/** Hints as extractRecords computes them at c7bdb98 (lowest record PR of krepi/kalyx/kosmo/kyto ≥ 160). */
const HINTS: RecordOptions = { prs: { buildFloor: 160, maxMerged: { 'casxi-build': 336, krepi: 44, kalyx: 34, kosmo: 5, kyto: 3, kyma: 1, 'casxi-cas': 80, 'casxi-system': 60 } } };

function record(name: string, opts: RecordOptions = HINTS): { r: ParsedRecord; codes: string[] } {
  const path = `progress/history/${name.replace('__', '/').replace('.head.md', '.md')}`;
  const { record: r, diagnostics } = parseRecord(path, fixture(name), ctx, opts);
  expect(r).toBeDefined();
  return { r: r!, codes: diagnostics.map(d => d.code) };
}

describe('helpers', () => {
  it('reads record paths', () => {
    expect(recordPathInfo('progress/history/kalyx/2026-11-07-checkpoint-v0.1.0.md')).toEqual({ dir: 'kalyx', name: '2026-11-07-checkpoint-v0.1.0', project: 'kalyx', fileDay: '2026-11-07', slug: 'checkpoint-v0.1.0' });
    expect(recordPathInfo('progress/history/maintenance/2026-11-10-kyto-public.md')?.project).toBe('build');
    expect(recordPathInfo('progress/history/system/ipc.md')).toEqual({ dir: 'system', name: 'ipc', project: 'system' });
    expect(recordPathInfo('progress/history/linear.md')).toEqual({ dir: '', name: 'linear', project: 'build' });
    expect(recordPathInfo('progress/projects/krepi-0.1.md')).toBeUndefined();
  });

  it('expands criteria, finding ranges and Chinese numerals', () => {
    expect(expandCriteria('D1–D4、D6')).toEqual(['D1', 'D2', 'D3', 'D4', 'D6']);
    expect(expandCriteria('D3')).toEqual(['D3']);
    expect(expandFindingRange('KD-142', 'KD-144')).toEqual(['KD-142', 'KD-143', 'KD-144']);
    expect(expandFindingRange('UD-04', '06')).toEqual(['UD-04', 'UD-05', 'UD-06']);
    expect(expandFindingRange('OD-K02', 'OD-K04')).toEqual(['OD-K02', 'OD-K03', 'OD-K04']);
    expect(expandFindingRange('KD-10', 'CD-12')).toEqual(['KD-10', 'CD-12']);
    expect(expandFindingRange('OD-D99', 'OD-D101')).toEqual(['OD-D99', 'OD-D100', 'OD-D101']);
    expect([cjkNumber('一'), cjkNumber('十'), cjkNumber('十二'), cjkNumber('二十二'), cjkNumber('七十'), cjkNumber('一百零五'), cjkNumber('x')])
      .toEqual([1, 10, 12, 22, 70, 105, undefined]);
  });

  it('reads date values with ranges', () => {
    expect(parseDayValue('2026-11-06（America/Los_Angeles）')).toEqual({ day: '2026-11-06' });
    expect(parseDayValue('2026-11-07 至 2026-11-08（America/Los_Angeles）')).toEqual({ day: '2026-11-07', end: '2026-11-08' });
    expect(parseDayValue('2026-11-02—03（America/Los_Angeles）')).toEqual({ day: '2026-11-02', end: '2026-11-03' });
    expect(parseDayValue('2026-11-11（America/Los_Angeles）00:07–00:45')).toEqual({ day: '2026-11-11' });
    expect(parseDayValue('见下')).toBeUndefined();
  });

  it('finds the criteria line at line 1 or after the H1', () => {
    const top = findCriteriaLine(['本批勾选：D1、D2', '', '# 批次记录：krepi/0.1/F00/T08 批 1', '', 'D3 推进 2/4。', '- 日期：…'])!;
    expect(top).toMatchObject({ line: 1, atTop: true, checked: ['D1', 'D2'], closes: false });
    expect(top.prose).toContain('D3 推进 2/4');
    const after = findCriteriaLine(['# 批次记录：kalyx/0.2/F00/T00 批 3（结案）', '', '本批勾选：D5、D6，任务 COMPLETE。'])!;
    expect(after).toMatchObject({ line: 3, atTop: false, checked: ['D5', 'D6'], closes: true });
    expect(findCriteriaLine(['# x', '', '本批未勾选（第 2 次）；推进 D1。'])).toMatchObject({ unchecked: 2, checked: [] });
    expect(findCriteriaLine(['# x', '', '本批未勾选判据；推进 D1（3/5）。'])).toMatchObject({ uncounted: true });
    expect(findCriteriaLine(['# x', '', '- 日期：…', '本批勾选：D1'])).toBeUndefined();
    expect(findCriteriaLine(['---', 'kind: batch', '---', '', '本批勾选：D2', '', '# x'], 4)).toMatchObject({ line: 5, checked: ['D2'] });
  });

  it('reads the criteria line by the grammar of metadata.md#批次记录 only (koine/0.3/A01/T00 D4)', () => {
    // A space ends the keys and a comma is not the grammar (the error is record-criteria-line, sources/front-matter.ts);
    // before, spaces around the keys, 、 and – were allowed and each of these lines ticked D1 and D2 or D1–D3.
    for (const [line, checked] of [['本批勾选： D1', []], ['本批勾选：D1,D2', []], ['本批勾选：D1 、D2', ['D1']], ['本批勾选：D1 – D3', ['D1']]] as const) {
      expect(findCriteriaLine(['# x', '', line])).toMatchObject({ checked, unchecked: undefined });
    }
    expect(findCriteriaLine(['# x', '', '本批未勾选（第 2 次）'])).toMatchObject({ unchecked: 2 });
    expect(findCriteriaLine(['# x', '', '本批未勾选（第2次）'])).toMatchObject({ unchecked: undefined, uncounted: true });
    expect(findCriteriaLine(['# x', '', '本批勾选：D1–D3、D5（计数）'])).toMatchObject({ checked: ['D1', 'D2', 'D3', 'D5'] });
  });

  it('reads counter progress after a criterion', () => {
    expect(parseProgress('。D3 完成 context 的 8 项（8/16），D4 完成 PR 1 的改动范围核对（1/2），D1 未推进。')).toEqual({ D3: '8/16', D4: '1/2' });
    expect(parseProgress('；推进计数型判据 D1（文件 1/5、辅助条目 4/22、移植记录 3/8）与 D2（7/128）。')).toEqual({ D1: '1/5、4/22、3/8', D2: '7/128' });
    expect(parseProgress('。推进 D2，冻结句清单由 9/93 增至 21/93。')).toEqual({ D2: '21/93' });
    expect(parseProgress('（D2–D5 已在开工记录中取得）冻结句清单完成 14/22')).toEqual({});
  });

  it('keeps only file-like artifact paths', () => {
    expect(artifactPaths('docs/domains/boot-platform/fdt/{requirements.md,contract.md}'))
      .toEqual(['docs/domains/boot-platform/fdt/requirements.md', 'docs/domains/boot-platform/fdt/contract.md']);
    expect(artifactPaths('docs/domains/memory/vm/')).toEqual(['docs/domains/memory/vm/']);
    expect(artifactPaths('docs/')).toEqual([]);
    expect(artifactPaths('docs/vm-contract')).toEqual([]);           // a branch name
    expect(artifactPaths('artifacts/krepi/f00-t03/scout.md')).toEqual([]);
    expect(artifactPaths('v0.1.0')).toEqual([]);
    expect(parseArtifactRef('krepi@540baf6:docs/domains/memory/vm/contract.md')).toEqual({ repo: 'krepi', sha: '540baf6', path: 'docs/domains/memory/vm/contract.md', role: 'contract' });
    expect(parseArtifactRef('progress/data/kalyx-0.2/f03-t00-tests.tsv')).toEqual({ repo: 'casxi-build', path: 'progress/data/kalyx-0.2/f03-t00-tests.tsv', role: 'data' });
    // koine is casxi-build renamed (casxi-build ADR-0054): its references keep the casxi-build ids.
    expect(parseArtifactRef('koine@0123abc:plans/koine.md')).toMatchObject({ repo: 'casxi-build', sha: '0123abc', path: 'plans/koine.md' });
    expect(scanRefs('koine#470 与 koine@0123abcd').map(r => r.id)).toEqual(['casxi-build#470', 'casxi-build@0123abc']);
  });

  it('scans owner-decision ids of two to four digits whole, not five-digit ones (OD-D108; koine/0.4/A00/T00 D5)', () => {
    // shared/ids.ts RE_OD: OD-D104 is one id, not OD-D10 followed by 4, and OD-D1000 is one; OD-D10000 is none.
    const ods = (text: string) => scanRefs(text).filter(r => r.kind === 'owner-decision').map(r => r.id);
    expect(ods('OD-D104、`OD-D99` 与 OD-K05')).toEqual(['OD-D104', 'OD-D99', 'OD-K05']);
    expect(ods('OD-D1000 与 OD-1000')).toEqual(['OD-D1000', 'OD-1000']);
    expect(ods('OD-D10000 与 OD-D1')).toEqual([]);
  });

  it('detects kinds in the survey order', () => {
    const d = (dir: string, slug: string, h1: string, nature = '') => detectKind({ dir, fileDay: '2026-11-11', slug }, h1, nature).kind;
    expect(detectKind({ dir: 'system' }, '# ipc', '').kind).toBe('ledger');
    expect(d('krepi', 'f04-t08-start', '开工记录：krepi/0.1/F04/T08')).toBe('start');
    expect(d('system', 'remote-borrower-stop', 'System：远程借用的停止')).toBe('evidence');
    expect(d('system', 'm20-t04-queue', 'x', '计划变更')).toBe('plan-change');
    expect(d('kalyx', 'f03-t00-close', '批次记录：kalyx/0.2/F03/T00 批 2（结案）')).toBe('close');
    expect(d('kalyx', 'f00-t02', '记录：kalyx/0.1/F00/T02（负责人临时指令，同日补登）')).toBe('directive');
    expect(d('kyto', 'reinstantiation', 'kyto 0.1 重新实例化（2026-11-10）', '负责人批准的计划变更（TS-06）')).toBe('plan-change');
    expect(d('kyma', 'founding', 'kyma 与 kyto 立项（2026-11-08）', '决策与规划记录')).toBe('founding');
    expect(d('kosmo', 'kalyx-reply', 'kalyx 会话对 kosmo 非判据意见的答复', '都不改 kalyx 的计划')).toBe('reply');
    expect(d('krepi', 'layout-tiers-checkpoints', 'krepi 仓库内部布局（2026-11-03）', '规划记录')).toBe('decision');
  });

  it('hints the last PR of a deleted repository, which is no longer read', async () => {
    // Without kyma's 1 the founding record's "`casxi-lab/kyma`" clause takes casxi-build #250–#255.
    expect(REPO_KEYS).not.toContain('kyma');
    const { maxMerged } = await prHints({ infos: [], repos: {} } as unknown as ExtractCtx, []);
    expect(maxMerged).toEqual({ kyma: 1 });
  });
});

describe('records (fixtures at c7bdb98)', () => {
  it('krepi close: criteria line before the H1, batch from the body, PR arrows, findings section', () => {
    const { r, codes } = record('krepi__2026-11-11-f03-t08-close.md');
    expect(r).toMatchObject({
      id: 'progress/history/krepi/2026-11-11-f03-t08-close.md', kind: 'record', project: 'krepi', dir: 'krepi',
      day: '2026-11-11', recordKind: 'close', task: 'krepi/0.1/F03/T08', tasks: ['krepi/0.1/F03/T08'], batch: 2,
      checked: ['D1', 'D2', 'D4', 'D5'], closes: true, confidence: 'high', fromFrontMatter: false,
    });
    expect(r.title).toBe('2026-11-11：krepi/0.1/F03/T08 IPC、等待与账本的需求与契约');
    expect(r.src).toEqual({ repo: 'casxi-build', path: r.id, sha: SHA, line: 3 });
    // The close delivered PR 2 ("交付：krepi PR #42"); #41 (batch 1) and the record PRs are mentions.
    expect(r.prs).toEqual(['krepi#42']);
    expect(r.mentionedPrs).toEqual(['krepi#41', 'casxi-build#307', 'casxi-build#317']);
    // Only PR 2's merge: the summary "#41 → `7c1d4bf`" is batch 1's (krepi#41 is a mention here).
    expect(r.merges).toEqual(['krepi@7b131a5']);
    expect(r.findings).toEqual(['KD-142', 'KD-143', 'KD-144']);
    expect(r.resolves).toEqual(['KD-106', 'KD-125']);
    // The SHA-256 table `| 文件（`docs/domains/` 下） | SHA-256 |`: ten contract and requirements files.
    expect(r.artifacts.filter(a => a.repo === 'krepi' && a.role === 'contract')).toHaveLength(5);
    expect(r.artifacts.every(a => a.path.startsWith('docs/domains/') && a.record === r.id)).toBe(true);
    expect(r.extra).toMatchObject({ fileDay: '2026-11-11', criteriaLine: 1, criteriaState: 'checked' });
    expect(r.fieldConfidence).toMatchObject({ kind: 'high', task: 'high', batch: 'high', criteria: 'high', findings: 'medium' });
    expect(codes).toEqual([]);
  });

  it('kalyx close: batch and 结案 in the H1, 交付 bullet PRs and merges, data files', () => {
    const { r } = record('kalyx__2026-11-11-f03-t00-close.md');
    expect(r).toMatchObject({ recordKind: 'close', task: 'kalyx/0.2/F03/T00', batch: 2, checked: ['D3', 'D5', 'D6'], closes: true });
    // The 交付 item: PR #33, and "结案核对后另有 kalyx PR #34（…），同样合并为 main `28738af`" in a later
    // sentence. "PR #32、#33 的正文" names batch 1's kalyx PR #32 (below the casxi-build floor): a mention.
    expect(r.prs).toEqual(['kalyx#33', 'kalyx#34']);
    expect(r.mentionedPrs).toEqual(['kalyx#32']);
    expect(r.merges).toEqual(['kalyx@8b44dd5', 'kalyx@28738af']);
    expect(r.artifacts.filter(a => a.role === 'data').map(a => a.path)).toEqual([
      'progress/data/kalyx-0.2/f03-t00-operations.tsv', 'progress/data/kalyx-0.2/f03-t00-tests.tsv',
      'progress/data/kalyx-0.2/f03-t00-changes.tsv', 'progress/data/kalyx-0.2/f03-t00-rb-inputs.tsv',
      'progress/data/kalyx-0.2/f03-t00-witnesses.tsv',
    ]);
    expect(r.artifacts.filter(a => a.repo === 'kalyx').map(a => a.path)).toEqual(['src/number.rs', 'src/number/power.rs', 'src/number/integer.rs', 'tests/integers.rs', 'PORTING.md']);
    // Two merges (#33, #34): no single commit to pin the files to.
    expect(r.artifacts.filter(a => a.repo === 'kalyx').every(a => !a.sha)).toBe(true);
    expect(r.findings).toEqual([]);   // "无新增；开工时登记的 CD-12、CD-14 不变"
  });

  it('krepi batch: counter progress in the paragraph after the H1, the 文件 @ sha table', () => {
    const { r } = record('krepi__2026-11-11-f04-t08-batch1.md');
    expect(r).toMatchObject({ recordKind: 'batch', task: 'krepi/0.1/F04/T08', batch: 1, checked: ['D3'], closes: false });
    expect(r.progress).toEqual({ D5: '7/28、1/4', D6: '1/3' });
    expect(r.fieldConfidence.progress).toBe('low');
    expect(r.prs).toEqual(['krepi#43']);
    expect(r.merges).toEqual(['krepi@540baf6']);
    expect(r.artifacts).toContainEqual({ repo: 'krepi', path: 'docs/domains/memory/vm/contract.md', sha: '540baf6', role: 'contract', record: r.id });
    // "`kernel/`、`targets.json`、`statements.json` 不变" are not artifacts.
    expect(r.artifacts.some(a => a.path === 'kernel/')).toBe(false);
    expect(r.findings).toEqual(['KD-161', 'KD-162', 'KD-163']);
  });

  it('start records: baseline, denominators', () => {
    const { r } = record('kalyx__2026-11-11-f03-t00-start.md');
    expect(r).toMatchObject({ recordKind: 'start', task: 'kalyx/0.2/F03/T00', checked: [], closes: false });
    expect(r.baseline).toEqual(['kalyx@0cd7971', 'casxi-build@7ed97f3', 'casxi-cas@f2d2fba']);
    expect(r.denominators).toEqual({
      D2: { text: 'O00–O14、N02–N06' },
      D3: { text: 'O15、O17、O18、A01–A12、C8、C9、N07、N08' },
      D4: { text: '见证、C1–C7、N09、N10' },
      D5: { text: 'R1–R7、N11–N13（随机 4,000 次）' },
    });
    expect(r.findings).toEqual(['CD-14']);    // "有理数加减、比较与约分（登记 CD-14）"

    const k = record('krepi__2026-11-05-f00-t03-start.head.md').r;
    expect(k.baseline).toEqual(['krepi@80b53df', 'casxi-build@498c8ad']);
    expect(k.denominators?.D2).toEqual({ total: 134, text: '134 项：', counts: [134] });
    expect(k.denominators?.D3?.total).toBe(32);
    expect(k.denominators?.D1?.total).toBeUndefined();   // "8 个文件、22 个辅助条目": no single total
    expect(k.fieldConfidence.denominators).toBe('medium');
  });

  it('unchecked batches', () => {
    expect(record('kalyx__2026-11-10-v00-t00-batch1.md').r).toMatchObject({ recordKind: 'batch', batch: 1, checked: [], unchecked: 1, extra: { criteriaState: 'unchecked' } });
    const { r } = record('krepi__2026-11-05-f00-t03-batch1.md');
    expect(r.unchecked).toBeUndefined();
    expect(r.extra.criteriaState).toBe('unchecked-uncounted');
    expect(r.progress).toEqual({ D1: '1/5、4/22、3/8', D2: '7/128' });
    expect(r.findings).toEqual(['KD-27']);    // "发现：KD-27 已登记，本批没有新增。"
  });

  it('krepi batch: probe PR below the casxi-build floor, nested finding bullets', () => {
    const { r } = record('krepi__2026-11-09-f00-t06-batch3.md');
    // "交付：krepi PR #26"; the plan change #272, the probe PR #29 and krepi #27's run are mentions.
    expect(r.prs).toEqual(['krepi#26']);
    expect(r.mentionedPrs).toEqual(['casxi-build#272', 'krepi#29', 'krepi#27']);
    expect(r.findings).toEqual(['KD-82', 'KD-84', 'KD-85']);
    expect(r.resolves).toEqual(['KD-69']);
  });

  it('kosmo batch: 新登记 range with definition sub-bullets, 已处置', () => {
    const { r } = record('kosmo__2026-11-11-f04-t02-batch1.md');
    expect(r.findings).toEqual(['UD-36', 'UD-37', 'UD-38', 'UD-39', 'UD-40', 'UD-41']);
    expect(r.resolves).toEqual(['UD-07', 'UD-35']);
    expect(r.artifacts).toContainEqual({ repo: 'casxi-build', path: 'docs/proposals/kosmo-display-stack.md', role: 'proposal', record: r.id });
  });

  it('decision record: ADR from the H1, label verbs, resolutions of owner decisions', () => {
    const { r } = record('krepi__2026-11-09-f01-t03-decisions.md');
    expect(r).toMatchObject({ recordKind: 'decision', task: 'krepi/0.1/F01/T03', batch: 3, checked: ['D3', 'D4', 'D5'] });
    expect(r.adrs).toEqual(['ADR-0035']);
    expect(r.findings).toEqual(['KD-102']);
    expect(r.resolves).toEqual(['KD-03', 'KD-76', 'KD-77', 'KD-78', 'KD-79', 'OD-K23', 'OD-K24']);
    expect(r.extra.nature).toBe('负责人决定的记录');
  });

  it('krepi early close: no batch number (inferred later), PR URLs of three repositories', () => {
    const { r, codes } = record('krepi__2026-11-04-f00-t01-close.md');
    expect(r).toMatchObject({ recordKind: 'close', checked: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'], closes: true });
    expect(r.batch).toBeUndefined();
    expect(codes).toContain('record-batch-missing');
    expect(r.prs).toEqual(['krepi#2', 'kosmo#2', 'kalyx#2']);
  });

  it('plan change with a short id in the H1', () => {
    const { r } = record('krepi__2026-11-05-f01-t00-security-page.md');
    expect(r).toMatchObject({ recordKind: 'plan-change', task: 'krepi/0.1/F01/T00', confidence: 'medium' });
    expect(r.fieldConfidence.task).toBe('medium');
    // A plan change delivers nothing of its own: the batch PRs it names are mentions.
    expect(r.prs).toEqual([]);
    expect(r.mentionedPrs).toEqual(['casxi-build#175', 'krepi#4']);
    expect(r.resolves).toEqual(['KD-15']);
  });

  it('owner pause, sample, checkpoint, maintenance, founding', () => {
    const pause = record('kyto__2026-11-11-e00-owner-pause.md').r;
    expect(pause).toMatchObject({ recordKind: 'owner-pause', task: 'kyto/0.1/E00', tasks: ['kyto/0.1/E00', 'kyto/0.1/E00/T00', 'kyto/0.1/E00/T01'] });
    const sample = record('kyto__2026-11-11-cm5-arrival.md').r;
    // ADR-0039 is named only (the join makes it introduced: the same PR #323 added both files).
    expect(sample).toMatchObject({ recordKind: 'sample', adrs: [], citedAdrs: ['ADR-0039'], extra: { sample: 'CM5 与官方 CM5 IO Board', event: 'arrived' } });
    expect(sample.task).toBeUndefined();
    const cp = record('kalyx__2026-11-07-checkpoint-v0.1.0.md').r;
    expect(cp).toMatchObject({ recordKind: 'checkpoint', extra: { tag: 'kalyx@v0.1.0', commit: 'kalyx@b07e0c5' }, findings: [] });
    const m = record('maintenance__2026-11-10-kyto-public.md').r;
    // Citations, not ADRs the maintenance introduced (data-adrs-records-11).
    expect(m).toMatchObject({ recordKind: 'maintenance', project: 'build', adrs: [], citedAdrs: ['ADR-0036', 'ADR-0031', 'ADR-0029'], prs: [] });
    const f = record('kyma__2026-11-08-founding.head.md').r;
    expect(f).toMatchObject({ recordKind: 'founding', adrs: [], citedAdrs: ['ADR-0031'], extra: { projects: ['kyma', 'kyto'] } });
    // "PR #248、#251–#253" are PRs (mentioned); the queue positions "#1–#16、#21–#24 …" are not.
    expect(f.mentionedPrs).toEqual(['casxi-build#250', 'casxi-build#248', 'casxi-build#251', 'casxi-build#252', 'casxi-build#253', 'casxi-build#254', 'casxi-build#255']);
    expect(f.prs).toEqual([]);
    expect(f.baseline).toEqual(['casxi-build@864a4a6', 'casxi-build@92a4736']);
  });

  it('legacy records: generic kind, short ids prefixed, Chinese batch numerals', () => {
    const s = record('system__2026-10-11-local-irq-state.md').r;
    expect(s).toMatchObject({ recordKind: 'evidence', project: 'system', task: 'system/M08/T01', day: '2026-10-11', confidence: 'low' });
    expect(s.fieldConfidence.task).toBe('low');
    const c = record('cas__2026-10-22-domain-docs-batch-1.head.md').r;
    expect(c).toMatchObject({ recordKind: 'evidence', batch: 1, closes: false });
    expect(c.prs).toContain('casxi-cas#54');          // a GitHub URL
    expect(c.prs).toContain('casxi-cas#53');          // "PR #53" in a cas record, within casxi-cas's merged range
  });

  it('ticks under a task heading of a record about several tasks; findings registered per section', () => {
    const { r } = record('krepi__2026-11-05-f01-decisions.md');
    expect(r).toMatchObject({ recordKind: 'decision', task: 'krepi/0.1/F01', checked: [] });
    expect(r.extra.ticks).toEqual([
      { task: 'krepi/0.1/F01/T00', keys: ['D3', 'D4', 'D5'], line: 11, in: 'this', from: 'section-line', confidence: 'high' },
      { task: 'krepi/0.1/F01/T01', keys: ['D4', 'D5'], line: 25, in: 'this', from: 'section-line', confidence: 'high' },
      { task: 'krepi/0.1/F01/T06', keys: ['D3'], line: 40, in: 'this', from: 'section-line', confidence: 'high' },
    ]);
    expect(r.findings).toEqual(['KD-17', 'KD-18', 'KD-19', 'KD-20', 'KD-21', 'KD-22', 'KD-23', 'KD-24']);
    expect(r.extra.findingTasks).toMatchObject({ 'KD-17': 'krepi/0.1/F01/T01', 'KD-22': 'krepi/0.1/F01/T01', 'KD-23': 'krepi/0.1/F01/T00', 'KD-24': 'krepi/0.1/F01/T06' });
  });

  it('ticks made at start: the close record says so, the start record lists them', () => {
    const close = record('krepi__2026-11-03-f00-t00-close.head.md').r;
    expect(close.checked).toEqual(['D1', 'D6']);
    expect(close.extra.ticks).toEqual([
      { task: 'krepi/0.1/F00/T00', keys: ['D2', 'D3', 'D4', 'D5'], line: 1, in: 'start', from: 'line-note', confidence: 'medium' },
      { task: 'krepi/0.1/F00/T00', keys: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'], line: 7, in: 'this', from: 'close-summary', confidence: 'low' },
    ]);
    const start = record('krepi__2026-11-03-f00-t00-start.head.md').r;
    expect(start.checked).toEqual([]);
    expect(start.extra.ticks).toEqual([
      { task: 'krepi/0.1/F00/T00', keys: ['D2', 'D3', 'D4', 'D5'], line: 13, in: 'this', from: 'start-results', confidence: 'medium' },
    ]);
  });

  it('reads no ticks from list items, 未勾选 lines or another record\'s plan', () => {
    const text = '# 批次记录：kalyx/0.1/F00/T00 批 1\n\n本批勾选：D1。\n\n- D4 勾选：负例随批 2。\n\nD5 未勾选：随批 2。\n\n本批未勾选：D2\n';
    const { record: r } = parseRecord('progress/history/kalyx/2026-11-06-f00-t00-batch1.md', text, ctx, HINTS);
    expect(r?.checked).toEqual(['D1']);
    expect(r?.extra.ticks).toBeUndefined();
  });

  it('numbers that are not PRs: #0, queue positions, other projects\' PRs; 本仓库 is casxi-build', () => {
    const text = [
      '# 开工记录：krepi/0.1/F01/T01', '',
      '- 基线：krepi main@`786f3f4`',
      '- 依赖：`krepi/0.1/F03/T07`（#16）、`krepi/0.1/F03/T08`（#17）；位次为 #50、#51、#52。',
      '- 读法：原生 svc #0 不变；上游的 PR #1326 仍未合并，#1412 改了上下文。',
      '- 合并：krepi #34，本仓库 PR #133 与 #180。',
    ].join('\n');
    const { record: r, diagnostics } = parseRecord('progress/history/krepi/2026-11-04-f01-t01-start.md', text, ctx, HINTS);
    expect(r?.prs).toEqual(['krepi#34', 'casxi-build#133', 'casxi-build#180']);   // a 合并 item
    const d = diagnostics.find(x => x.code === 'record-pr-implausible')!;
    expect(d.level).toBe('info');
    expect(d.message).toMatch(/^progress\/history\/krepi\/2026-11-04-f01-t01-start\.md: 8 PR-like number\(s\) not read as PRs: #16 \(a queue position, line 4\)/);
    // #16, #17, #50–#52 (queue positions), krepi #0, casxi-build #1326 and #1412 (beyond its merged PRs).
    expect(d.src?.line).toBe(4);
  });

  it('a session-named casxi-build PR is corrected', () => {
    const text = '# 开工记录：krepi/0.1/F04/T08\n\n- 基线：其间合入的 #321–#324（kalyx #321、kyto #322）\n';
    const { record: r, diagnostics } = parseRecord('progress/history/krepi/2026-11-11-f04-t08-start.md', text, ctx, HINTS);
    // Named in the 基线: mentions.
    expect(r?.prs).toEqual([]);
    expect(r?.mentionedPrs).toEqual(['casxi-build#321', 'casxi-build#322']);
    expect(diagnostics.map(d => d.code)).toEqual(['record-pr-repo-corrected', 'record-pr-repo-corrected']);
  });
});

describe('records across files', () => {
  const at = (id: string, over: Partial<ParsedRecord>): ParsedRecord => ({
    id, kind: 'record', title: id, dir: 'krepi', recordKind: 'batch', tasks: [], checked: [], progress: {}, closes: false,
    prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [],
    fromFrontMatter: false, confidence: 'high', extra: {}, fieldConfidence: {}, ...over,
  });

  it('infers batch numbers of closes and counts of uncounted unchecked batches', () => {
    const task = 'krepi/0.1/F00/T03';
    const b1 = at('a', { task, day: '2026-11-05', batch: 1, extra: { criteriaLine: 3, criteriaState: 'unchecked-uncounted' } });
    const b2 = at('b', { task, day: '2026-11-06', batch: 2, extra: { criteriaLine: 3, criteriaState: 'unchecked-uncounted' } });
    const close = at('c', { task, day: '2026-11-06', recordKind: 'close', checked: ['D1'], extra: { criteriaLine: 1, criteriaState: 'checked' } });
    const other = at('d', { task: 'krepi/0.1/F00/T00', day: '2026-11-03', recordKind: 'close', checked: ['D1'] });
    const diags = inferRecordSeries([close, b2, b1, other]);
    expect([b1.unchecked, b2.unchecked, close.batch, other.batch]).toEqual([1, 2, 3, 1]);
    expect(close.fieldConfidence.batch).toBe('medium');
    expect(diags.map(d => d.code).sort()).toEqual(['record-batch-inferred', 'record-batch-inferred', 'record-unchecked-inferred', 'record-unchecked-inferred']);
  });

  it('joins git: the adding PR, amendments; the adding PR leaves prs', () => {
    const r = at('progress/history/krepi/x.md', { prs: ['casxi-build#9', 'krepi#3'] });
    const blob = 'b'.repeat(40);
    const change = (status: 'A' | 'M') => [{ status, path: r.id, blob, oldBlob: blob, mode: '100644', oldMode: '100644' }];
    attachRecordGit([r], [
      { sha: 'a'.repeat(40), parents: [], t: '2026-11-05T10:00:00-08:00', ct: 1, author: '', authorEmail: '', subject: '', body: '', pr: { number: 9 }, changes: change('A') },
      { sha: 'c'.repeat(40), parents: [], t: '2026-11-06T10:00:00-08:00', ct: 2, author: '', authorEmail: '', subject: '', body: '', pr: { number: 12 }, changes: change('M') },
      { sha: 'd'.repeat(40), parents: [], t: '2026-11-07T10:00:00-08:00', ct: 3, author: '', authorEmail: '', subject: '', body: '', changes: change('M') },
    ]);
    expect(r).toMatchObject({ addedBy: 'casxi-build#9', addedAt: '2026-11-05T10:00:00-08:00', amendedBy: ['casxi-build#12', 'casxi-build@ddddddd'], prs: ['krepi#3'] });
    expect(r.extra.addedCommit).toBe('a'.repeat(40));
  });

  it('keeps a registration only in the earliest record', () => {
    const first = at('first', { addedAt: '2026-11-06T10:00:00-08:00', findings: ['KD-34'] });
    const later = at('later', { addedAt: '2026-11-07T10:00:00-08:00', findings: ['KD-34', 'KD-40'], resolves: ['KD-34'] });
    const diags = dedupeFindingActs([later, first]);
    expect([first.findings, later.findings, later.resolves]).toEqual([['KD-34'], ['KD-40'], ['KD-34']]);
    expect(diags.map(d => d.code)).toEqual(['record-finding-repeated']);
  });
});

describe('front matter', () => {
  /** The rules of a copy of koine's docs/governance/metadata.md (tests/fixtures/lib/metadata.md). */
  const RULES = parseMetadataRules(readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8'), ctx).rules;
  const WITH_RULES: RecordOptions = { ...HINTS, rules: RULES };

  it('a record with front matter takes its fields from it only: a key it does not write is none, whatever the text says', () => {
    const { r } = record('krepi__2026-11-11-f04-t08-batch1.md');
    const text = `---\nkind: batch\ndate: 2026-11-11\ntask: krepi/0.1/F04/T08\nbatch: 1\ncriteria_checked: [D4]\nprs: ["krepi#43", "casxi-build#999"]\nartifacts: ["krepi@540baf6:docs/domains/memory/vm/contract.md"]\nfindings: [KD-161]\nunknown_key: 1\n---\n\n${fixture('krepi__2026-11-11-f04-t08-batch1.md')}`;
    const { record: f, diagnostics } = parseRecord(r.id, text, ctx, WITH_RULES);
    expect(f).toMatchObject({ fromFrontMatter: true, confidence: 'front-matter', checked: ['D4'], prs: ['krepi#43', 'casxi-build#999'], findings: ['KD-161'], batch: 1 });
    expect(f!.artifacts).toEqual([{ repo: 'krepi', sha: '540baf6', path: 'docs/domains/memory/vm/contract.md', role: 'contract', record: r.id }]);
    expect(f!.fieldConfidence).toEqual({ criteria: 'front-matter', prs: 'front-matter', kind: 'front-matter', date: 'front-matter', task: 'front-matter', batch: 'front-matter', artifacts: 'front-matter', findings: 'front-matter' });
    // The text merges `540baf6`, counts D-progress and names more: none of it is the record's.
    expect([r.merges, f!.merges, f!.progress, f!.closes, f!.baseline, f!.resolves, f!.adrs]).toEqual([['krepi@540baf6'], [], {}, false, [], [], []]);
    expect([f!.budgetStated, f!.looseProgress, f!.extra.ticks, f!.extra.findingTasks, f!.extra.selfPr]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    // What is shown as written: the criteria line (line numbers are those of the file) and the ADRs and PRs named.
    expect(f!.extra.criteriaLine).toBe(r.extra.criteriaLine! + 12);
    expect(f!.extra.nature).toBe(r.extra.nature);
    // An unknown key is the front matter checks' (`front-matter-key`); nothing here reports it a second time (DD-250).
    expect(diagnostics).toEqual([]);
    expect(parseRecord(r.id, text, ctx, HINTS).diagnostics).toEqual([]);
  });

  it('takes a batch number from the front matter only (TS-09)', () => {
    const { r, codes } = record('krepi__2026-11-04-f00-t01-close.md');
    expect([codes.includes('record-batch-missing'), r.batch]).toEqual([true, undefined]);
    const text = `---\nkind: close\ndate: 2026-11-04\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria_checked: [D1, D2, D3, D4, D5, D6]\ncloses: true\n---\n\n${fixture('krepi__2026-11-04-f00-t01-close.md')}`;
    const { record: f, diagnostics } = parseRecord(r.id, text, ctx, WITH_RULES);
    expect([f!.batch, f!.fieldConfidence.batch, diagnostics]).toEqual([1, 'front-matter', []]);
    // Without the key there is none: the front matter checks report a missing required key.
    const none = parseRecord(r.id, text.replace('batch: 1\n', ''), ctx, WITH_RULES);
    expect([none.record!.batch, none.diagnostics]).toEqual([undefined, []]);
  });

  it('reads criteria_reopened of a plan change (2026-11-15); an item of another shape, and the whole key is not read', () => {
    const text = (item: string) => `---\nkind: plan-change\ndate: 2026-11-15\ntasks: [kyto/0.1/M00/T00]\ncriteria_reopened:\n  - ${item}\n---\n\n# 计划变更\n`;
    const read = (item: string) => parseRecord('progress/history/kyto/2026-11-15-x-plan-change.md', text(item), ctx, WITH_RULES).record!.criteriaReopened;
    expect(read('{task: kyto/0.1/M00/T00, after_batch: 2, criteria: [D2, D3]}')).toEqual([{ task: 'kyto/0.1/M00/T00', afterBatch: 2, criteria: ['D2', 'D3'] }]);
    expect(read('{task: kyto/0.1/M00/T00, criteria: [D2, D3]}')).toBeUndefined();
  });

  it('a block that does not parse is front matter all the same: nothing of the text stands in for it', () => {
    const { record: f, diagnostics } = parseRecord('progress/history/krepi/2026-11-11-f04-t08-batch1.md', `---\nkind: [\n---\n\n${fixture('krepi__2026-11-11-f04-t08-batch1.md')}`, ctx, WITH_RULES);
    expect(f).toMatchObject({ fromFrontMatter: true, recordKind: 'evidence', tasks: [], prs: [], confidence: 'low' });
    expect(diagnostics.map(d => [d.level, d.code])).toEqual([['warning', 'record-front-matter-invalid']]);
  });

  it('reads the context key of a start record, a leading ./ dropped', () => {
    const path = 'progress/history/koine/2026-11-20-a02-t00-start.md';
    const text = '---\nkind: start\ndate: 2026-11-20\ntask: koine/0.1/A02/T00\nbaseline: [koine@ad2567b9, krepi@e099b40]\ncontext:\n'
      + '  - "docs/governance/metadata.md#历史记录"\n  - ./plans/koine.md\n  - krepi@e099b40:docs/formal-verification.md#test-vectors\n---\n\n# 开工记录：koine/0.1/A02/T00\n';
    const { record: f, diagnostics } = parseRecord(path, text, ctx, WITH_RULES);
    expect(diagnostics.filter(d => d.code.startsWith('record-front-matter'))).toEqual([]);
    expect(f!.extra.context).toEqual([
      { entry: 'docs/governance/metadata.md#历史记录', repo: 'casxi-build', path: 'docs/governance/metadata.md', anchor: '历史记录' },
      { entry: './plans/koine.md', repo: 'casxi-build', path: 'plans/koine.md' },
      { entry: 'krepi@e099b40:docs/formal-verification.md#test-vectors', repo: 'krepi', rev: 'e099b40', path: 'docs/formal-verification.md', anchor: 'test-vectors' },
    ]);
    // A start record without the key has none.
    expect(parseRecord(path, text.replace(/context:\n(?: {2}.*\n)+/, ''), ctx, WITH_RULES).record!.extra.context).toBeUndefined();
  });

  it('splits context entries', () => {
    expect(parseContextEntry('plans/koine.md#ts-规则的读法')).toEqual({ entry: 'plans/koine.md#ts-规则的读法', repo: 'casxi-build', path: 'plans/koine.md', anchor: 'ts-规则的读法' });
    expect(parseContextEntry('atlas/query/main.ts')).toEqual({ entry: 'atlas/query/main.ts', repo: 'casxi-build', path: 'atlas/query/main.ts' });
    expect(parseContextEntry('koine@0123abcd:plans/koine.md')).toEqual({ entry: 'koine@0123abcd:plans/koine.md', repo: 'casxi-build', rev: '0123abcd', path: 'plans/koine.md' });
    expect(parseContextEntry('./plans/koine.md#x')).toEqual({ entry: './plans/koine.md#x', repo: 'casxi-build', path: 'plans/koine.md', anchor: 'x' });
    expect(parseContextEntry('krepi@e099b40:././docs/x.md')).toEqual({ entry: 'krepi@e099b40:././docs/x.md', repo: 'krepi', rev: 'e099b40', path: 'docs/x.md' });
  });

  it('splits the lines a context entry names from its path (DD-145)', () => {
    // koine's own files pinned, under both keys: koine's repository at that commit.
    expect(parseContextEntry('koine@4b001855:atlas/slice/main.ts:472–485')).toEqual({
      entry: 'koine@4b001855:atlas/slice/main.ts:472–485', repo: 'casxi-build', rev: '4b001855', path: 'atlas/slice/main.ts', line: 472, endLine: 485,
    });
    expect(parseContextEntry('casxi-build@0123abcd:plans/koine.md:7')).toEqual({
      entry: 'casxi-build@0123abcd:plans/koine.md:7', repo: 'casxi-build', rev: '0123abcd', path: 'plans/koine.md', line: 7, endLine: 7,
    });
    // Another repository's file, the range written with `-`.
    expect(parseContextEntry('kyto@855423c:tools/boards/raspberry-pi-5.toml:121-364')).toEqual({
      entry: 'kyto@855423c:tools/boards/raspberry-pi-5.toml:121-364', repo: 'kyto', rev: '855423c', path: 'tools/boards/raspberry-pi-5.toml', line: 121, endLine: 364,
    });
    // Not lines: an anchor too (the check rejects both), a line 0, a descending range.
    for (const entry of ['krepi@e099b40:docs/x.md:3#a', 'krepi@e099b40:docs/x.md:0', 'krepi@e099b40:docs/x.md:9–3']) {
      const e = parseContextEntry(entry);
      expect(e.line).toBeUndefined();
      expect(e.path).toBe(entry.slice('krepi@e099b40:'.length).replace(/#.*$/, ''));
    }
  });

  it('takes the kinds from the rules page: step and integration are two, ledger is derived, not a front matter value', () => {
    const path = 'progress/history/krepi/2026-11-11-f04-t08-step1.md';
    const read = (kind: string, opts: RecordOptions) => {
      const { record: r, diagnostics } = parseRecord(path, `---\nkind: ${kind}\ndate: 2026-11-11\ntask: krepi/0.1/F04/T08\n---\n\n# 步骤记录\n`, ctx, opts);
      return [r!.recordKind, diagnostics.map(d => [d.level, d.code])];
    };
    expect(read('step', WITH_RULES)).toEqual(['step', []]);
    expect(read('integration', WITH_RULES)).toEqual(['integration', []]);
    // A kind that is no record's: not read as what the title looks like.
    for (const opts of [WITH_RULES, HINTS]) expect(read('ledger', opts)).toEqual(['evidence', [['warning', 'record-front-matter-value']]]);
    // Every kind of the page's table has a member in the model (RecordKind).
    for (const kind of RULES.recordKinds!) expect(read(kind, WITH_RULES)).toEqual([kind, []]);
  });
});

describe('proposals', () => {
  const proposal = (file: string) => parseProposal(`docs/proposals/${file}`, fixture(`proposal__${file}`), ctx).doc as ProposalDoc;

  it('a proposal without front matter names no task: neither its 性质 nor its title gives one (0.2\'s DD-168)', () => {
    const p = proposal('krepi-device-trust.md');
    expect(p).toMatchObject({ id: 'docs/proposals/krepi-device-trust.md', kind: 'doc', docKind: 'proposal', project: 'krepi', title: 'krepi 设备信任模型与 0.1 的 MMIO 授权方式：比较提案' });
    expect(p.proposal).toEqual({ family: 'other', tasks: [], criteria: [] });
  });

  it('CAS and SYS proposals: the stable id of their title, no task of their text', () => {
    expect(proposal('cas-context-budget.md').proposal).toEqual({ id: 'CAS-CTX-001', family: 'cas-record', tasks: [], criteria: [] });
    expect(proposal('object-wait.md').proposal).toEqual({ id: 'SYS-WAIT-001', family: 'sys-feature', tasks: [], criteria: [] });
    // The id only in a bullet, before the page had front matter: none is read (proposal-head.test.ts has the head's).
    expect(proposal('low-level-proof-pilot.md').proposal).toEqual({ family: 'other', tasks: [], criteria: [] });
  });
});

const BUILD_DIR = repoDir('casxi-build');

describe.skipIf(!isRepo(BUILD_DIR))('casxi-build at c7bdb98', () => {
  let ctxAt: ExtractCtx;
  let close = () => {};
  let records: ParsedRecord[] = [];
  let proposals: ProposalDoc[] = [];
  let levels: string[] = [];

  beforeAll(async () => {
    const opened = await createContext();
    close = opened.close;
    const base = opened.ctx!;
    // The component repositories' merged PRs as of c7bdb98 (HINTS), not as their main has them now: the old reading takes
    // "kalyx #321" for a PR of casxi-build only while the PRs of kalyx are far below 321.
    for (const [key, max] of Object.entries(HINTS.prs!.maxMerged!)) {
      const repo = base.repos[key];
      if (!repo || key === 'casxi-build') continue;
      const log = repo.firstParentLog.bind(repo);
      vi.spyOn(repo, 'firstParentLog').mockImplementation(async (...args) => (await log(...args)).filter(c => (c.pr?.number ?? 0) <= max));
    }
    const snap = new Snapshot(base.build, SHA);
    ctxAt = { ...base, buildHead: SHA, snap, src: (p, l, e, a) => snap.src(p, l, e, a) };
    const part = await extractRecords(ctxAt);
    records = part.entities.filter(e => e.kind === 'record') as ParsedRecord[];
    proposals = part.entities.filter(e => e.kind === 'doc') as ProposalDoc[];
    levels = part.diagnostics.map(d => d.level);
  });
  afterAll(() => close());

  const count = <T>(xs: T[], f: (x: T) => string) => {
    const m: Record<string, number> = {};
    for (const x of xs) m[f(x)] = (m[f(x)] ?? 0) + 1;
    return m;
  };
  const NEW = new Set(['krepi', 'kalyx', 'kosmo', 'kyto', 'kyma', 'maintenance']);

  it('reads all 514 records with no warnings or errors', () => {
    expect(records).toHaveLength(514);
    expect(count(records, r => r.dir)).toEqual({ system: 223, cas: 120, krepi: 82, kalyx: 63, kosmo: 9, kyto: 8, maintenance: 5, roadmap: 2, kyma: 1, '': 1 });
    expect(levels.filter(l => l !== 'info')).toEqual([]);
  });

  it('detects kinds within the survey counts', () => {
    expect(count(records, r => r.recordKind)).toEqual({
      start: 47, batch: 40, close: 43, stop: 2, decision: 4, checkpoint: 2, directive: 1, 'owner-pause': 2, sample: 2,
      'plan-change': 17, founding: 4, instantiation: 2, reply: 1, maintenance: 5, ledger: 8, evidence: 334,
    });
    expect(count(records.filter(r => r.recordKind === 'start'), r => r.dir)).toEqual({ kalyx: 22, krepi: 21, system: 3, kosmo: 1 });
    expect(records.filter(r => r.recordKind === 'close').every(r => r.closes && r.batch !== undefined)).toBe(true);
  });

  it('finds the criteria line in 91 files (28 at line 1)', () => {
    const withLine = records.filter(r => r.extra.criteriaLine);
    expect(count(withLine, r => r.dir)).toEqual({ krepi: 52, kalyx: 32, system: 5, kosmo: 2 });
    expect(withLine.filter(r => r.extra.criteriaLine === 1)).toHaveLength(28);
  });

  it('gives every task record of the new projects its task (stage from the H1)', () => {
    const nonLegacy = records.filter(r => NEW.has(r.dir));
    expect(nonLegacy).toHaveLength(168);
    const slugged = nonLegacy.filter(r => /^[a-z]\d{2}-t\d{2}/.test(r.extra.slug ?? ''));
    expect(slugged).toHaveLength(137);
    for (const r of slugged) {
      const s = r.extra.slug!;
      expect(r.task, r.id).toMatch(new RegExp(`/${s[0].toUpperCase()}${s.slice(1, 3)}/T${s.slice(5, 7)}$`));
    }
    // Planning records ("规划记录", "决策与规划记录") have a task only when their H1 names one: the
    // tasks in their header are left alone ("`krepi/0.1/F00/T00` 的 COMPLETE 不重开") or examples.
    const taskKinds = nonLegacy.filter(r => ['start', 'batch', 'close', 'stop', 'decision', 'directive'].includes(r.recordKind));
    expect(taskKinds.filter(r => !r.task).map(r => r.id)).toEqual(taskKinds.filter(r => /规划记录/.test(r.extra.nature ?? '')).map(r => r.id));
    expect(nonLegacy.filter(r => r.task)).toHaveLength(TASKED);
    const layout = records.find(r => r.id === 'progress/history/krepi/2026-11-03-layout-tiers-checkpoints.md')!;
    expect([layout.task, layout.tasks]).toEqual([undefined, []]);
    const change = records.find(r => r.id === 'progress/history/krepi/2026-11-03-plan-change.md')!;
    expect(change.tasks).toEqual([]);
    // kalyx 0.1 and 0.2 share file slugs; the stage comes from the H1.
    expect(records.find(r => r.id === 'progress/history/kalyx/2026-11-06-f00-t00-start.md')?.task).toBe('kalyx/0.1/F00/T00');
    expect(records.find(r => r.id === 'progress/history/kalyx/2026-11-08-f00-t00-start.md')?.task).toBe('kalyx/0.2/F00/T00');
  });

  it('joins git and attributes PRs', () => {
    expect(records.filter(r => r.addedAt)).toHaveLength(514);
    expect(records.filter(r => r.addedBy)).toHaveLength(429);
    // The adding PR is one of `prs` exactly when the record says it carries its work (selfPr).
    expect(records.every(r => !r.addedBy || r.prs.includes(r.addedBy) === !!r.extra.selfPr)).toBe(true);
    expect(records.every(r => !r.addedBy || !(r.mentionedPrs ?? []).includes(r.addedBy))).toBe(true);
    const f4t8 = records.find(r => r.id === 'progress/history/krepi/2026-11-11-f04-t08-start.md')!;
    // "ADR-0040 也在这个 PR 中提交": the start PR is the record's; the 基线 PRs are mentions (coverage-2).
    expect(f4t8.prs).toEqual(['casxi-build#326']);
    expect(f4t8.mentionedPrs).toEqual(expect.arrayContaining(['casxi-build#320', 'casxi-build#321', 'casxi-build#324', 'krepi#42']));
    expect(f4t8.adrs).toEqual(['ADR-0040']);
    expect([...f4t8.prs, ...f4t8.mentionedPrs!].some(p => /^(kosmo|kalyx|kyto)#32\d$/.test(p))).toBe(false);
    expect(f4t8.baseline).toEqual(['casxi-build@f478324', 'casxi-build@7ed97f3', 'krepi@7b131a5']);
  });

  it('registers each finding once', () => {
    const owners = new Map<string, string>();
    for (const r of records) for (const f of r.findings) {
      expect(owners.has(f), `${f}: ${owners.get(f)} and ${r.id}`).toBe(false);
      owners.set(f, r.id);
    }
    expect([...owners.keys()].filter(f => f.startsWith('KD-')).length).toBeGreaterThanOrEqual(155);
    expect(owners.get('KD-142')).toBe('progress/history/krepi/2026-11-11-f03-t08-close.md');
    expect(owners.get('KD-34')).toBe('progress/history/krepi/2026-11-06-v00-t00-batch3.md');
  });

  it('adds the 25 proposals, none of which had front matter with a task then', () => {
    expect(proposals).toHaveLength(25);
    expect(count(proposals, p => p.proposal.family)).toEqual({ 'cas-record': 9, 'sys-feature': 6, other: 10 });
    expect(proposals.filter(p => p.proposal.task || p.proposal.tasks.length || p.proposal.criteria.length || p.proposal.decidedBy)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// What a record attributes to its task (the review's attribution findings). Texts follow the
// wording of the cited records at casxi-build 45d77a8, shortened.

describe('attribution', () => {
  const parse = (path: string, lines: string[]) => {
    const { record: r, diagnostics } = parseRecord(`progress/history/${path}`, lines.join('\n'), ctx, HINTS);
    return { r: r!, codes: diagnostics.map(d => d.code) };
  };

  it('a planning record has no task from its header; tasks it leaves alone are not its tasks (data-adrs-records-1)', () => {
    // krepi/2026-11-03-layout-tiers-checkpoints.md:6
    const { r, codes } = parse('krepi/2026-11-03-layout-tiers-checkpoints.md', [
      '# krepi 仓库内部布局（2026-11-03）', '',
      '- 日期：2026-11-03（America/Los_Angeles）。',
      '- 性质：规划记录。不开工任何任务，不授予任何 PASS；`krepi/0.1/F00/T00` 的 COMPLETE 不重开（TS-05）。',
      '- 依据：[ADR-0019](../../../docs/decisions/0019-krepi-layout.md)。',
    ]);
    expect(r).toMatchObject({ recordKind: 'decision', tasks: [], adrs: [], citedAdrs: ['ADR-0019'] });
    expect(r.task).toBeUndefined();
    expect(codes).not.toContain('record-no-task');
    expect(r.confidence).not.toBe('low');
    // kyto/2026-11-11-long-term-plan.md:4: a baseline id is no task of a planning record either.
    const k = parse('kyto/2026-11-11-long-term-plan.md', [
      '# kyto 长期规划与版本结构（2026-11-11）', '',
      '- 性质：决策与规划记录。不开工任何任务（`kyto/0.1/H00/T00` 的架构设计完成后也不开工）。',
      '- 基线：其前 #335 插入 `kyto/0.1/H01` 第一段。',
    ]).r;
    expect([k.task, k.tasks]).toEqual([undefined, []]);
    expect(affirmedWorkIds('不开工任何任务；`krepi/0.1/F00/T00` 的 COMPLETE 不重开，`krepi/0.1/F02/T02` D6 改写')).toEqual(['krepi/0.1/F02/T02']);
    expect([isPlanning('决策与规划记录'), isPlanning('负责人决定的记录')]).toEqual([true, false]);
  });

  it('own PRs: delivery items and their merges; baselines, rebases, other batches and explained commits are mentions (data-adrs-records-3, coverage-2)', () => {
    const { r } = parse('kalyx/2026-11-10-f00-t00-batch2.md', [
      '# 批次记录：kalyx/0.2/F00/T00 批 2', '',
      '本批勾选：D3。', '',
      '- 日期：2026-11-10（America/Los_Angeles）。',
      '- 基线：casxi-build main@`f478324`（#320 的合并）；其间合入的 PR #321、#322。',
      '- 交付：kalyx PR #25，分支 `test/full-vectors`，在 `kalyx/0.2/V00/T00` 的 PR #26 合并后变基到 main `a9e8382`，CI 通过后由会话合并为 main `04a6ddd`。结案核对后另有 kalyx PR #27（分支 `test/w`），基于 main `04a6ddd`，同样合并为 main `0e54a1b`，是第 3 个 PR。',
      '  - 同期的 kalyx #21（`kalyx/0.2/V00/T00` 批 1）在本 PR 之后合并为 main `e88909c`。',
      '  - `82c2fb6` 合入 main `08f863e`（kalyx #19）。',
      '- 审查：PR #25 按级 1，1 轮。',
    ]);
    expect(r.prs).toEqual(['kalyx#25', 'kalyx#27']);
    expect(r.mentionedPrs).toEqual(['casxi-build#320', 'casxi-build#321', 'casxi-build#322', 'kalyx#26', 'kalyx#21', 'kalyx#19']);
    expect(r.extra.selfPr).toBeUndefined();
    // A closing record: only the PRs of its own "## 批 n — 交付" section.
    const close = parse('krepi/2026-11-10-f03-t09-close.md', [
      '本批勾选：D1、D3', '', '# 2026-11-10：krepi/0.1/F03/T09 关闭', '',
      '- 日期/时区：2026-11-10（America/Los_Angeles）；同时是批 2 的批次记录。', '',
      '## 批 1 — 交付：krepi PR #34', '', '- 合并：main `dc973a0`。', '',
      '## 批 2 — 交付：krepi PR #39', '', '- 合并：main `8af7f86`。',
    ]).r;
    expect(close).toMatchObject({ batch: 2, prs: ['krepi#39'], mentionedPrs: ['krepi#34'] });
  });

  it('own PRs: a parenthetical that explains the delivery still does after one nested in it', () => {
    // The first draft of koine/2026-11-19-c00-t03-batch2.md:17 (koine@53c5a888), shortened.
    const { r } = parse('koine/2026-11-19-c00-t03-batch2.md', [
      '# 批次记录：koine/0.1/C00/T03 批 2', '', '本批未勾选（第 2 次）', '',
      '- 交付：本批的 koine PR（分支 `koine/c00-t03-batch2`，自 main@`8e982340`（koine#537）开出；批 1 合并之后合并的 koine#538（kosmo 的关闭记录与 kosmo 0.1 状态页）与 koine#537（只改 `atlas/`）不改本批的文件），内容提交 `a5472232`（目录表）；以合并提交合并。',
    ]);
    expect(r).toMatchObject({ prs: [], mentionedPrs: ['casxi-build#537', 'casxi-build#538'], extra: { selfPr: true } });
    // A PR the delivery names before the parenthetical stays own; a link's destination is no parenthetical.
    const own = parse('koine/2026-11-19-a02-t01-batch4.md', [
      '# 批次记录：koine/0.1/A02/T01 批 4', '', '本批未勾选（第 4 次）', '',
      '- 交付：条目的 `atlas/` PR [koine#527](https://github.com/casxi-lab/koine/pull/527)（分支 `koine/a02-t01-dd27`，基点 main@`7aedb70f`（koine#525）；其间合并的 [koine#526](https://github.com/casxi-lab/koine/pull/526)（只改记录）不改 `atlas/`），以合并提交合并为 main@`4e75e604`。',
    ]).r;
    // A link's URL gives `koine#N` beside the text's `casxi-build#N`; the PR entity is the latter.
    const one = (prs: string[] = []) => [...new Set(prs.map(p => p.replace(/^koine#/, 'casxi-build#')))];
    expect([one(own.prs), one(own.mentionedPrs)]).toEqual([['casxi-build#527'], ['casxi-build#525', 'casxi-build#526']]);
    // Only the parenthetical's own words count, not those nested in it; parentheses in inline code
    // do not count; an ASCII parenthetical reads alike.
    const delivery = (line: string) => parse('krepi/2026-11-08-f01-t02-batch1.md', ['# 批次记录：krepi/0.1/F01/T02 批 1', '', '本批勾选：D1。', '', line]).r;
    expect(delivery('- 交付：本批的 krepi PR（krepi#40（实现）、krepi#41（测试）），以合并提交合并。').prs).toEqual(['krepi#40', 'krepi#41']);
    expect(delivery('- 交付：本批的 krepi PR krepi#40（改 `split(` 一处）、krepi#41，以合并提交合并。').prs).toEqual(['krepi#40', 'krepi#41']);
    expect(delivery('- 交付：本批的 krepi PR krepi#40（只读 `[0, 0x4000_0000)` 之内，之后合并的 krepi#41 不改本批的文件）。')).toMatchObject({ prs: ['krepi#40'], mentionedPrs: ['krepi#41'] });
    expect(delivery('- 交付：本批的 krepi PR (分支 x，自 main@`8e982340`（krepi#38）开出；之后合并的 krepi#39 不改本批的文件)。')).toMatchObject({ prs: [], mentionedPrs: ['krepi#38', 'krepi#39'] });
    // Nested parentheticals are those the depth counts: either width closes one, and parentheses in
    // inline code neither open nor close one.
    expect(delivery('- 交付：本批的 krepi PR（krepi#40（实现)、krepi#41（测试)），以合并提交合并。').prs).toEqual(['krepi#40', 'krepi#41']);
    expect(delivery('- 交付：本批的 krepi PR（krepi#40 (`f)` 修正)、krepi#41），以合并提交合并。').prs).toEqual(['krepi#40', 'krepi#41']);
    expect(delivery('- 交付：本批的 krepi PR krepi#40（`f(` 之后合并的 `)` krepi#41 不改本批的文件）。')).toMatchObject({ prs: ['krepi#40'], mentionedPrs: ['krepi#41'] });
  });

  it('本 PR: the adding PR carries the batch, and is the record\'s PR once git says which (data-adrs-records-3 b)', () => {
    const { r } = parse('kalyx/2026-11-11-f00-t01-batch1.md', [
      '# 批次记录：kalyx/0.2/F00/T01 批 1', '', '本批勾选：D1–D4。', '',
      '- 交付：本 PR 中的 [ADR-0038](../../../docs/decisions/0038-kalyx-grammar.md)。这是预算 2 个 PR 中的第 1 个。',
    ]);
    expect(r).toMatchObject({ prs: [], adrs: ['ADR-0038'], extra: { selfPr: true }, budgetStated: { used: 1, limit: 2, text: '这是预算 2 个 PR 中的第 1 个' } });
    attachRecordGit([r], [{ sha: 'e'.repeat(40), t: '2026-11-11T12:00:00-08:00', title: 'Merge', pr: { number: 319 }, changes: [{ status: 'A', path: r.id }] } as never]);
    expect(r.prs).toEqual(['casxi-build#319']);
    // A close or decision record that names no PR of its own came with its record PR.
    const d = parse('kosmo/2026-11-11-f04-t02-close.md', ['# 批次记录：kosmo/0.1/F04/T02 批 2（结案）', '', '本批勾选：D4，任务 COMPLETE。', '', '- 预算：S，1 批，用 1。']).r;
    expect(d).toMatchObject({ extra: { selfPr: true }, budgetStated: { used: 1 } });
  });

  it('ADRs: what the record decided or committed with it; citations apart; "不另写 ADR" names none (data-adrs-records-2, -11)', () => {
    const start = parse('krepi/2026-11-11-f04-t08-start.md', [
      '# 开工记录：krepi/0.1/F04/T08', '',
      '问题 A 所要的修订 ADR-0020 P2 的 [ADR-0040](../../../docs/decisions/0040-krepi-child.md) 也在这个 PR 中提交。',
    ]).r;
    expect(start).toMatchObject({ adrs: ['ADR-0040'], citedAdrs: ['ADR-0020'], extra: { selfPr: true } });
    const stop = parse('kalyx/2026-11-06-f01-t04-stop.md', ['# 停止记录：kalyx/0.1/F01/T04', '', '负责人同日选定 A，本原形取首项系数，记入 ADR-0026。']).r;
    expect(stop.adrs).toEqual(['ADR-0026']);
    const change = parse('krepi/2026-11-08-plan-change.md', ['# krepi 0.1 计划变更（2026-11-08）', '', '- 性质：计划变更。不另写 ADR，只说明 OD-K20 与 ADR-0016 的关系。']).r;
    expect(change).toMatchObject({ adrs: [], citedAdrs: ['ADR-0016'] });
  });

  it('future, elsewhere and rewrite statements are not resolutions (data-adrs-records-11)', () => {
    const { r } = parse('kyto/2026-11-10-reinstantiation.md', [
      '# kyto 0.1 重新实例化（2026-11-10）', '',
      '- 性质：负责人批准的计划变更（TS-06）。',
      '- **状态页**：样件登记从 kyma 状态页移来；OD-M01 删除（见下）。',
      '- krepi 0.1 状态的 OD-K26 保留，到第 4 步的 krepi 计划变更合入后删去。',
      '- 第 4 步：`krepi/0.1/F00/T04` 的拆分，经负责人批准；合入后删去 OD-K26。',
      '- KD-104 删去表池一句（A:359–365），只留指向 KD-129 的一句。',
      '- KD-143 已由 CC:185 标明，按开工记录由关闭记录删去。',
      '- KD-140 写明 MD-03 处置后的处理。',
      '- 发现：KD-16、KD-25 已处置，从发现登记删去；KD-12 由本记录删去。',
    ]);
    expect(r.resolves).toEqual(['KD-12', 'KD-16', 'KD-25', 'OD-M01']);
  });

  it('reads three-digit owner-decision ids and ranges across two and three digits, not four-digit ones (OD-D108)', () => {
    // The words of a record without front matter are read by the old reading (extractor/old-reading/records.ts), which
    // keeps two and three digits: no closed record has a longer number, and the frozen files stay as they are.
    const { r } = parse('koine/2026-11-28-x.md', [
      '# 维护记录', '',
      '- 发现：OD-D99–OD-D101 已处置，从待负责人决定删去；OD-D104 由本记录删去。',
      '- 发现：OD-D1000 已处置。',
    ]);
    expect(r.resolves).toEqual(['OD-D99', 'OD-D100', 'OD-D101', 'OD-D104']);
  });

  it('another project or task that opens the clause registers there, not the record', () => {
    // The first draft of koine/2026-11-19-c00-t03-batch2.md:58 (koine@53c5a888), shortened.
    const koine = parse('koine/2026-11-19-c00-t03-batch2.md', [
      '# 批次记录：koine/0.1/C00/T03 批 2', '', '本批未勾选（第 2 次）', '',
      '- **告知**：koine#536 于 16:05:48 PST 合并为 `b9a39719`。kosmo 照告知的读法登记 UD-68（koine#538）。',
      '- 发现：登记 DD-90；koine 登记 DD-91。',
      '- 发现：照 kosmo 的读法登记 DD-92；按 kosmo 告知登记 DD-93。',
    ]).r;
    // A subject later in the clause is not one ("照 kosmo 的读法", "按 kosmo 告知"): the record registers.
    expect(koine.findings).toEqual(['DD-90', 'DD-91', 'DD-92', 'DD-93']);
    // krepi/2026-11-14-v00-t12-plan-change.md:13 and krepi/2026-11-18-v00-t13-plan-change.md:13.
    const krepi = parse('krepi/2026-11-18-v00-t13-plan-change.md', [
      '# krepi 0.1 计划变更：krepi/0.1/V00/T13（2026-11-18）', '',
      '- 性质：负责人批准的计划变更（TS-06）。',
      '  - `krepi/0.1/V00/T05` 批 3 登记 KD-186，归属是下一个改动陈述的任务。',
      '  - `krepi/0.1/V00/T12` 开工时登记 KD-190，建议归属写明由计划变更定。',
      '  - `krepi/0.1/V00/T13` 开工时登记 KD-195；krepi 登记 KD-196。',
      '', '| 项 | 说明 |', '| --- | --- |', '| 1 | `krepi/0.1/V00/T05` 批 3 登记 KD-187 |', '| 2 | 登记 KD-198 |',
    ]).r;
    expect(krepi).toMatchObject({ task: 'krepi/0.1/V00/T13', findings: ['KD-195', 'KD-196', 'KD-198'] });
    // A possessive opening names where the record registers (kosmo/2026-11-09-long-term-plan.md:43, shortened).
    const where = parse('kosmo/2026-11-09-long-term-plan.md', [
      '# kosmo 长期规划与 0.1 的重新实例化（2026-11-09）', '',
      '- krepi 的页：称呼与覆盖矩阵、KD-66 的处置、新登记 KD-72。',
    ]).r;
    expect(where.findings).toEqual(['KD-72']);
  });

  it('a baseline commit takes the repository of its 基线 clause, `owner/repo` in backticks included', () => {
    const { r } = parse('kyto/2026-11-10-reinstantiation.md', [
      '# kyto 0.1 重新实例化（2026-11-10）', '',
      '- 基线：casxi-build 分支 `docs/kyto-reinstantiation`，起点 main@`d3f6c5a`；kyto main@`5c3a799`；`casxi-lab/kyma` 已归档，main@`3dd6dd9`；krepi main@`8af7f86`。',
    ]);
    expect(r.baseline).toEqual(['casxi-build@d3f6c5a', 'kyto@5c3a799', 'kyma@3dd6dd9', 'krepi@8af7f86']);
  });

  it('denominators: one line with several keys is split; totals come from the item, not its breakdowns (data-adrs-records-9)', () => {
    const { r } = parse('kalyx/2026-11-06-f01-t04-start.md', [
      '# 开工记录：kalyx/0.1/F01/T04', '', '## 分母清单', '',
      '- D2：5 例。D3：2 例。D4：2 例。',
      '- D1：文法总表 9 项，兼容核对 4 行；D6：11 项，分派表命令清单 @ `cee291c` 共 65 行；D7：契约 4 项与分工 1 条，会签稿 8 项。',
      '- D5：冻结句 93 项（附录 B）；其中环境变量 14 项、分类约定 12 项；提取参数 Charon 7 项、Aeneas 9 项。D5 原文点名的负例都在 93 项内。',
      '- D8：guard 情形 9 项；决策 4 的测量 2 次；原文点名的负例都在 93 项内。',
    ]);
    const d = r.denominators!;
    expect([d.D2, d.D3, d.D4]).toEqual([{ total: 5, text: '5 例。', counts: [5] }, { total: 2, text: '2 例。', counts: [2] }, { total: 2, text: '2 例。', counts: [2] }]);
    expect(d.D1).toEqual({ text: '文法总表 9 项，兼容核对 4 行', counts: [9, 4] });
    expect(d.D6).toMatchObject({ total: 65 });
    expect(d.D7).toEqual({ text: '契约 4 项与分工 1 条，会签稿 8 项。', counts: [4, 1, 8] });
    expect(d.D5).toMatchObject({ total: 93, counts: [93, 7, 9] });
    expect(d.D8).toMatchObject({ total: 9, counts: [9, 2] });
  });

  it('counters: keys named together take them in turn; "Dk 的" its own; a counter no key governs is loose (data-adrs-records-7)', () => {
    // krepi/2026-11-07-v00-t00-batch4.md:3, batch1.md:3, batch6.md:3; krepi/2026-11-11-f04-t08-batch1.md:5
    expect(parseProgress('。推进计数型判据 D2 与 D4（冻结句清单由 48/93 增至 88/93，D4 的 guard 情形 9/9）；D4 的决策 4 实测在批 5。')).toEqual({ D2: '88/93', D4: '9/9' });
    const loose: string[] = [];
    expect(parseProgress('。推进 D1（两栏清单、三条一致性）与 D5（配方、发布 workflow），冻结句清单完成 9/93。', loose)).toEqual({});
    expect(loose).toEqual(['9/93']);
    const loose6: string[] = [];
    expect(parseProgress('冻结句清单由 88/93 增至 93/93；D2、D3、D6 余下的部分要等批 7。', loose6)).toEqual({});
    expect(loose6).toEqual(['93/93']);
    expect(parseProgress('\nD5 推进 7/28（vm 的 7 项）与规则来源 1/4；D6 完成 PR 1 的改动范围核对（1/3）；D1、D2、D4 未推进。')).toEqual({ D5: '7/28、1/4', D6: '1/3' });
  });

  it('artifacts: files of the delivery and criterion items with the batch\'s merge commit; no basenames, no negated files (data-adrs-records-4)', () => {
    const { r } = parse('kalyx/2026-11-06-f01-t04-batch1.md', [
      '# 批次记录：kalyx/0.1/F01/T04 批 1（结案）', '', '本批勾选：D1–D2，任务 COMPLETE。', '',
      '- 交付：kalyx PR #13，分支 `feat/terms`，基于 main `296bf56`。CI 通过后由会话合并为 main `0869cb7`。',
      '- 内容：',
      '  - `src/term.rs` 与 `src/term/` 下 11 个子模块：',
      '    - `lib.rs` 的导出；',
      '  - `docs/components/terms/contract.md`：',
      '    - 规范形不变式，每条都附证据。',
      '- 判据：',
      '  - D1：`tests/term_properties.rs` 有 7 组性质测试。',
      '  - D2：映射表写在 `vectors/README.md`；冻结为 `vectors/r02.tsv @ 89f0630，58 条`；不改 `Cargo.toml`；按 `docs/conventions/testing.md` 的规则。',
    ]);
    expect(r.artifacts.map(a => `${a.repo}@${a.sha}:${a.path}`)).toEqual([
      'kalyx@0869cb7:src/term.rs', 'kalyx@0869cb7:src/term/', 'kalyx@0869cb7:docs/components/terms/contract.md',
      'kalyx@0869cb7:tests/term_properties.rs', 'kalyx@0869cb7:vectors/README.md', 'kalyx@89f0630:vectors/r02.tsv',
    ]);
    // A repository-creation start record: the files of each initial commit (krepi/2026-11-03-f00-t00-start.md:24–28).
    const s = parse('krepi/2026-11-03-f00-t00-start.md', [
      '# 开工记录：krepi/0.1/F00/T00', '', '| 仓库 | 提交 | 文件 |', '| --- | --- | --- |',
      '| krepi | `ac5b5f0add47c32069315d5404f93a46ad94d352` | `.gitignore`、`AGENTS.md`、`docs/architecture.md`（3） |',
      '| kalyx | `772b04f485c4768e31a7a5ee7418908cff89005b` | `README.md`（1） |',
    ]).r;
    expect(s.artifacts.map(a => `${a.repo}@${a.sha}:${a.path}`)).toEqual(['krepi@ac5b5f0:.gitignore', 'krepi@ac5b5f0:AGENTS.md', 'krepi@ac5b5f0:docs/architecture.md', 'kalyx@772b04f:README.md']);
    // Top-level files only by name: `rust-toolchain.toml` opens a sentence of a criterion section.
    const t = parse('krepi/2026-11-04-f00-t01-close.md', ['本批勾选：D1', '', '# 2026-11-04：krepi/0.1/F00/T01', '', '## D1：工具链', '', '`rust-toolchain.toml` 固定 `channel = "1.99.0"`。`mod.rs` 不变。']).r;
    expect(t.artifacts.map(a => a.path)).toEqual(['rust-toolchain.toml']);
  });

  it('merges: only the merge commits of the record\'s own PRs; merge tables and 合并提交 lines (verify data-adrs-records-3)', () => {
    // krepi/2026-11-07-v00-t00-close.md:8,12: a summary of every batch's merge before the batch's own.
    const close = parse('krepi/2026-11-07-v00-t00-close.md', [
      '本批勾选：D5', '', '# 2026-11-07：krepi/0.1/V00/T00 关闭', '',
      '- 7 个 krepi PR 都在本机用 noreply 身份 `--no-ff` 合并：#10 → `cc61130`，#16 → `dcb5f96`，#17 → `b7c2b5d`。',
      '- 交付：krepi PR #17（分支 `formal/qualification-revision`，提交 `b979c3b`），负责人审阅批准后合并为 main `b7c2b5d`。',
    ]).r;
    expect(close).toMatchObject({ prs: ['krepi#17'], merges: ['krepi@b7c2b5d'] });
    // krepi/2026-11-10-f03-t07-batch1.md:8 (main merged into the branch first) and
    // krepi/2026-11-08-f02-t00-batch1.md:9 (another task's PR merged meanwhile).
    const b1 = parse('krepi/2026-11-10-f03-t07-batch1.md', [
      '# 批次记录：krepi/0.1/F03/T07 批 1', '', '本批勾选：D1。', '',
      '- 交付：krepi PR #35（分支 `docs/objects`）。',
      '  - 合并：负责人批准 head `4b7d42a`。把 main `dc973a0`（#34）机械合入为 `c7eb2f5`：只有本 PR 的 5 个文件。以 noreply 身份在本机 `--no-ff` 合并为 main `0f2fc85`。',
      '  - 同期的 krepi #21（`krepi/0.1/F00/T06` 批 1）在本 PR 之后合并为 main `e88909c`。',
    ]).r;
    expect(b1).toMatchObject({ prs: ['krepi#35'], merges: ['krepi@0f2fc85'] });
    // "main `d6eedb7`（krepi #37）机械合入为 …" in a 合并 item without 合并为 (krepi/2026-11-10-f03-t07-close.md:12).
    const m = parse('krepi/2026-11-10-v00-t06-close.md', [
      '本批勾选：D1', '', '# 2026-11-10：krepi/0.1/V00/T06', '',
      '- krepi PR #40（`formal/mutants-calibration`，基点 `d6eedb7`）：`ba94a51`。',
      '- 合并：负责人批准。main `d6eedb7`（krepi #37）机械合入为 `046dbd6`；main `e823ddc`（`e823ddcccd96f4a9513228c1f129db6a4deeddd3`）。',
    ]).r;
    expect(m.merges).toEqual(['krepi@e823ddc']);
    // The 合并提交 column: the row of the record's batch (krepi/2026-11-06-f00-t03-close.md:10–14).
    const t03 = parse('krepi/2026-11-06-f00-t03-close.md', [
      '本批勾选：D1–D6', '', '# 2026-11-06：krepi/0.1/F00/T03 工具 crate 的搬运与 QEMU 运行器', '',
      '- Task：`krepi/0.1/F00/T03`。本记录同时是批 3 的批次记录与关闭记录。', '',
      '| 批 | PR | PR head | PR 运行 | 合并提交 | main 运行 |', '| --- | --- | --- | --- | --- | --- |',
      '| 1 | [#8](https://github.com/casxi-lab/krepi/pull/8) | `ad72ca3` | 42178074005 | `02d9ef4` | 42180520030 |',
      '| 3 | [#11](https://github.com/casxi-lab/krepi/pull/11) | `f65a996` | 42214270549 | `93473d1` | 42215265455 |',
    ]).r;
    expect(t03).toMatchObject({ batch: 3, prs: ['krepi#11'], merges: ['krepi@93473d1'] });
    // A 仓库 column (krepi/2026-11-05-f00-t02-close.md:10–14).
    const t02 = parse('krepi/2026-11-05-f00-t02-close.md', [
      '本批勾选：D1–D4', '', '# 2026-11-05：krepi/0.1/F00/T02', '',
      '| 仓库 | PR | PR head | 合并提交 |', '| --- | --- | --- | --- |',
      '| krepi | [#6](https://github.com/casxi-lab/krepi/pull/6) | `7beaea5` | `80b53df` |',
      '| kosmo | [#3](https://github.com/casxi-lab/kosmo/pull/3) | `70eb1af` | `e603a8b` |',
    ]).r;
    expect(t02.merges).toEqual(['krepi@80b53df', 'kosmo@e603a8b']);
    // "以合并提交合入：krepi `…`、kosmo `…`" (krepi/2026-11-04-f00-t01-close.md:12).
    const t01 = parse('krepi/2026-11-04-f00-t01-close.md', [
      '本批勾选：D1–D6', '', '# 2026-11-04：krepi/0.1/F00/T01', '',
      '- 仓库/提交：',
      '  - `casxi-lab/krepi` [PR #2](https://github.com/casxi-lab/krepi/pull/2)，分支 `build/xtask-check`。',
      '  - `casxi-lab/kosmo` [PR #2](https://github.com/casxi-lab/kosmo/pull/2)，分支 `docs/drop-section`。',
      '  - 负责人审阅后批准合并，经 REST API 以合并提交合入：krepi `786f3f40a0c9fc3c3911f7d71229e9b5f958f2b3`、kosmo `d69db125316d29e8b4f07cb1c0e403fb5a88eed8`，父提交分别是原 main 与各 PR 的 head。',
    ]).r;
    expect(t01).toMatchObject({ prs: ['krepi#2', 'kosmo#2'], merges: ['krepi@786f3f4', 'kosmo@d69db12'] });
    // "合并提交 `…`" in a 合并 item (krepi/2026-11-05-f01-t00-close.md:9,13).
    const f01 = parse('krepi/2026-11-05-f01-t00-close.md', [
      '本批勾选：D6', '', '# 2026-11-05：krepi/0.1/F01/T00', '',
      '- D6（批 2）：`casxi-lab/krepi` [PR #4](https://github.com/casxi-lab/krepi/pull/4)，分支 `docs/security-model`，变基到 main@`a598edd` 后 head `cfea780`。',
      '- 合并：负责人审阅后批准，在本机用 noreply 身份合并，合并提交 `2c8928a6978b2fd9c7ec9c846384072616578438`。',
    ]).r;
    expect(f01.merges).toEqual(['krepi@2c8928a']);
    // A start record cites merges as context (krepi/2026-11-08-f02-t00-start.md:153); its files keep no commit.
    const s = parse('krepi/2026-11-08-f02-t00-start.md', [
      '# 开工记录：krepi/0.1/F02/T00', '', '- 位置：`docs/domains/boot-platform/README.md`（域页面）。',
      '- 生成器已在 main 上（krepi #18 → `71af8f7`，[V00/T09 关闭记录](2026-11-08-v00-t09-close.md)），所以按前一种情形。',
    ]).r;
    expect(s).toMatchObject({ merges: [], artifacts: [{ repo: 'krepi', path: 'docs/domains/boot-platform/README.md' }] });
    expect(s.artifacts[0].sha).toBeUndefined();
  });

  it('merges from git: another PR\'s merge leaves a record, an own PR\'s merge it does not name joins, in merge order', () => {
    const r = parse('krepi/2026-11-09-f02-t00-close.md', ['# 关闭记录：krepi/0.1/F02/T00', '']).r;
    Object.assign(r, { prs: ['krepi#25', 'krepi#27', 'casxi-build#260'], merges: ['krepi@08f863e', 'krepi@e88909c'] });
    const legacy = parse('cas/2026-10-26-formal-mutant-builds.md', ['# 记录', '']).r;
    Object.assign(legacy, { prs: ['casxi-cas#59'], merges: ['casxi-cas@0000001'] });
    const index: MergeIndex = {
      byPr: new Map([['krepi#21', { id: 'krepi@e88909c', ct: 1 }], ['krepi#25', { id: 'krepi@ae3debf', ct: 2 }], ['krepi#27', { id: 'krepi@08f863e', ct: 3 }]]),
      byCommit: new Map([['krepi@e88909c', { pr: 'krepi#21', ct: 1 }], ['krepi@ae3debf', { pr: 'krepi#25', ct: 2 }], ['krepi@08f863e', { pr: 'krepi#27', ct: 3 }], ['casxi-cas@0000001', { pr: 'casxi-cas#58', ct: 1 }]]),
    };
    const diags = reconcileMerges([r, legacy], index);
    expect(r.merges).toEqual(['krepi@ae3debf', 'krepi@08f863e']);
    expect(legacy.merges).toEqual(['casxi-cas@0000001']);
    expect(diags.map(d => d.code)).toEqual(['record-merges-from-git']);
  });

  it('artifacts: paths relative to a stated directory, excluded files, candidates only git can confirm (verify data-adrs-records-4)', () => {
    const trees = { krepi: repoTree(['docs/domains/README.md', 'docs/domains/boot-platform/README.md', 'docs/domains/boot-platform/boot/requirements.md', 'docs/domains/boot-platform/boot/contract.md', 'tools/Cargo.lock', 'xtask/src/main.rs']) };
    const read = (path: string, lines: string[]) => parseRecord(`progress/history/${path}`, lines.join('\n'), ctx, { ...HINTS, trees });
    // krepi/2026-11-08-f02-t00-batch1.md:6,15: `boot/…` under the domain directory named before it.
    const b = read('krepi/2026-11-08-f02-t00-batch1.md', [
      '# 批次记录：krepi/0.1/F02/T00 批 1', '', '本批勾选：D1。', '',
      '- 交付：krepi PR #22（分支 `boot/qemu-virt`），负责人审阅批准后合并为 main `a655ec6`。',
      '- 内容：',
      '  - 文档：域页面 `docs/domains/boot-platform/README.md`，由域索引链接；`boot/requirements.md`（`BOOT-R01`）与 `boot/contract.md`（入口表）。',
    ]).record!;
    expect(b.artifacts.map(a => `${a.repo}@${a.sha}:${a.path}`)).toEqual([
      'krepi@a655ec6:docs/domains/boot-platform/README.md', 'krepi@a655ec6:docs/domains/boot-platform/boot/requirements.md', 'krepi@a655ec6:docs/domains/boot-platform/boot/contract.md',
    ]);
    // krepi/2026-11-05-f00-t03-batch1.md:8: "顶层 `tools/` 工作区（…自带 `Cargo.lock`）".
    const t03 = read('krepi/2026-11-05-f00-t03-batch1.md', [
      '# 批次记录：krepi/0.1/F00/T03 批 1', '', '本批勾选：D1。', '',
      '- 交付：krepi PR #8，合并为 main `02d9ef4`。',
      '- 内容：',
      '  - 顶层 `tools/` 工作区（package `krepi-tools`，MIT，自带 `Cargo.lock`）接入 `cargo xtask check`；',
    ]);
    expect(t03.record!.artifacts.map(a => `${a.sha}:${a.path}`)).toEqual(['02d9ef4:tools/Cargo.lock']);
    expect(t03.candidates).toEqual([{ path: 'tools/', repos: ['krepi'], line: 7 }]);
    // krepi/2026-11-04-f00-t01-close.md:38 (D5): workspace roots and "两者各有 `Cargo.lock`" are candidates,
    // so is `.cargo/config.toml` (no change verb); `.gitignore` opens a clause.
    const t01 = read('krepi/2026-11-04-f00-t01-close.md', [
      '本批勾选：D5', '', '# 2026-11-04：krepi/0.1/F00/T01', '', '## D5：布局与新克隆', '',
      '内核工作区 `kernel/`（`krepi-abi`）、用户态工作区 `user/`（`krepi-sdk`，经工作区依赖 `../kernel/abi`），两者各有 `Cargo.lock`；`xtask/` 自成工作区，经 `.cargo/config.toml` 的别名运行；`.gitignore` 的 `/target/` 改为 `target/`。',
    ]);
    expect(t01.record!.artifacts.map(a => a.path)).toEqual(['.gitignore']);
    expect(t01.candidates!.map(c => c.path)).toEqual(['kernel/', 'user/', 'kernel/Cargo.lock', 'user/Cargo.lock', 'xtask/', '.cargo/config.toml']);
    // krepi/2026-11-05-f00-t02-close.md:16–17: "三仓共用同一份 `…`" in every repository; "kosmo、kalyx 新建 `xtask/`".
    const t02 = read('krepi/2026-11-05-f00-t02-close.md', [
      '本批勾选：D2', '', '# 2026-11-05：krepi/0.1/F00/T02', '',
      '- D2：三仓共用同一份 `xtask/src/workflows.rs`（`yaml-rust2 =0.13.0`），三条规则各 1 个负例。',
      '- D1：kosmo、kalyx 新建 `xtask/` 检查入口。',
    ]);
    expect(t02.candidates).toEqual([
      { path: 'xtask/src/workflows.rs', repos: ['krepi'], everyRepo: true, line: 5 }, { path: 'xtask/', repos: ['kosmo'], line: 6 }, { path: 'xtask/', repos: ['kalyx'], line: 6 },
    ]);
    // krepi/2026-11-10-v00-t06-batch1.md:19 ("## D3 的判断", "入库为"); a scope "只改 `docs/`" is no artifact.
    const v = read('krepi/2026-11-10-v00-t06-batch1.md', [
      '# 批次记录：krepi/0.1/V00/T06 批 1', '', '本批勾选：D3。', '',
      '- 交付：krepi PR #36，合并为 main `9cc19e6`。', '  - 范围：只改 `docs/` 与 `open.json`。', '',
      '## D3 的判断', '', '- 夹具的采集：crate 在 `artifacts/krepi/v00-t06/revision1/crate/`（入库为 `xtask/src/formal/fixtures/classify/`）。',
      '- head 1 的清单分类后由 `64200e1` 入库（`verification/qualification/calibration/mutants/calibration.json`，记运行 42951119220）。',
    ]);
    expect(v.record!.artifacts.map(a => `${a.sha}:${a.path}`)).toEqual(['9cc19e6:xtask/src/formal/fixtures/classify/', '9cc19e6:verification/qualification/calibration/mutants/calibration.json']);
    expect(v.candidates).toBeUndefined();
    // Files the text leaves out: "不在分母内" (kalyx/2026-11-06-f01-t03-batch1.md:33), "，不入库".
    const k = parse('kalyx/2026-11-06-f01-t03-batch1.md', [
      '# 批次记录：kalyx/0.1/F01/T03 批 1', '', '本批勾选：D2。', '',
      '- 交付：kalyx PR #11，合并为 main `296bf56`。',
      '- 判据：', '  - D2：`src/number/dyadic_tests.rs` 带入 8 例。`src/number/migration.rs` 的 2 例不在分母内，也各记一行。',
      '- 内容：`tests/a.rs` 与 `scratch/x.md`，不入库。',
    ]).r;
    expect(k.artifacts.map(a => `${a.sha}:${a.path}`)).toEqual(['296bf56:src/number/dyadic_tests.rs']);
    // The table after "`docs/domains/objects-capabilities/` 下四份文件的 SHA-256：" (krepi/2026-11-10-f03-t07-close.md:51–58).
    const tb = parse('krepi/2026-11-10-f03-t07-close.md', [
      '本批勾选：D2', '', '# 2026-11-10：krepi/0.1/F03/T07', '', '- 交付：krepi PR #38，合并为 main `5e3c8d8`。',
      '- `docs/domains/objects-capabilities/` 下四份文件的 SHA-256：', '', '| 文件 | SHA-256 |', '| --- | --- |', '| `objects/contract.md` | `3ab027d3` |',
    ]).r;
    expect(tb.artifacts.map(a => `${a.sha}:${a.path}`)).toEqual(['5e3c8d8:docs/domains/objects-capabilities/objects/contract.md']);
  });

  it('budget statements of a record', () => {
    const b = (line: string) => parse('krepi/2026-11-09-f01-t02-close.md', ['# 关闭记录：krepi/0.1/F01/T02', '', line]).r.budgetStated;
    expect(b('- 预算：M（≤2 PR），用 2 个（casxi-build PR #175、krepi PR #4）；ADR 与记录 PR 不计（TS-03）。')).toMatchObject({ used: 2, limit: 2 });
    expect(b('- 执行：代理执行。预算 S：每仓 1 次初始推送，合计按 1 个 PR 计，已用完；本记录所在的 PR 不另计（TS-03）。')).toMatchObject({ used: 1 });
    expect(b('- 预算 M：实现仓库 0 个 PR；本记录所在的 PR 不另计（TS-03）。')).toMatchObject({ used: 0 });
    expect(b('- 交付：kalyx PR #28。PR 共用 3 个（#22、#25、#28），预算 4 个。')).toMatchObject({ used: 3, limit: 4 });
    expect(b('- 预算：S，PR 1 个（本记录所在的 casxi-build PR；开工记录随 #315 合入），完整门 0 次。')).toMatchObject({ used: 1 });
  });
});
