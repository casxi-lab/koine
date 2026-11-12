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
import { parseDocument } from 'yaml';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { HistoryRecord } from '../../shared/model.ts';
import { createContext, parseCtx, Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import { splitFrontMatter } from '../../extractor/lib/frontmatter.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import {
  artifactPaths, attachRecordGit, cjkNumber, dedupeFindingActs, deriveRecordFrontMatter, detectKind, expandCriteria,
  expandFindingRange, extractRecords, findCriteriaLine, formatArtifactRef, inferRecordSeries, parseArtifactRef,
  parseDayValue, parseProgress, parseProposal, parseRecord, recordPathInfo, renderRecordFrontMatter,
  RECORD_FM_KEYS, type ParsedRecord, type ProposalDoc, type RecordOptions,
} from '../../extractor/sources/records.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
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
    expect(formatArtifactRef({ repo: 'kalyx', path: 'src/number.rs' })).toBe('kalyx:src/number.rs');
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
    expect(r.prs).toEqual(['krepi#41', 'krepi#42', 'casxi-build#307', 'casxi-build#317']);
    expect(r.merges).toEqual(['krepi@7c1d4bf', 'krepi@7b131a5']);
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
    // "PR #32、#33 的正文" names kalyx PR #32 without the repository: below the casxi-build floor.
    expect(r.prs).toEqual(['kalyx#33', 'kalyx#34', 'kalyx#32']);
    expect(r.merges).toEqual(['kalyx@8b44dd5', 'kalyx@28738af']);
    expect(r.artifacts.filter(a => a.role === 'data').map(a => a.path)).toEqual([
      'progress/data/kalyx-0.2/f03-t00-operations.tsv', 'progress/data/kalyx-0.2/f03-t00-tests.tsv',
      'progress/data/kalyx-0.2/f03-t00-changes.tsv', 'progress/data/kalyx-0.2/f03-t00-rb-inputs.tsv',
      'progress/data/kalyx-0.2/f03-t00-witnesses.tsv',
    ]);
    expect(r.artifacts.filter(a => a.repo === 'kalyx').map(a => a.path)).toEqual(['src/number.rs', 'src/number/power.rs', 'src/number/integer.rs', 'tests/integers.rs']);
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
    expect(k.denominators?.D2).toEqual({ total: 134, text: '134 项：' });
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
    expect(r.prs).toEqual(['casxi-build#272', 'krepi#26', 'krepi#29', 'krepi#27']);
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
    expect(r.prs).toEqual(['casxi-build#175', 'krepi#4']);
    expect(r.resolves).toEqual(['KD-15']);
  });

  it('owner pause, sample, checkpoint, maintenance, founding', () => {
    const pause = record('kyto__2026-11-11-e00-owner-pause.md').r;
    expect(pause).toMatchObject({ recordKind: 'owner-pause', task: 'kyto/0.1/E00', tasks: ['kyto/0.1/E00', 'kyto/0.1/E00/T00', 'kyto/0.1/E00/T01'] });
    const sample = record('kyto__2026-11-11-cm5-arrival.md').r;
    expect(sample).toMatchObject({ recordKind: 'sample', adrs: ['ADR-0039'], extra: { sample: 'CM5 与官方 CM5 IO Board', event: 'arrived' } });
    expect(sample.task).toBeUndefined();
    const cp = record('kalyx__2026-11-07-checkpoint-v0.1.0.md').r;
    expect(cp).toMatchObject({ recordKind: 'checkpoint', extra: { tag: 'kalyx@v0.1.0', commit: 'kalyx@b07e0c5' }, findings: [] });
    const m = record('maintenance__2026-11-10-kyto-public.md').r;
    expect(m).toMatchObject({ recordKind: 'maintenance', project: 'build', adrs: ['ADR-0036', 'ADR-0031', 'ADR-0029'], prs: [] });
    const f = record('kyma__2026-11-08-founding.head.md').r;
    expect(f).toMatchObject({ recordKind: 'founding', adrs: ['ADR-0031'], extra: { projects: ['kyma', 'kyto'] } });
    // "PR #248、#251–#253" are PRs; the queue positions "#1–#16、#21–#24 …" are not.
    expect(f.prs).toEqual(['casxi-build#250', 'casxi-build#248', 'casxi-build#251', 'casxi-build#252', 'casxi-build#253', 'casxi-build#254', 'casxi-build#255']);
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
    expect(r?.prs).toEqual(['krepi#34', 'casxi-build#133', 'casxi-build#180']);
    const d = diagnostics.find(x => x.code === 'record-pr-implausible')!;
    expect(d.level).toBe('info');
    expect(d.message).toMatch(/^progress\/history\/krepi\/2026-11-04-f01-t01-start\.md: 8 PR-like number\(s\) not read as PRs: #16 \(a queue position, line 4\)/);
    // #16, #17, #50–#52 (queue positions), krepi #0, casxi-build #1326 and #1412 (beyond its merged PRs).
    expect(d.src?.line).toBe(4);
  });

  it('a session-named casxi-build PR is corrected', () => {
    const text = '# 开工记录：krepi/0.1/F04/T08\n\n- 基线：其间合入的 #321–#324（kalyx #321、kyto #322）\n';
    const { record: r, diagnostics } = parseRecord('progress/history/krepi/2026-11-11-f04-t08-start.md', text, ctx, HINTS);
    expect(r?.prs).toEqual(['casxi-build#321', 'casxi-build#322']);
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
  it('derives schema keys in order and renders YAML that reads back the same in YAML 1.2 and 1.1', () => {
    const { r } = record('krepi__2026-11-11-f04-t08-batch1.md');
    const { data, confidence, applicable } = deriveRecordFrontMatter(r);
    expect(applicable).toBe(true);
    expect(data).toEqual({
      kind: 'batch', date: '2026-11-11', task: 'krepi/0.1/F04/T08', batch: 1, criteria_checked: ['D3'],
      criteria_progress: { D5: '7/28、1/4', D6: '1/3' }, prs: ['krepi#43'], merges: ['krepi@540baf6'],
      artifacts: ['krepi:verification/open.json', 'krepi@540baf6:docs/domains/memory/vm/requirements.md', 'krepi@540baf6:docs/domains/memory/vm/contract.md'],
      findings: ['KD-161', 'KD-162', 'KD-163'],
    });
    expect(confidence).toMatchObject({ kind: 'high', task: 'high', criteria_progress: 'low', findings: 'medium' });
    const yaml = renderRecordFrontMatter(data);
    expect(yaml).toBe([
      '---',
      'kind: batch',
      'date: 2026-11-11',
      'task: krepi/0.1/F04/T08',
      'batch: 1',
      'criteria_checked: [D3]',
      'criteria_progress: {D5: "7/28、1/4", D6: "1/3"}',
      'prs: ["krepi#43"]',
      'merges: [krepi@540baf6]',
      'artifacts: ["krepi:verification/open.json", "krepi@540baf6:docs/domains/memory/vm/requirements.md", "krepi@540baf6:docs/domains/memory/vm/contract.md"]',
      'findings: [KD-161, KD-162, KD-163]',
      '---',
      '',
    ].join('\n'));
    const fm = splitFrontMatter(`${yaml}\n# x\n`);
    expect(fm.error).toBeUndefined();
    expect(fm.warnings).toBeUndefined();
    expect(fm.data).toEqual(data);
    const v11 = parseDocument(yaml.split('\n').slice(1, -2).join('\n'), { version: '1.1' }).toJS() as Record<string, unknown>;
    expect({ ...v11, date: data.date }).toEqual(data);
    expect(Object.keys(fm.data!)).toEqual(RECORD_FM_KEYS.filter(k => k in data));
  });

  it('quotes anything YAML could read as another type', () => {
    expect(renderRecordFrontMatter({ kind: 'sample', sample: 'CM5 与官方 CM5 IO Board', tasks: ['yes', '0.1', '1234567', '2026-11-11'], closes: true, denominators: { D3: 34 } }))
      .toBe('---\nkind: sample\ntasks: ["yes", "0.1", "1234567", "2026-11-11"]\nsample: "CM5 与官方 CM5 IO Board"\ncloses: true\ndenominators: {D3: 34}\n---\n');
  });

  it('a record with front matter takes its fields from it and reports drift', () => {
    const { r } = record('krepi__2026-11-11-f04-t08-batch1.md');
    const text = `---\nkind: batch\ndate: 2026-11-11\ntask: krepi/0.1/F04/T08\nbatch: 1\ncriteria_checked: [D4]\nprs: ["krepi#43", "casxi-build#999"]\nartifacts: ["krepi@540baf6:docs/domains/memory/vm/contract.md"]\nfindings: [KD-161]\nunknown_key: 1\n---\n\n${fixture('krepi__2026-11-11-f04-t08-batch1.md')}`;
    const { record: f, diagnostics } = parseRecord(r.id, text, ctx, HINTS);
    expect(f).toMatchObject({ fromFrontMatter: true, confidence: 'front-matter', checked: ['D4'], prs: ['krepi#43', 'casxi-build#999'], findings: ['KD-161'], batch: 1 });
    expect(f!.artifacts).toEqual([{ repo: 'krepi', sha: '540baf6', path: 'docs/domains/memory/vm/contract.md', role: 'contract', record: r.id }]);
    expect(f!.fieldConfidence).toMatchObject({ criteria: 'front-matter', prs: 'front-matter', kind: 'front-matter', progress: 'low' });
    // Fields absent from the front matter are still derived.
    expect(f!.merges).toEqual(['krepi@540baf6']);
    // The criteria line is found after the block; line numbers are those of the file.
    expect(f!.extra.criteriaLine).toBe(r.extra.criteriaLine! + 12);
    expect(diagnostics.map(d => d.code).sort()).toEqual(['record-front-matter-differs', 'record-front-matter-key']);
  });

  it('round trip: derived front matter prepended to the record reads back the same facts', () => {
    for (const name of ['krepi__2026-11-11-f03-t08-close.md', 'kalyx__2026-11-11-f03-t00-start.md', 'kyto__2026-11-11-cm5-arrival.md', 'kalyx__2026-11-07-checkpoint-v0.1.0.md']) {
      const { r } = record(name);
      const yaml = renderRecordFrontMatter(deriveRecordFrontMatter(r).data);
      const { record: back, diagnostics } = parseRecord(r.id, `${yaml}\n${fixture(name)}`, ctx, HINTS);
      expect(diagnostics.filter(d => d.code.startsWith('record-front-matter'))).toEqual([]);
      const facts = (x: HistoryRecord) => ({ kind: x.recordKind, day: x.day, task: x.task, tasks: x.tasks, batch: x.batch, checked: x.checked, closes: x.closes, prs: x.prs, merges: x.merges, adrs: x.adrs, findings: x.findings, resolves: x.resolves, baseline: x.baseline, artifacts: x.artifacts.map(formatArtifactRef) });
      expect(back!.fromFrontMatter).toBe(true);
      expect(facts(back!)).toEqual(facts(r));
    }
  });

  it('legacy records are not front matter candidates', () => {
    expect(deriveRecordFrontMatter(record('system__2026-10-11-local-irq-state.md').r).applicable).toBe(false);
  });
});

describe('proposals', () => {
  const proposal = (file: string) => parseProposal(`docs/proposals/${file}`, fixture(`proposal__${file}`), ctx).doc as ProposalDoc;

  it('krepi comparison proposals: task, batch and criteria from 性质', () => {
    const p = proposal('krepi-device-trust.md');
    expect(p).toMatchObject({ id: 'docs/proposals/krepi-device-trust.md', kind: 'doc', docKind: 'proposal', project: 'krepi', title: 'krepi 设备信任模型与 0.1 的 MMIO 授权方式：比较提案' });
    expect(p.proposal).toEqual({ family: 'comparison', task: 'krepi/0.1/F01/T03', tasks: ['krepi/0.1/F01/T03'], batch: 2, criteria: ['D2'] });
    expect(proposal('krepi-extraction-blockers.md').proposal).toEqual({ family: 'comparison', task: 'krepi/0.1/F01/T06', tasks: ['krepi/0.1/F01/T06'], criteria: ['D3'] });
  });

  it('CAS and SYS proposals: stable id and version, feature and proof tasks', () => {
    expect(proposal('cas-context-budget.md').proposal).toMatchObject({ id: 'CAS-CTX-001', version: '3', family: 'cas-record', task: 'cas/0.5/F00/T00' });
    expect(proposal('object-wait.md').proposal).toMatchObject({ id: 'SYS-WAIT-001', version: '1', family: 'sys-feature', task: 'system/V00/T03', tasks: ['system/V00/T03', 'system/V05/T02', 'system/V06/T03', 'system/V00/T04'] });
    // The id only in a bullet; a range of tasks.
    expect(proposal('low-level-proof-pilot.md').proposal).toMatchObject({ id: 'SYS-LOW-001', task: 'system/M08/T00' });
    expect(proposal('low-level-proof-pilot.md').proposal.tasks).toContain('system/M08/T04');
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
    expect(nonLegacy.filter(r => ['start', 'batch', 'close', 'stop', 'decision', 'directive'].includes(r.recordKind)).every(r => r.task)).toBe(true);
    expect(nonLegacy.filter(r => r.task)).toHaveLength(141);
    // kalyx 0.1 and 0.2 share file slugs; the stage comes from the H1.
    expect(records.find(r => r.id === 'progress/history/kalyx/2026-11-06-f00-t00-start.md')?.task).toBe('kalyx/0.1/F00/T00');
    expect(records.find(r => r.id === 'progress/history/kalyx/2026-11-08-f00-t00-start.md')?.task).toBe('kalyx/0.2/F00/T00');
  });

  it('joins git and attributes PRs', () => {
    expect(records.filter(r => r.addedAt)).toHaveLength(514);
    expect(records.filter(r => r.addedBy)).toHaveLength(429);
    expect(records.every(r => !r.addedBy || !r.prs.includes(r.addedBy))).toBe(true);
    const f4t8 = records.find(r => r.id === 'progress/history/krepi/2026-11-11-f04-t08-start.md')!;
    expect(f4t8.prs).toEqual(expect.arrayContaining(['casxi-build#321', 'casxi-build#324', 'krepi#42']));
    expect(f4t8.prs.some(p => /^(kosmo|kalyx|kyto)#32\d$/.test(p))).toBe(false);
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

  it('adds the 25 proposals with derived metadata', () => {
    expect(proposals).toHaveLength(25);
    expect(count(proposals, p => p.proposal.family)).toEqual({ 'cas-record': 9, 'sys-feature': 7, comparison: 6, selection: 1, position: 1, 'plan-change': 1 });
    const krepi = proposals.filter(p => p.path.startsWith('docs/proposals/krepi-'));
    expect(krepi.filter(p => p.proposal.task)).toHaveLength(7);   // all but krepi-proof-gate.md
  });
});
