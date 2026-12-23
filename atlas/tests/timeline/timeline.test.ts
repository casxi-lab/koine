import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { GitChange, GitCommit } from '../../extractor/lib/git.ts';
import { ZERO_SHA } from '../../extractor/lib/git.ts';
import {
  branchFirstCommits, isTrackedPage, laDay, laTime, mergeEvents, nextDay, pageProject, parseStatusSnapshot, recordHead, replayHistory,
  timelineEntities, type PageSnapshot, type RecordHead, type Replay, type ReplayIO,
} from '../../extractor/timeline.ts';
import { branchProject, inferPrTasks, parseRecordHead, proseFindingState, titleProject } from '../../extractor/old-reading/timeline.ts';

const fixture = (name: string) => readFileSync(new URL(`../fixtures/timeline/${name}`, import.meta.url), 'utf8');

describe('time helpers', () => {
  it('formats America/Los_Angeles times across the DST change', () => {
    // #127 and #128 of casxi-build: local ISO strings with mixed offsets, monotonic epochs.
    expect(laTime(1793728800)).toBe('2026-11-03T10:00:00-08:00');
    expect(laTime(Date.parse('2026-11-01T01:58:01-07:00') / 1000)).toBe('2026-11-01T01:58:01-07:00');
    expect(laTime(Date.parse('2026-11-01T01:00:10-08:00') / 1000)).toBe('2026-11-01T01:00:10-08:00');
    // A GitHub merge with a +0800 committer offset is shown in Los Angeles time.
    expect(laTime(Date.parse('2026-10-25T03:00:00+08:00') / 1000)).toBe('2026-10-24T12:00:00-07:00');
    expect(laDay(Date.parse('2026-11-12T04:07:51Z') / 1000)).toBe('2026-11-11');
    expect(nextDay('2026-10-31')).toBe('2026-11-01');
    expect(nextDay('2026-11-01')).toBe('2026-11-02');
  });
});

describe('parseStatusSnapshot', () => {
  it('reads milestone, task, checkpoint, owner-decision and finding tables of a current page', () => {
    const s = parseStatusSnapshot(fixture('krepi-0.1-c7bdb98.md'));
    expect(s.rows.map(r => [r.id, r.kind, r.work, r.result])).toEqual([
      ['krepi/0.1/F00', 'milestone', 'IN PROGRESS', 'NOT RUN'],
      ['krepi/0.1/F01', 'milestone', 'IN PROGRESS', 'NOT RUN'],
      ['krepi/0.1/F00/T03', 'task', 'COMPLETE', 'PASS'],
      ['krepi/0.1/F00/T04', 'task', 'BLOCKED', 'NOT RUN'],
    ]);
    expect(s.rows[3].note).toMatch(/^队列第 23 位；负责人暂停（2026-11-10）/);
    expect(s.rows[3].line).toBeGreaterThan(s.rows[2].line);
    expect(s.checkpoints.map(c => [c.tag, c.tagged])).toEqual([
      ['v0.1.0-dev.1', undefined], ['v0.1.0-dev.2', undefined], ['v0.1.0-dev.3', undefined], ['v0.1.0-dev.4', undefined], ['v0.1.0', undefined],
    ]);
    expect(s.ods.map(o => [o.id, o.state])).toEqual([['OD-K02', 'open'], ['OD-K05', 'open']]);
    expect(s.ods[1].text).toBe('Linear：恢复同步，还是在跟踪约定里明确停用');
    expect(s.findings.map(f => [f.id, f.day, f.state])).toEqual([
      ['KD-27', '2026-11-05', 'open'],
      ['KD-38', '2026-11-07', 'open'],          // `负责人 2026-11-08 决定（OD-K18）`: already decided
      ['KD-72', '2026-11-09', 'open'],
    ]);
    expect(s.diagnostics).toEqual([]);
  });

  it('reads the early `引用 | Linear 显示名 | 工作状态 | 验证结果与验收条件` variant by header text', () => {
    const s = parseStatusSnapshot(fixture('system-b99bacf.md'));
    const byId = new Map(s.rows.map(r => [r.id, r]));
    expect(byId.get('system/M00')).toMatchObject({ kind: 'milestone', work: 'COMPLETE', result: 'PASS' });
    // The free-text cell contributes its leading token and becomes the note.
    expect(byId.get('system/M00')!.note).toBe('PASS，仅模拟：固定 Rust 工具链、交叉构建、ELF/EL1 启动、串口回显和致命 BRK 诊断');
    expect(byId.get('system/M01')).toMatchObject({ work: 'COMPLETE', result: 'QUALIFIED' });
    expect(byId.get('system/M04')).toMatchObject({ work: 'PLANNED', result: 'NOT RUN' });
    // `M05-0 COMPLETE / PASS：…` has no leading token: no result, and a vocabulary diagnostic.
    expect(byId.get('system/M05')!.work).toBe('IN PROGRESS');
    expect(byId.get('system/M05')!.result).toBeUndefined();
    expect(s.diagnostics).toEqual([
      expect.objectContaining({ level: 'warning', code: 'status-vocabulary', line: byId.get('system/M05')!.line }),
    ]);
  });

  it('reads the tag cell of a checkpoint (retagged kalyx v0.1.0)', () => {
    const s = parseStatusSnapshot(fixture('kalyx-0.1-checkpoint.md'));
    expect(s.checkpoints).toEqual([expect.objectContaining({ tag: 'v0.1.0', tagged: 'f9ca441' })]);
    expect(s.checkpoints[0].cell).toContain('`b07e0c5`');
  });

  it('classifies findings by the prose prefix of 建议归属', () => {
    const s = parseStatusSnapshot(fixture('kosmo-0.1-findings.md'));
    expect(s.findings.map(f => [f.id, f.state, f.stateSource])).toEqual([
      ['UD-01', 'resolved', 'prose'],
      ['UD-02', 'open', 'none'],
      ['UD-25', 'transferred', 'prose'],
    ]);
    expect(proseFindingState('已纳入 `kalyx/0.2/F01/T03`（项核心扩展）')).toBe('absorbed');
    expect(proseFindingState('本版不处理')).toBe('deferred');
    expect(proseFindingState('负责人决定：…')).toBe('awaiting-owner');
    expect(proseFindingState('`krepi/0.1/F01/T02`')).toBeUndefined();
  });

  it('reads R stages from progress/README.md', () => {
    const s = parseStatusSnapshot(fixture('progress-README-stages.md'));
    expect(s.rows.map(r => [r.id, r.kind, r.work, r.result])).toEqual([
      ['R00', 'stage', 'COMPLETE', 'PASS'],
      ['R01', 'stage', 'IN PROGRESS', 'QUALIFIED'],
      ['R02', 'stage', 'COMPLETE', 'PASS'],
      ['R03', 'stage', 'PLANNED', 'NOT RUN'],
      ['R04', 'stage', 'PLANNED', 'NOT RUN'],
      ['R05', 'stage', 'PLANNED', 'NOT RUN'],
      ['R06', 'stage', 'PLANNED', 'NOT RUN'],
    ]);
  });

  it('reads the future register format (状态/来源 columns, 已处置 and 已决定 sub-tables)', () => {
    const text = [
      '# kyto 0.1 阶段：当前状态', '',
      '## 待负责人决定', '',
      '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |',
      '| OD-M02 | 采集设备 | `kyto/0.1/H01/T00` | 取 (a) |', '',
      '### 已决定', '',
      '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |',
      '| OD-M01 | 2026-11-09 | 取 CM5 | [ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) |', '',
      '## 发现登记', '',
      '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |', '| --- | --- | --- | --- | --- | --- |',
      '| MD-07 | 2026-11-12 | OPEN | `kyto/0.1/H00/T00` 批 1 | 某问题 | `kyto/0.1/H01/T00` |',
      '| MD-08 | 2026-11-12 | LATER | — | 另一问题 | — |', '',
      '### 已处置', '',
      '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |', '| --- | --- | --- | --- | --- | --- |',
      '| MD-03 | 2026-11-10 | RESOLVED | PR #314 | 已处置的问题 | 已处置：见计划变更 |',
      '',
    ].join('\n');
    const s = parseStatusSnapshot(text);
    expect(s.ods.map(o => [o.id, o.state])).toEqual([['OD-M02', 'open'], ['OD-M01', 'decided']]);
    expect(s.findings.map(f => [f.id, f.state, f.stateSource])).toEqual([
      ['MD-07', 'open', 'column'], ['MD-08', 'unknown', 'column'], ['MD-03', 'resolved', 'column'],
    ]);
    expect(s.diagnostics.map(d => d.code)).toEqual(['finding-state-vocabulary']);
  });

  it('reports width drift, duplicate rows and rows without a work id instead of throwing', () => {
    const text = [
      '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
      '| kosmo/0.1/F00/T00 | PLANNED | NOT RUN | 队列第 1 位 |',
      '| kosmo/0.1/F00/T00 | COMPLETE | PASS | 重复 |',
      '| kosmo/0.1/F00/T01 | DONE | PASS |',
      '| 合计 | — | — | — |',
      '',
    ].join('\n');
    const s = parseStatusSnapshot(text);
    expect(s.rows.map(r => [r.id, r.work, r.result])).toEqual([['kosmo/0.1/F00/T00', 'PLANNED', 'NOT RUN'], ['kosmo/0.1/F00/T01', undefined, 'PASS']]);
    expect(s.diagnostics.map(d => d.code).sort()).toEqual(['status-row-duplicate', 'status-row-id', 'status-vocabulary', 'table-row-width']);
  });
});

describe('page paths', () => {
  it('tracks status pages and archives and knows their projects', () => {
    expect(isTrackedPage('progress/projects/krepi-0.1.md')).toBe(true);
    expect(isTrackedPage('progress/archive/system.md')).toBe(true);
    expect(isTrackedPage('progress/milestones/M01-system.md')).toBe(true);
    expect(isTrackedPage('progress/README.md')).toBe(true);
    expect(isTrackedPage('progress/history/krepi/2026-11-03-f00-t00-close.md')).toBe(false);
    expect(pageProject('progress/projects/cas-features.md')).toBe('cas');
    expect(pageProject('progress/archive/kyma-0.1.md')).toBe('kyma');
    expect(pageProject('progress/README.md')).toBeUndefined();
  });
});

describe('parseRecordHead', () => {
  it('finds the H1 after an older criteria line and reads its task ids', () => {
    expect(parseRecordHead(fixture('record-krepi-f00-t00-close.md'))).toEqual({
      title: '2026-11-03：krepi/0.1/F00/T00 推送三个初始提交并关闭', tasks: ['krepi/0.1/F00/T00'], fromFrontMatter: false,
    });
    expect(parseRecordHead(fixture('record-kalyx-f03-t00-close.md'))).toEqual({
      title: '批次记录：kalyx/0.2/F03/T00 批 2（结案）', tasks: ['kalyx/0.2/F03/T00'], fromFrontMatter: false,
    });
  });

  it('prefers front matter task/tasks', () => {
    const text = '---\nkind: plan-change\ndate: 2026-11-11\ntask: kyto/0.1/H01/T00\ntasks: [kyto/0.1/H01/T01, kyto/0.1/H01]\n---\n\n# kyto 0.1 计划变更：kyto/0.1/H00/T00\n';
    expect(parseRecordHead(text)).toEqual({
      title: 'kyto 0.1 计划变更：kyto/0.1/H00/T00', tasks: ['kyto/0.1/H01/T00', 'kyto/0.1/H01/T01'], fromFrontMatter: true,
    });
  });
});

describe('PR inference', () => {
  const known = (ids: string[]) => (id: string) => ids.includes(id);

  it('reads the project from the title scope or the branch', () => {
    expect(titleProject('docs(kalyx): close kalyx/0.2/F03/T00')).toBe('kalyx');
    expect(titleProject('docs(hardware): re-instantiate kyto 0.1')).toBeUndefined();
    expect(branchProject('docs/kyto-reinstantiation')).toEqual({ project: 'kyto', rest: 'reinstantiation' });
    expect(branchProject('docs/adr-0026-kalyx-sums')).toEqual({ project: 'kalyx', rest: 'sums' });
    expect(branchProject('docs/foundation-next')).toEqual({ project: 'cas', rest: 'next' });
    expect(branchProject('chore/heavy-tests')).toEqual({ rest: 'heavy-tests' });
  });

  it('expands qualified ids, ranges, bare forms, lists and branch tokens', () => {
    expect(inferPrTasks({
      title: 'docs(kalyx): close kalyx/0.2/F03/T01 and record batch 1 of F03/T00', branch: 'docs/kalyx-f03-t01-close',
      project: 'kalyx', stages: ['0.2'], recordTasks: [], known: known(['kalyx/0.2/F03/T00', 'kalyx/0.2/F03/T01']),
    })).toEqual(['kalyx/0.2/F03/T01', 'kalyx/0.2/F03/T00']);
    expect(inferPrTasks({
      title: 'docs(krepi): close F01/T00, T01 and T06', project: 'krepi', stages: ['0.1'], recordTasks: [],
      known: known(['krepi/0.1/F01/T00', 'krepi/0.1/F01/T01', 'krepi/0.1/F01/T06']),
    })).toEqual(['krepi/0.1/F01/T00', 'krepi/0.1/F01/T01', 'krepi/0.1/F01/T06']);
    expect(inferPrTasks({
      title: 'docs(kyto): owner pause of kyto/0.1/E00/T00–T02', project: 'kyto', stages: ['0.1'], recordTasks: [], known: () => false,
    })).toEqual(['kyto/0.1/E00/T00', 'kyto/0.1/E00/T01', 'kyto/0.1/E00/T02']);
    expect(inferPrTasks({
      title: 'docs(krepi): register the kosmo display stack inputs for F01/T03-T04', project: 'krepi', stages: ['0.1'], recordTasks: [],
      known: known(['krepi/0.1/F01/T03', 'krepi/0.1/F01/T04']),
    })).toEqual(['krepi/0.1/F01/T03', 'krepi/0.1/F01/T04']);
    // Unversioned system ids from the branch; record tasks are kept as written.
    expect(inferPrTasks({
      title: '登记 M20/T03 的集线器', branch: 'docs/system-m20-t03-hub', project: 'system', stages: [''],
      recordTasks: ['system/M20/T04'], known: known(['system/M20/T03']),
    })).toEqual(['system/M20/T03', 'system/M20/T04']);
  });

  it('drops a bare id whose stage is ambiguous or unknown', () => {
    const ids = ['kalyx/0.1/F00/T00', 'kalyx/0.2/F00/T00'];
    expect(inferPrTasks({ title: 'docs(kalyx): close F00/T00', branch: 'docs/kalyx-f00-t00-close', project: 'kalyx', stages: ['0.1', '0.2'], recordTasks: [], known: known(ids) })).toEqual([]);
    expect(inferPrTasks({ title: 'docs(kalyx): close F00/T00', branch: 'docs/kalyx-f00-t00-close', project: 'kalyx', stages: ['0.2'], recordTasks: [], known: known(ids) })).toEqual(['kalyx/0.2/F00/T00']);
    expect(inferPrTasks({ title: 'docs(kalyx): close F09/T09', project: 'kalyx', stages: ['0.2'], recordTasks: [], known: known(ids) })).toEqual([]);
  });

  it('finds the oldest commit of a merged branch', () => {
    const log = [
      ['m2', 'm1 b3', 'Merge pull request #2 from o/x'],
      ['b3', 'b2', 'fix: c'],
      ['b2', 'b1 m1', 'Merge main into x'],
      ['b1', 'm0', 'feat: a'],
      ['m1', 'm0 a1', 'Merge pull request #1 from o/y'],
      ['a1', 'm0', 'docs: y'],
      ['m0', '', 'init'],
    ].map(f => f.join('\x1f')).join('\n');
    const out = branchFirstCommits(log, new Set(['m0', 'm1', 'm2']));
    expect(out.get('m2')).toEqual({ sha: 'b1', subject: 'feat: a' });
    expect(out.get('m1')).toEqual({ sha: 'a1', subject: 'docs: y' });
    expect(out.has('m0')).toBe(false);
  });
});

// ---- synthetic replay ------------------------------------------------------------------------

const PAGE = 'progress/projects/krepi-0.1.md';
const ARCHIVE = 'progress/archive/krepi-0.1.md';

function page(rows: string[], findings: string[] = [], ods: string[] = [], tag = '未打'): string {
  return [
    '# krepi 0.1 阶段：当前状态', '',
    '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', ...rows, '',
    '## 版本检查点', '', '| 版本（标签） | 标签 | 收据 |', '| --- | --- | --- |', `| \`v0.1.0-dev.1\` | ${tag} | — |`, '',
    '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |', '| --- | --- | --- | --- |', ...ods, '',
    '## 发现登记', '', '| 编号 | 日期 | 发现 | 建议归属 |', '| --- | --- | --- | --- |', ...findings, '',
  ].join('\n');
}

const row = (id: string, work: string, result: string, note = '—') => `| ${id} | ${work} | ${result} | ${note} |`;
const T00 = 'krepi/0.1/F00/T00', T01 = 'krepi/0.1/F00/T01', T02 = 'krepi/0.1/F00/T02', M00 = 'krepi/0.1/F00';
const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');

const texts = new Map<string, string>([
  [blob(1), page([row(M00, 'PLANNED', 'NOT RUN'), row(T00, 'PLANNED', 'NOT RUN'), row(T01, 'PLANNED', 'NOT RUN')],
    ['| KD-01 | 2026-11-03 | 第一项 | `krepi/0.1/F00/T01` |'], ['| OD-K01 | 许可证 | — | 先用 MIT |'])],
  [blob(2), page([row(M00, 'IN PROGRESS', 'NOT RUN'), row(T00, 'IN PROGRESS', 'NOT RUN'), row(T01, 'PLANNED', 'NOT RUN')],
    ['| KD-02 | 2026-11-03 | 第二项 | 负责人决定：取 (a) |'])],
  [blob(3), page([row(M00, 'IN PROGRESS', 'NOT RUN'), row(T00, 'COMPLETE', 'PASS'), row(T01, '进行中？', 'NOT RUN')],
    ['| KD-02 | 2026-11-03 | 第二项 | 负责人决定：取 (a) |'], [], '`v0.1.0-dev.1` → `abc1234`（标签对象 `def5678`）')],
  [blob(5), page([row(M00, 'IN PROGRESS', 'NOT RUN'), row(T00, 'COMPLETE', 'PASS'), row(T02, 'PLANNED', 'NOT RUN')],
    ['| KD-02 | 2026-11-03 | 第二项 | `krepi/0.1/F00/T02` |'])],
  [blob(10), '# krepi 0.1 阶段里程碑\n'],
  [blob(11), '# ADR-0001：多仓库\n'],
  [blob(12), '# 开工记录：krepi/0.1/F00/T00\n'],
]);

const io: ReplayIO = {
  async page(b) { return parseStatusSnapshot(texts.get(b) ?? ''); },
  async head(b): Promise<RecordHead> { return recordHead(texts.get(b) ?? ''); },
};

const change = (status: GitChange['status'], path: string, b: string, oldBlob = ZERO_SHA, oldPath?: string): GitChange => ({
  status, path, blob: b, oldBlob, mode: status === 'D' ? '000000' : '100644', oldMode: status === 'A' ? '000000' : '100644', ...(oldPath ? { oldPath } : {}),
});

function commitOf(n: number, iso: string, changes: GitChange[], pr?: { number: number; branch?: string; title?: string }): GitCommit {
  return {
    sha: sha(n), parents: pr ? [sha(n - 1), sha(100 + n)] : n > 1 ? [sha(n - 1)] : [], t: iso, ct: Date.parse(iso) / 1000,
    author: 'A', authorEmail: 'a@example.org', subject: pr ? `Merge pull request #${pr.number} from o/${pr.branch}` : `docs: commit ${n}`,
    body: pr?.title ?? '', ...(pr ? { pr: { number: pr.number, owner: 'o', ...(pr.branch ? { branch: pr.branch } : {}), ...(pr.title ? { title: pr.title } : {}) } } : {}),
    changes,
  };
}

const LOG: GitCommit[] = [
  commitOf(1, '2026-11-03T10:00:00-08:00', [
    change('A', 'docs/decisions/0001-multi-repository.md', blob(11)),
    change('A', 'plans/krepi-0.1.md', blob(10)),
    change('A', PAGE, blob(1)),
    change('A', 'progress/history/krepi/2026-11-03-f00-t00-start.md', blob(12)),
  ]),
  commitOf(2, '2026-11-03T15:00:00-08:00', [change('M', PAGE, blob(2), blob(1))],
    { number: 2, branch: 'docs/krepi-f00-t00-start', title: 'docs(krepi): start krepi/0.1/F00/T00' }),
  commitOf(3, '2026-11-05T09:00:00-08:00', [change('M', PAGE, blob(3), blob(2)), change('M', 'plans/krepi-0.1.md', blob(10), blob(10))],
    { number: 3, branch: 'docs/krepi-f00-t01-batch1', title: '登记批 1 并打标签' }),
  commitOf(4, '2026-11-06T09:00:00-08:00', [change('R', ARCHIVE, blob(3), blob(3), PAGE)],
    { number: 4, branch: 'docs/krepi-archive', title: 'docs(krepi): archive the status page' }),
  commitOf(5, '2026-11-06T23:30:00-08:00', [change('M', ARCHIVE, blob(5), blob(3)), change('M', 'plans/krepi-id-migration.md', blob(13), blob(14))],
    { number: 5, branch: 'docs/krepi-renumber', title: 'docs(krepi): renumber F00/T01 as F00/T02' }),
];

describe('replayHistory (synthetic history)', () => {
  let r: Replay;
  beforeAll(async () => { r = await replayHistory(LOG, io, { lastDay: '2026-11-08' }); });

  it('records first appearance and only real status changes', () => {
    expect(r.statusHistory[T00].map(c => [c.commit, c.work, c.result])).toEqual([
      [sha(1), 'PLANNED', 'NOT RUN'], [sha(2), 'IN PROGRESS', 'NOT RUN'], [sha(3), 'COMPLETE', 'PASS'],
    ]);
    expect(r.statusHistory[T00][1]).toMatchObject({ t: '2026-11-03T15:00:00-08:00', pr: 'casxi-build#2' });
    // The unreadable `进行中？` cell carries PLANNED forward; the row then vanishes (renumbered).
    expect(r.statusHistory[T01].map(c => [c.commit, c.work ?? null, c.removed ?? false])).toEqual([
      [sha(1), 'PLANNED', false], [sha(5), null, true],
    ]);
    expect(r.statusHistory[M00].map(c => c.work)).toEqual(['PLANNED', 'IN PROGRESS']);
  });

  it('emits events in commit order; moving a page to the archive changes nothing', () => {
    const at = (n: number) => r.events.filter(e => e.commit === sha(n)).map(e => `${e.kind} ${e.entity}${e.from ? ` ${e.from}` : ''}${e.to ? ` → ${e.to}` : ''}`);
    expect(at(1)).toEqual([
      'version-instantiated krepi@0.1 → plans/krepi-0.1.md',
      'adr-added ADR-0001 → docs/decisions/0001-multi-repository.md',
      'record-added progress/history/krepi/2026-11-03-f00-t00-start.md',
      `task-added ${T00} → PLANNED / NOT RUN`,
      `task-added ${T01} → PLANNED / NOT RUN`,
      `milestone-status ${M00} → PLANNED / NOT RUN`,
      'finding-added KD-01 → open',
      'od-added OD-K01 → open',
    ]);
    expect(at(2)).toEqual([
      `milestone-status ${M00} PLANNED / NOT RUN → IN PROGRESS / NOT RUN`,
      `task-status ${T00} PLANNED / NOT RUN → IN PROGRESS / NOT RUN`,
      'finding-added KD-02 → awaiting-owner',
      'finding-removed KD-01 open',
      'od-removed OD-K01 open → deleted',
    ]);
    expect(at(3)).toEqual([
      'plan-changed krepi@0.1',
      `task-status ${T00} IN PROGRESS / NOT RUN → COMPLETE / PASS`,
      'checkpoint-tagged krepi@v0.1.0-dev.1 未打 → abc1234',
    ]);
    expect(at(4)).toEqual([]);
    expect(at(5)).toEqual([
      `task-added ${T02} → PLANNED / NOT RUN`,
      `task-removed ${T01} PLANNED / NOT RUN`,
      'finding-state KD-02 awaiting-owner → open',
    ]);
    const removed = r.events.find(e => e.kind === 'task-removed')!;
    expect(removed.note).toBe(`从 ${ARCHIVE} 删去；同一提交新增 1 个 krepi/0.1 编号，可能为重新编号；编号对照见 plans/krepi-id-migration.md`);
    expect(removed).toMatchObject({ project: 'krepi', pr: 'casxi-build#5', day: '2026-11-06' });
    expect(r.events.find(e => e.kind === 'adr-added')!.title).toBe('新增 ADR-0001：多仓库');
    expect(new Set(r.events.map(e => e.id)).size).toBe(r.events.length);
  });

  it('reports the unreadable cell once, at the version where it appears', () => {
    expect(r.diagnostics).toEqual([expect.objectContaining({
      level: 'info', code: 'status-vocabulary', src: expect.objectContaining({ path: PAGE, sha: sha(3) }),
    })]);
  });

  it('keeps register lifetimes', () => {
    expect(r.registerTimes['KD-01']).toMatchObject({ kind: 'finding', addedIn: { commit: sha(1) }, removedIn: { commit: sha(2), pr: 'casxi-build#2' } });
    expect(r.registerTimes['KD-02'].removedIn).toBeUndefined();
    expect(r.registerTimes['KD-02'].page).toBe(ARCHIVE);
    expect(r.registerTimes['KD-02'].states.map(s => s.state)).toEqual(['awaiting-owner', 'open']);
    expect(r.registerTimes['OD-K01']).toMatchObject({ kind: 'owner-decision', addedIn: { commit: sha(1) }, removedIn: { commit: sha(2) } });
  });

  it('follows renames in path times', () => {
    expect(r.pathTimes[PAGE]).toBeUndefined();
    expect(r.pathTimes[ARCHIVE]).toEqual({
      created: { t: '2026-11-03T10:00:00-08:00', commit: sha(1) },
      lastChanged: { t: '2026-11-06T23:30:00-08:00', commit: sha(5), pr: 'casxi-build#5' },
      changes: 5, prs: ['casxi-build#2', 'casxi-build#3', 'casxi-build#4', 'casxi-build#5'], renamedFrom: [PAGE],
    });
  });

  it('builds a daily burn-up carried forward to the last day', () => {
    expect(r.burnup['krepi@0.1']).toEqual([
      { day: '2026-11-03', total: 2, complete: 0, inProgress: 1, blocked: 0 },
      { day: '2026-11-04', total: 2, complete: 0, inProgress: 1, blocked: 0 },
      { day: '2026-11-05', total: 2, complete: 1, inProgress: 0, blocked: 0 },
      { day: '2026-11-06', total: 2, complete: 1, inProgress: 0, blocked: 0 },
      { day: '2026-11-07', total: 2, complete: 1, inProgress: 0, blocked: 0 },
      { day: '2026-11-08', total: 2, complete: 1, inProgress: 0, blocked: 0 },
    ]);
  });

  it('infers PR tasks and builds PullRequest and Commit entities', () => {
    const part = timelineEntities(r, { key: 'casxi-build', url: 'https://github.com/o/casxi-build' });
    const prs = part.entities.filter(e => e.kind === 'pr');
    expect(prs.map(p => [p.id, (p as { tasks: string[] }).tasks])).toEqual([
      ['casxi-build#2', [T00]],
      ['casxi-build#3', [T01]],          // from the branch token, stage from the touched page
      ['casxi-build#4', []],
      ['casxi-build#5', [T01, T02]],     // bare ids in the title, both on main by then
    ]);
    expect(prs[0]).toMatchObject({
      title: 'docs(krepi): start krepi/0.1/F00/T00', branch: 'docs/krepi-f00-t00-start', mergedAt: '2026-11-03T15:00:00-08:00',
      mergeCommit: sha(2), files: [PAGE], records: [], url: 'https://github.com/o/casxi-build/pull/2', project: 'krepi', titleFrom: 'body',
    });
    expect(part.entities.filter(e => e.kind === 'commit')).toEqual([expect.objectContaining({
      id: `casxi-build@${sha(1).slice(0, 7)}`, sha: sha(1), url: `https://github.com/o/casxi-build/commit/${sha(1)}`,
    })]);
    expect(r.commits.map(c => c.title)).toEqual(['docs: commit 1', 'docs(krepi): start krepi/0.1/F00/T00', '登记批 1 并打标签', 'docs(krepi): archive the status page', 'docs(krepi): renumber F00/T01 as F00/T02']);
  });

  it('merges event lists by time', () => {
    const a = r.events.slice(0, 2);
    const comp = [{ ...a[0], id: 'x', t: '2026-11-03T19:00:00Z', kind: 'tag' as const }];
    expect(mergeEvents(a, comp).map(e => e.id)).toEqual([a[0].id, a[1].id, 'x']);
  });
});

describe('snapshot shape', () => {
  it('is JSON round-trippable (cached by blob SHA)', () => {
    const s: PageSnapshot = parseStatusSnapshot(fixture('krepi-0.1-c7bdb98.md'));
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
});
