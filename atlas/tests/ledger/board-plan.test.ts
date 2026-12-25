// The plan the site's board reads from the bundle (src/board/plan.ts) is the one the ledger's tools read from the commit
// the bundle was made of (ledger/plan.ts): the same tasks, and the same records in the order they merged. The commits
// are the sample tree (tests/lib/sample-tree.ts) and two more with invented records, of which the one merged last has the
// earlier file name; that one adds the stage's gate record too, which closes the stage in both.

import { join } from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { GitTree } from '../../ledger/import/tree.ts';
import { AddOrder, PlanCache, readPlan, type StagePlan } from '../../ledger/plan.ts';
import type { Core } from '../../shared/model.ts';
import { planOf } from '../../src/board/plan.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { extractSample, sampleRepo } from '../lib/sample-tree.ts';
import { commitFiles, tempDir } from '../lib/temp-repo.ts';
import { recordText } from './plan-fixture.ts';

const TASK = 'koine/0.1/G00/T00';
const at = (name: string) => `progress/history/koine/2026-11-${name}.md`;
const tmp = tempDir('board-plan');
const repo = join(tmp.dir, 'koine');
let core: Core, head: string;

beforeAll(async () => {
  sampleRepo(repo);
  commitFiles(repo, {
    [at('21-g00-t00-start')]: recordText({ kind: 'start', date: '2026-11-21', task: TASK, batches: '{1: [], 2: [D1]}', review_limits: '{1: 2, 2: 3}' }, `# 开工记录：${TASK}`),
    [at('21-g00-t00-batch1')]: recordText({ kind: 'batch', date: '2026-11-21', task: TASK, batch: 1, criteria_unchecked: 1, budget_used: 1 }, `# 批次记录：${TASK}`),
  }, 'batch 1', '2026-11-21T12:00:00Z');
  head = commitFiles(repo, { [at('20-g00-t00-batch2')]: recordText({ kind: 'batch', date: '2026-11-20', task: TASK, batch: 2, criteria_checked: '[D1]', budget_used: 1 }, `# 批次记录：${TASK}`), [at('22-stage-gate-0.1-review')]: recordText({ kind: 'review', date: '2026-11-22' }, '# 阶段门审查：koine 0.1') }, 'batch 2', '2026-11-22T12:00:00Z');
  const quiet = (['log', 'warn', 'error'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => {}));
  try {
    ({ core } = await extractSample(repo, head, join(tmp.dir, 'data')));
  } finally {
    for (const q of quiet) q.mockRestore();
  }
}, 120_000);
afterAll(() => tmp.remove());

/** The bundle writes no checked criterion as an empty list, and the tasks in its own order; only the rendered pages take the milestones' names. */
const plain = ({ milestones: _, ...p }: StagePlan) => ({
  ...p, tasks: [...p.tasks].sort((a, b) => (a.id < b.id ? -1 : 1)), records: p.records.map(r => ({ ...r, checked: r.checked ?? [] })),
});

it('is that of ledger/plan.ts at the same commit', async () => {
  const read = await readPlan(new GitTree(repo, head), new PlanCache(), [['koine', '0.1']], undefined, new AddOrder(repo));
  const want = read.stages.find(s => s.project === 'koine')!;
  expect(want.tasks).toHaveLength(11);
  expect(want.records.map(r => r.batch)).toEqual([undefined, 1, 2]);
  expect(want.records[0].reviewLimits).toEqual({ 1: 2, 2: 3 });
  expect(want.closed).toBe(true);
  const atlas = buildAtlas(core);
  expect(plain(planOf(atlas, 'koine', '0.1'))).toEqual(plain(want));
  expect(planOf(atlas, 'koine', '0.2').closed).toBeUndefined();
});
