// A stage status page split by milestone (ADR-0066 decisions 2–5; DD-176 of koine/0.2/A01/T02): the
// index page progress/projects/<p>-<x.y>.md keeps the milestone rows and the registers, the milestone pages
// progress/projects/<p>-<x.y>-<milestone>.md hold the task rows.
//
// Fixtures (tests/fixtures/status/split/) are SYNTHETIC: an index page and two milestone pages of
// the stage of tests/fixtures/plans/split/.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { extractStatus, pageMeta } from '../../extractor/sources/status.ts';
import { checkOverview } from '../../extractor/sources/stage-pages.ts';

const SHA = 'f'.repeat(40);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/status/split/${name}`, import.meta.url), 'utf8');
const PAGE = 'progress/projects/krepi-0.1.md';
const F00 = 'progress/projects/krepi-0.1-f00.md';
const V00 = 'progress/projects/krepi-0.1-v00.md';
const README = (work: string) => '# 进度总览\n\n## 已启动项目\n\n| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n'
  + `| casξ · krepi | ${work} | [krepi 0.1 状态](projects/krepi-0.1.md)；[0.1 阶段计划](../plans/krepi-0.1.md) |\n`;

/** The three pages (listed index first: the order must not matter), the stage plan and the overview. */
const pages = (opts: { readme?: string } = {}) => new Map<string, string>([
  [PAGE, fixture('krepi-0.1.md')], [F00, fixture('krepi-0.1-f00.md')], [V00, fixture('krepi-0.1-v00.md')],
  ['plans/krepi-0.1.md', '# krepi 0.1 阶段里程碑\n'], ['progress/README.md', opts.readme ?? README('IN PROGRESS')],
]);

/** extractStatus on the three pages, with `edit` applied to the texts. */
async function extract(opts: { readme?: string; edit?: (files: Map<string, string>) => void } = {}) {
  const files = pages(opts);
  opts.edit?.(files);
  const md = [...files.keys()];
  const snap = {
    worktree: false,
    listMarkdown: async (prefix = '') => md.filter(p => p.startsWith(prefix)),
    listMarkdownByOriginalPath: async (prefix = '') => md.filter(p => p.startsWith(prefix)),
    readText: async (path: string) => files.get(path),
  };
  const ctx = { buildHead: SHA, snap, src: (p: string, l?: number, e?: number, a?: string) => sourceRef('casxi-build', SHA, p, l, e, a) };
  return extractStatus(ctx as unknown as ExtractCtx);
}

describe('a stage status page split by milestone', () => {
  it('knows the project, stage and milestone of a milestone page', () => {
    expect(pageMeta(F00)).toEqual({ project: 'krepi', stage: '0.1', milestone: 'F00', archived: false });
    expect(pageMeta(PAGE)).toEqual({ project: 'krepi', stage: '0.1', archived: false });
    // Archived pages are not split.
    expect(pageMeta('progress/archive/krepi-0.1-f00.md')).toBeUndefined();
  });

  it('reads the task rows on the milestone pages and the registers on the index page', async () => {
    const r = await extract();
    expect(Object.values(r.status).map(s => [s.id, s.work, s.page])).toEqual(expect.arrayContaining([
      ['krepi/0.1/F00', 'IN PROGRESS', PAGE], ['krepi/0.1/V00', 'PLANNED', PAGE],
      ['krepi/0.1/F00/T00', 'COMPLETE', F00], ['krepi/0.1/F00/T01', 'IN PROGRESS', F00],
      ['krepi/0.1/V00/T00', 'PLANNED', V00], ['krepi/0.1/V00/T02', 'PLANNED', V00],
    ]));
    expect(Object.keys(r.status)).toHaveLength(6);
    expect(r.status['krepi/0.1/F00/T01'].src).toMatchObject({ path: F00, line: 8 });
    expect(r.nextItems.map(n => n.task)).toEqual(['krepi/0.1/F00/T01', 'krepi/0.1/V00/T00']);
    expect(r.active).toEqual(['krepi/0.1/F00/T01', 'krepi/0.1/V00/T00']);
    expect(r.entities.filter(e => e.kind === 'finding').map(e => e.id)).toEqual(['KD-01']);
    // 下一步 names tasks whose status rows are on the milestone pages, read after the index page.
    expect(r.diagnostics.filter(d => d.code === 'next-unknown-task' || d.code === 'status-page-skipped' || d.level === 'error')).toEqual([]);
    expect(r.pages.map(p => p.path)).toEqual([PAGE, F00, V00]);
  });

  it('still reports a 下一步 task without a status row on any page', async () => {
    const r = await extract({ edit: files => files.set(V00, fixture('krepi-0.1-v00.md').replace(/\| krepi\/0\.1\/V00\/T00 .*\n/, '')) });
    expect(r.diagnostics.filter(d => d.code === 'next-unknown-task').map(d => d.message)).toEqual([
      '下一步 names krepi/0.1/V00/T00, which has no status row',
    ]);
  });

  it('judges the overview row by the status rows of the index page and its milestone pages', () => {
    // Only a task row on a milestone page has started work. The stage checks judge the row (sources/stage-pages.ts
    // checkOverview, koine/0.3/A01/T01 batch 3); extractStatus no longer does.
    const files = pages({ readme: README('PLANNED') });
    files.set(PAGE, files.get(PAGE)!.replace('| krepi/0.1/F00 | IN PROGRESS |', '| krepi/0.1/F00 | PLANNED |'));
    const found: string[] = [];
    checkOverview(files, (code, message) => found.push(`${code}: ${message}`));
    expect(found).toEqual(['readme-state-stale: progress/README.md shows krepi as PLANNED, but progress/projects/krepi-0.1.md has started work']);
  });
});
