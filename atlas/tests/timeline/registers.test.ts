// Register and burn-up rules of the timeline replay on synthetic pages: the last open-table row of
// an owner decision (data-registers-6), finding states per page version as sources/status.ts reads
// them (data-registers-5), and day-by-day counts of frozen versions without cancelled tasks
// (data-timeline-2/3, data-registers-10); the last row of a deleted owner decision as main.ts reads
// it (readHistoricalRegisters). Every page here is invented.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cachePath } from '../../extractor/lib/cache.ts';
import type { ExtractCtx } from '../../extractor/lib/context.ts';
import type { GitChange, GitCommit, GitRepo } from '../../extractor/lib/git.ts';
import { ZERO_SHA } from '../../extractor/lib/git.ts';
import { LEGACY_FINGERPRINT, tableSpec } from '../../extractor/lib/spec.ts';
import { readHistoricalRegisters } from '../../extractor/main.ts';
import type { StatusPart } from '../../extractor/sources/status.ts';
import { gitReplayIO, parseStatusSnapshot, recordHead, replayHistory, type RecordHead, type ReplayIO, type TimelineResult } from '../../extractor/timeline.ts';
import { tempDir } from '../lib/temp-repo.ts';

const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');

function page(title: string, rows: string[], ods: string[] = [], findings: string[] = []): string {
  return [
    `# ${title}`, '',
    '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', ...rows, '',
    '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |', ...ods, '',
    '## 发现登记', '', '| 编号 | 日期 | 发现 | 建议归属 |', '| --- | --- | --- | --- |', ...findings, '',
  ].join('\n');
}
const row = (id: string, work: string, result = 'NOT RUN') => `| ${id} | ${work} | ${result} | — |`;

const change = (status: GitChange['status'], path: string, b: string, oldBlob = ZERO_SHA, oldPath?: string): GitChange => ({
  status, path, blob: b, oldBlob, mode: status === 'D' ? '000000' : '100644', oldMode: status === 'A' ? '000000' : '100644', ...(oldPath ? { oldPath } : {}),
});
function commitOf(n: number, iso: string, changes: GitChange[]): GitCommit {
  return {
    sha: sha(n), parents: [sha(n - 1), sha(100 + n)], t: iso, ct: Date.parse(iso) / 1000, author: 'A', authorEmail: 'a@example.org',
    subject: `Merge pull request #${n} from o/x`, body: '', pr: { number: n, owner: 'o', branch: `docs/x-${n}` }, changes,
  };
}

describe('parseStatusSnapshot registers', () => {
  it('keeps the cells of an open owner-decision row, not of a decided one', () => {
    const text = [
      page('krepi 0.1 阶段：当前状态', [], ['| OD-K04 | 0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc | `krepi/0.1/F01/T02`、`krepi/0.1/F05/T00` | `krepi/0.1/F05/T00` 按 newlib 搬运 |']),
      '### 已决定', '', '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |', '| OD-K03 | 2026-11-08 | 硬件线现在启动 | ADR-0031 |', '',
    ].join('\n');
    const s = parseStatusSnapshot(text);
    expect(s.ods).toEqual([
      {
        id: 'OD-K04', state: 'open', text: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', line: expect.any(Number),
        question: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', concerns: '`krepi/0.1/F01/T02`、`krepi/0.1/F05/T00`',
        recommendation: '`krepi/0.1/F05/T00` 按 newlib 搬运', title: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc',
      },
      { id: 'OD-K03', state: 'decided', text: '硬件线现在启动', line: expect.any(Number) },
    ]);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  it('reads finding states as sources/status.ts does: decided owner cells are open, "同 KD-34" repeats KD-34', () => {
    const s = parseStatusSnapshot(page('krepi 0.1 阶段：当前状态', [], [], [
      '| KD-33 | 2026-11-06 | 一 | 负责人（随 ADR-0024 审阅），在 `krepi/0.1/F06/T01` 开工之前；已决定，取 (b) |',
      '| KD-34 | 2026-11-06 | 二 | 负责人决定是否经计划变更改写该项 |',
      '| KD-35 | 2026-11-06 | 三 | 同 KD-34 |',
      '| KD-36 | 2026-11-06 | 四 | `krepi/0.1/F06/T01` |',
    ]));
    expect(s.findings.map(f => [f.id, f.state, f.stateSource, f.stateFrom ?? null])).toEqual([
      ['KD-33', 'open', 'prose', null], ['KD-34', 'awaiting-owner', 'prose', null],
      ['KD-35', 'awaiting-owner', 'prose', 'KD-34'], ['KD-36', 'open', 'none', null],
    ]);
  });

  it('takes owner-decision rows of three and four digits; a five-digit id is od-bad-id', () => {
    // OD_ID: owner-decision ids take 2–4 digits (docs/governance/metadata.md#引用的写法; OD-D108, koine/0.4/A00/T00 D5).
    const text = [
      page('koine 0.2 阶段：当前状态', [], ['| OD-D109 | 甲还是乙 | `koine/0.2/A00/T01` D1 | 推荐甲 |', '| OD-D1000 | 丙 | — | — |', '| OD-D10000 | 丁 | — | — |']),
      '### 已决定', '', '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |',
      '| OD-D99 | 2026-11-28 | 甲 | — |', '| OD-D108 | 2026-11-28 | 放宽为 2–3 位数字 | — |', '',
    ].join('\n');
    const s = parseStatusSnapshot(text);
    expect(s.ods.map(o => [o.id, o.state])).toEqual([['OD-D109', 'open'], ['OD-D1000', 'open'], ['OD-D99', 'decided'], ['OD-D108', 'decided']]);
    expect(s.diagnostics.filter(d => d.code === 'od-bad-id').map(d => d.message)).toEqual(['owner decision id "OD-D10000"']);
  });

  it('is not taken from a cache that parser version 6 wrote, which knew no four-digit decision', async () => {
    const tmp = tempDir('timeline-cache');
    const before = process.env.ATLAS_CACHE;
    process.env.ATLAS_CACHE = tmp.dir;
    try {
      const version = `6:${tableSpec()!.fingerprint}:${LEGACY_FINGERPRINT}`;
      const file = cachePath('timeline-page', blob(1), version)!;
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify({ version, value: { rows: [], findings: [], ods: [], checkpoints: [], diagnostics: [] } }));
      const repo = { readBlob: async () => page('koine 0.3 阶段：当前状态', [], ['| OD-D1000 | 甲还是乙 | — | 推荐甲 |']) } as unknown as GitRepo;
      const read = await gitReplayIO(repo).page(blob(1), 'progress/projects/koine-0.3.md');
      expect(read.ods.map(o => o.id)).toEqual(['OD-D1000']);
    } finally {
      if (before === undefined) delete process.env.ATLAS_CACHE;
      else process.env.ATLAS_CACHE = before;
      tmp.remove();
    }
  });
});

describe('readHistoricalRegisters', () => {
  it('reads the last row of a deleted three-digit owner decision (OD-D108)', async () => {
    // main.ts OD_ID: a deleted OD-D104 row is read from the page at the deleting commit's parent.
    const PAGE = 'progress/projects/koine-0.2.md';
    const before = [
      '# koine 0.2 阶段：当前状态', '', '## 待负责人决定', '',
      '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |',
      '| OD-D104 | 甲还是乙 | `koine/0.2/G00/T02` D1 | 推荐甲 |', '',
    ].join('\n');
    const ctx = { build: { key: 'casxi-build', readFile: async (rev: string, path: string) => (rev === sha(1) && path === PAGE ? before : undefined) } } as unknown as ExtractCtx;
    const removedIn = { t: '2026-11-28T10:00:00-08:00', commit: sha(2) };
    const timeline = {
      timeline: { commits: [{ sha: sha(1) }, { sha: sha(2) }], events: [], burnup: {} },
      registerTimes: { 'OD-D104': { kind: 'owner-decision', page: PAGE, removedIn, states: [] } },
    } as unknown as TimelineResult;
    const out = await readHistoricalRegisters(ctx, timeline, { entities: [] } as unknown as StatusPart);
    expect(out.ownerDecisions.map(o => [o.id, o.question])).toEqual([['OD-D104', '甲还是乙']]);
  });
});

describe('replayHistory registers and frozen versions', () => {
  const KREPI = 'progress/projects/krepi-0.1.md';
  const CAS = 'progress/projects/cas-0.5.md', CAS_ARCHIVE = 'progress/archive/cas-0.5.md';
  const K = (t: string) => `krepi/0.1/F00/${t}`, C = (t: string) => `cas/0.5/F00/${t}`;
  const odRow = (q: string, tasks: string) => `| OD-K04 | ${q} | ${tasks} | 先按 newlib |`;
  const texts = new Map<string, string>([
    [blob(1), page('krepi 0.1 阶段：当前状态', [row(K('T00'), 'PLANNED')], [odRow('newlib 还是 glibc', '`krepi/0.1/F01/T02`')])],
    [blob(2), page('krepi 0.1 阶段：当前状态', [row(K('T00'), 'IN PROGRESS')], [odRow('0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', '`krepi/0.1/F01/T02`、`krepi/0.1/F05/T00`')])],
    [blob(3), page('krepi 0.1 阶段：当前状态', [row(K('T00'), 'COMPLETE', 'PASS')])],
    [blob(11), page('cas 0.5 阶段：当前状态', [row(C('T00'), 'COMPLETE', 'PASS'), row(C('T01'), 'IN PROGRESS'), row(C('T02'), 'BLOCKED')])],
    [blob(12), page('cas 0.5 阶段：当前状态', [row(C('T00'), 'COMPLETE', 'PASS'), row(C('T01'), 'CANCELLED'), row(C('T02'), 'CANCELLED'), row(C('T03'), 'CANCELLED')])],
  ]);
  const io: ReplayIO = {
    async page(b) { return parseStatusSnapshot(texts.get(b) ?? ''); },
    async head(b): Promise<RecordHead> { return recordHead(texts.get(b) ?? ''); },
  };
  const LOG = [
    commitOf(1, '2026-11-03T10:00:00-08:00', [change('A', KREPI, blob(1)), change('A', CAS, blob(11))]),
    commitOf(2, '2026-11-04T10:00:00-08:00', [change('M', KREPI, blob(2), blob(1))]),
    commitOf(3, '2026-11-05T10:00:00-08:00', [change('M', KREPI, blob(3), blob(2)), change('R', CAS_ARCHIVE, blob(11), blob(11), CAS)]),
    commitOf(4, '2026-11-06T10:00:00-08:00', [change('M', CAS_ARCHIVE, blob(12), blob(11))]),
  ];

  it('keeps the last version of an owner decision\'s open row after it leaves the table', async () => {
    const r = await replayHistory(LOG, io, { lastDay: '2026-11-07' });
    expect(r.registerTimes['OD-K04']).toMatchObject({
      removedIn: { commit: sha(3) },
      lastRow: {
        question: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', concerns: '`krepi/0.1/F01/T02`、`krepi/0.1/F05/T00`',
        recommendation: '先按 newlib', title: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', commit: sha(2), page: KREPI,
      },
    });
  });

  it('counts frozen cas 0.5 by day (default projects) and leaves cancelled tasks out', async () => {
    const r = await replayHistory(LOG, io, { lastDay: '2026-11-07' });
    expect(r.burnup['cas@0.5']).toEqual([
      { day: '2026-11-03', total: 3, complete: 1, inProgress: 1, blocked: 1 },
      { day: '2026-11-04', total: 3, complete: 1, inProgress: 1, blocked: 1 },
      { day: '2026-11-05', total: 3, complete: 1, inProgress: 1, blocked: 1 },   // moving to the archive changes nothing
      { day: '2026-11-06', total: 1, complete: 1, inProgress: 0, blocked: 0 },   // two cancelled, one added cancelled
      { day: '2026-11-07', total: 1, complete: 1, inProgress: 0, blocked: 0 },
    ]);
    expect(r.burnup['krepi@0.1'].map(p => [p.day, p.total, p.complete, p.inProgress])).toEqual([
      ['2026-11-03', 1, 0, 0], ['2026-11-04', 1, 0, 1], ['2026-11-05', 1, 1, 0], ['2026-11-06', 1, 1, 0], ['2026-11-07', 1, 1, 0],
    ]);
    // An explicit project list still decides.
    const only = await replayHistory(LOG, io, { lastDay: '2026-11-07', burnupProjects: ['krepi'] });
    expect(Object.keys(only.burnup)).toEqual(['krepi@0.1']);
  });
});
