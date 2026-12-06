// The queue of a stage plan in a whole run (DD-169, koine/0.3/A01/T01 D2): the extractor reads it as the first T04 table of
// `## 推进队列` once (sources/plans-stage.ts queueTable) and judges it at the checker's level, error, once
// (sources/stages.ts); before, the run reported a gap as the warning plan-queue-gap and an order against a dependency as
// the info plan-queue-order. The run reads koine's sample tree (tests/ci/parsers-fixture.ts) with its koine 0.1 plan
// replaced.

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

const tmp = tempDir('stages-bundle');
let core: Core;
let code = -1;

beforeAll(async () => {
  const repo = join(tmp.dir, 'koine');
  const rev = sampleRepo(repo, { [PLAN]: TEXT });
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
