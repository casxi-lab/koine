// The rows the task page links besides the plan row (src/views/task/model.ts taskRowDocs and
// locateTaskRows, which src/views/task/sources.ts uses): the status row, the 推进队列 row and the 下一步
// item, on a stage whose plan and status page are split by milestone (ADR-0066 decisions 2, 3; DD-174
// of koine/0.2/A01/T02) and on the same stage unsplit. Split, the status row is on the milestone page
// of the status page and the queue row on the plan's index page: neither is on the version's status
// page or on the page of the plan row, the two pages the task page read before.
//
// Fixtures are the SYNTHETIC stage of tests/fixtures/plans/split/ and tests/fixtures/status/split/:
// the index pages with their milestone pages, and krepi-0.1-unsplit.md in both before the split.
//
// The site module is loaded by a computed path: it is type-checked by the app config (its imports
// use the site's path aliases), not by this one.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Core, Doc, Entity, Task } from '../../shared/model.ts';

type Row = { doc: Doc; line: number };
type Docs = { plan?: Doc; versionPlan?: Doc; milestoneStatus?: Doc; status?: Doc };
interface AtlasLike { docs: Map<string, Doc> }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const { buildAtlas } = (await import(/* @vite-ignore */ site('data/atlas.ts'))) as { buildAtlas(core: Core): AtlasLike };
const model = (await import(/* @vite-ignore */ site('views/task/model.ts'))) as {
  taskRowDocs(atlas: AtlasLike, task: Task): Docs;
  locateTaskRows(task: Pick<Task, 'id' | 'queue'>, docs: Docs, text: (doc: Doc) => string | undefined): { status?: Row; queue?: Row; next?: Row };
  findIdRow(text: string, id: string): number | undefined;
  findQueueRow(text: string, id: string, queue?: number): number | undefined;
};

const SHA = '0123456789abcdef0123456789abcdef01234567';
const fixture = (dir: 'plans' | 'status', name: string) => readFileSync(new URL(`../fixtures/${dir}/split/${name}`, import.meta.url), 'utf8');
const PLAN = 'plans/krepi-0.1.md';
const STATUS = 'progress/projects/krepi-0.1.md';
const T01 = 'krepi/0.1/F00/T01';
const T02 = 'krepi/0.1/V00/T02';

/** 1-based line of the first line of `text` that starts with `prefix`. */
const lineOf = (text: string, prefix: string) => text.split('\n').findIndex(l => l.startsWith(prefix)) + 1;

/** The stage's pages (split or not) in a bundle with its version and two tasks, and the rows the task page finds. */
function stage(split: boolean) {
  const texts = new Map<string, string>(split
    ? [
      [PLAN, fixture('plans', 'krepi-0.1.md')], ['plans/krepi-0.1-f00.md', fixture('plans', 'krepi-0.1-f00.md')],
      ['plans/krepi-0.1-v00.md', fixture('plans', 'krepi-0.1-v00.md')], [STATUS, fixture('status', 'krepi-0.1.md')],
      ['progress/projects/krepi-0.1-f00.md', fixture('status', 'krepi-0.1-f00.md')],
      ['progress/projects/krepi-0.1-v00.md', fixture('status', 'krepi-0.1-v00.md')],
    ]
    : [[PLAN, fixture('plans', 'krepi-0.1-unsplit.md')], [STATUS, fixture('status', 'krepi-0.1-unsplit.md')]]);
  const doc = (path: string) => ({
    id: path, kind: 'doc', title: path, path, docKind: path.startsWith('plans/') ? 'stage-plan' : 'status', headings: [], bytes: 1,
    contentShard: 'd000', src: { repo: 'casxi-build', path, sha: SHA },
  });
  const task = (id: string, queue: number) => {
    const milestone = id.split('/').slice(0, 3).join('/');
    // The extractor's task.src: the plan row, on the milestone page of a split plan.
    const path = split ? `plans/krepi-0.1-${milestone.split('/')[2].toLowerCase()}.md` : PLAN;
    return {
      id, kind: 'task', title: id, project: 'krepi', version: 'krepi@0.1', milestone, criteria: [], queue,
      src: { repo: 'casxi-build', path, sha: SHA, line: lineOf(texts.get(path)!, `| ${id} |`) },
    } as unknown as Task;
  };
  const tasks: Record<string, Task> = { [T01]: task(T01, 2), [T02]: task(T02, 4) };
  const core = {
    schema: 1, generatedAt: '2026-12-02T00:00:00-08:00', repos: [], edges: [], diagnostics: [],
    entities: [
      ...[...texts.keys()].map(doc),
      { id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', version: '0.1', plan: PLAN, statusPage: STATUS, milestones: [], checkpoints: [] },
      ...Object.values(tasks),
    ] as unknown as Entity[],
  } as unknown as Core;
  const atlas = buildAtlas(core);
  const docs = (id: string) => model.taskRowDocs(atlas, tasks[id]);
  const rows = (id: string) => model.locateTaskRows(tasks[id], docs(id), d => texts.get(d.id));
  /** A found row as [page, the line's text]. */
  const at = (r: Row | undefined) => r && [r.doc.id, texts.get(r.doc.id)!.split('\n')[r.line - 1]];
  return { texts, tasks, docs, rows, at };
}

describe('the task page’s status and queue rows on a stage split by milestone', () => {
  const s = stage(true);

  it('are on pages the task page did not read before', () => {
    // The repro of DD-174: the version's status page and the page of the plan row hold neither row.
    for (const id of [T01, T02]) {
      expect(model.findIdRow(s.texts.get(STATUS)!, id)).toBeUndefined();
      expect(model.findQueueRow(s.texts.get(s.tasks[id].src!.path)!, id, s.tasks[id].queue)).toBeUndefined();
      expect(model.findQueueRow(s.texts.get(STATUS)!, id, s.tasks[id].queue)).toBeUndefined();
    }
  });

  it('takes the milestone page beside the status page and the version’s plan', () => {
    const d = s.docs(T01);
    expect([d.plan?.id, d.versionPlan?.id, d.milestoneStatus?.id, d.status?.id]).toEqual([
      'plans/krepi-0.1-f00.md', PLAN, 'progress/projects/krepi-0.1-f00.md', STATUS,
    ]);
    expect(s.docs(T02).milestoneStatus?.id).toBe('progress/projects/krepi-0.1-v00.md');
  });

  it('finds the status row on the milestone page, the queue row on the index page and 下一步 on the status page', () => {
    const r = s.rows(T01);
    expect(s.at(r.status)).toEqual(['progress/projects/krepi-0.1-f00.md', '| krepi/0.1/F00/T01 | IN PROGRESS | NOT RUN | 开工 |']);
    expect(s.at(r.queue)).toEqual([PLAN, '| 2 | `krepi/0.1/F00/T01` | 工具链 |']);
    expect(s.at(r.next)).toEqual([STATUS, '1. `krepi/0.1/F00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 PR，用 0。']);
    const v = s.rows(T02);
    expect(s.at(v.status)).toEqual(['progress/projects/krepi-0.1-v00.md', '| krepi/0.1/V00/T02 | PLANNED | NOT RUN | 未开工 |']);
    expect(s.at(v.queue)).toEqual([PLAN, '| 4 | `krepi/0.1/V00/T02` | 门 |']);
    expect(v.next).toBeUndefined();
  });

  it('finds nothing on a page whose text is not loaded yet', () => {
    const r = model.locateTaskRows(s.tasks[T01], s.docs(T01), d => (d.id === STATUS ? s.texts.get(STATUS) : undefined));
    expect(r.status).toBeUndefined();
    expect(r.queue).toBeUndefined();
    expect(s.at(r.next)?.[0]).toBe(STATUS);
  });
});

describe('the task page’s status and queue rows on the same stage unsplit', () => {
  const s = stage(false);

  it('has no milestone status page and reads the plan row’s page as the version’s plan', () => {
    const d = s.docs(T01);
    expect([d.plan?.id, d.versionPlan?.id, d.milestoneStatus, d.status?.id]).toEqual([PLAN, PLAN, undefined, STATUS]);
  });

  it('finds both rows and 下一步 on the two pages as before', () => {
    const r = s.rows(T01);
    expect(s.at(r.status)).toEqual([STATUS, '| krepi/0.1/F00/T01 | IN PROGRESS | NOT RUN | 开工 |']);
    expect(s.at(r.queue)).toEqual([PLAN, '| 2 | `krepi/0.1/F00/T01` | 工具链 |']);
    expect(s.at(r.next)).toEqual([STATUS, '1. `krepi/0.1/F00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 PR，用 0。']);
    const v = s.rows(T02);
    expect(s.at(v.status)).toEqual([STATUS, '| krepi/0.1/V00/T02 | PLANNED | NOT RUN | 未开工 |']);
    expect(s.at(v.queue)).toEqual([PLAN, '| 4 | `krepi/0.1/V00/T02` | 门 |']);
  });
});
