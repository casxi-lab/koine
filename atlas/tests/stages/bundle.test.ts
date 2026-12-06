// The queue of a stage plan in a whole run (DD-169, koine/0.3/A01/T01 D2): the extractor reads it as the first T04 table of
// `## 推进队列` once (sources/plans-stage.ts queueTable) and judges it at the checker's level, error, once
// (sources/stages.ts); before, the run reported a gap as the warning plan-queue-gap and an order against a dependency as
// the info plan-queue-order. The findings register in a whole run (0.2's DD-151 and two places of DD-169, batch 2): the
// state of an entry against its table is judged once, at error level (sources/stage-pages.ts), where before no part of
// the run judged it; AWAITING-OWNER is no state of the spec on a current page; a table of T14's header outside
// `## 发现登记` is no register. The run reads koine's sample tree (tests/ci/parsers-fixture.ts) with its koine 0.1 plan
// and status page replaced.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { tempDir } from '../lib/temp-repo.ts';
import { extractSample, sampleRepo } from '../ci/parsers-fixture.ts';

const PLAN = 'plans/koine-0.1.md';
const TEXT = [
  '# koine 0.1 阶段里程碑',
  '',
  '## 里程碑',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| koine/0.1/G00 | 规则 | 本节 3 个任务全部 COMPLETE |',
  '',
  '## 任务',
  '',
  '### koine/0.1/G00 规则',
  '',
  '**退出条件：** 本节 3 个任务全部 COMPLETE。',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.1/G00/T00 | 规则页 | — | D1：甲。 | — | S；≤1 个 PR |',
  '| koine/0.1/G00/T01 | 规则页 1 | `koine/0.1/G00/T00` | D1：甲。 | — | S；≤1 个 PR |',
  '| koine/0.1/G00/T02 | 规则页 2 | — | D1：甲。 | — | S；≤1 个 PR |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| 1 | `koine/0.1/G00/T01` | 规则页 1 |',
  '| 2 | `koine/0.1/G00/T00` | 规则页 |',
  '| 4 | `koine/0.1/G00/T02` | 规则页 2 |',
  '',
].join('\n');

const STATE = 'progress/projects/koine-0.1.md';
const REGISTER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const STATE_TEXT = [
  '# koine 0.1 阶段：当前状态',
  '',
  '## 里程碑',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| koine/0.1/G00 | PLANNED | NOT RUN | 规则；3 个任务 |',
  '',
  '## 说明',
  '',
  `${REGISTER}| DD-03 | 2026-11-20 | OPEN | 开工 | 节外的表 | 建议 | — |`,
  '',
  '## 发现登记',
  '',
  `${REGISTER}| DD-01 | 2026-11-20 | AWAITING-OWNER | 开工 | 等负责人 | 建议 | — |`,
  '',
  '### 已处置',
  '',
  `${REGISTER}| DD-02 | 2026-11-20 | OPEN | 开工 | 留在已处置 | 建议 | — |`,
  '',
].join('\n');

const tmp = tempDir('stages-bundle');
let core: Core;
let code = -1;

beforeAll(async () => {
  const repo = join(tmp.dir, 'koine');
  const rev = sampleRepo(repo, { [PLAN]: TEXT, [STATE]: STATE_TEXT });
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    ({ code, core } = await extractSample(repo, rev, join(tmp.dir, 'data')));
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
    error.mockRestore();
  }
});

afterAll(() => tmp.remove());

describe('the queue in a run of the extractor', () => {
  it('is judged once, at error level', () => {
    const queue = core.diagnostics.filter(d => d.src?.path === PLAN && /queue/.test(d.code));
    expect(queue.map(d => [d.level, d.code, d.message]).sort()).toEqual([
      ['error', 'stage-queue-order', 'koine/0.1/G00/T01: queued before its dependency koine/0.1/G00/T00'],
      ['error', 'stage-queue-position', `${PLAN}:27: queue position 4, expected 3`],
    ]);
    expect(code).toBe(1);
  });

  it('keeps the positions as written in the entities', () => {
    const queued = Object.fromEntries(core.entities.flatMap(e => (e.kind === 'task' && e.version === 'koine@0.1' ? [[e.id, e.queue]] : [])));
    expect(queued).toEqual({ 'koine/0.1/G00/T00': 2, 'koine/0.1/G00/T01': 1, 'koine/0.1/G00/T02': 4 });
  });
});

describe('the findings register in a run of the extractor', () => {
  it('judges the state of an entry against its table once, at error level (DD-151, DD-169)', () => {
    const findings = core.diagnostics.filter(d => d.src?.path === STATE && /^finding-/.test(d.code));
    expect(findings.map(d => [d.level, d.code, d.message])).toEqual([
      ['error', 'finding-state-table', `${STATE}:19: DD-01 is 'AWAITING-OWNER' in the open findings table; a disposed entry moves under ### 已处置 (ADR-0070)`],
      ['error', 'finding-state-table', `${STATE}:25: DD-02 is 'OPEN' under ### 已处置, which holds ABSORBED, RESOLVED, TRANSFERRED, DEFERRED; `
        + 'an entry that is OPEN again (a DEFERRED entry whose handling task the owner named) moves back to the open table (ADR-0070)'],
    ]);
  });

  it('reads AWAITING-OWNER as no state on a current page, and no register outside its section (DD-169)', () => {
    const state = (id: string) => core.entities.find(e => e.kind === 'finding' && e.id === id && e.project === 'koine') as { state: string } | undefined;
    expect(state('DD-01')?.state).toBe('unknown');
    expect(state('DD-02')?.state).toBe('open');
    expect(state('DD-03')).toBeUndefined();
  });
});
